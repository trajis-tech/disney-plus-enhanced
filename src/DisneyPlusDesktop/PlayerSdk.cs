using System.Text;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;

namespace DisneyPlusDesktop;

/// <summary>
/// Which Disney+ web player SDK the page loads. Disney+'s site asks for its own version (3.0.1 since December 2026),
/// while newer players may already be published on Disney+'s CDN as "latest". High quality comes first, then the newest:
/// each page load starts a round in the background that finds out whether the newer players can play high quality,
/// before the page asks for its player. A newer player is used only when the round has found it able to; until then, or
/// when it isn't, the page gets the player it asked for. Nothing waits for the round and nothing is reloaded, so the
/// choice is not noticeable, and nothing is remembered: the next page load runs its own round. Candidates, newest first:
/// Disney+'s "latest" and 3.0.0, never older than the site's own (so 3.0.0 only counts while the site asks for an older
/// one), and only plain release numbers (no tagged builds).
/// As a safety net, a page whose newer player turns out unable to play high quality on this PC (see "player SDK" in
/// player.js) is reloaded with an older one.
/// The site's request for the player's entry module gets a one-line module of ours instead, not cached, that re-exports
/// the chosen player from its real address. So each page load asks again (the browser's caches never hand an earlier
/// page's choice to the next one), each version is cached under its own address, and its chunks load from its own
/// folder. Disney+'s published player code itself is loaded unchanged from Disney+'s own server.
/// </summary>
internal sealed class PlayerSdk
{
    public const string Bundle = "https://d24y7t659lna8o.cloudfront.net/@disney-web-player/bundle/";
    private const string Manifest = Bundle + "manifest.json";
    private const string Entry = "/dist/remote/index.js";
    // On the entry our module imports, so that request goes to Disney+ untouched (the path decides where chunks load from).
    private const string ImportMark = "?dpd";
    internal static readonly Version Baseline = new(3, 0, 0);
    private static readonly TimeSpan LatestRefresh = TimeSpan.FromHours(6);
    private static readonly TimeSpan RoundRefresh = TimeSpan.FromMinutes(5);
    // Disney+'s player configuration: where the player looks up which playback SDK to load.
    private const string Config = "https://pcs.bamgrid.com/";
    private static readonly string[] LoaderSettings = ["dmp-js-config", "cpe-js-config", "dmp-js-feature-enablement"];
    private const string Namespaces = "dmp-js-distribution,dmp-js-config,cpe-js-config,dmp-js-feature-enablement";
    private const string Edge = "brand=microsoft&platform=edge&os=windows&";
    private static readonly HttpClient Http = CreateClient();

    // What the app's high quality feature needs in Disney+'s playback SDK scripts (the same names the SDK monitor checks).
    private static readonly string[] ServiceNeeds =
        ["createPlaybackSession", "mediaCapabilitiesInfo", "configOverrides", "clientParameters", "drmPlayReadyRecommendationFlow", "playbackAttributesConfig"];
    private static readonly string[] SessionNeeds = ["com.microsoft.playready.recommendation"];

    private readonly Dictionary<string, string> _scriptLacks = []; // script address → what its content lacks ("" = nothing)
    private readonly HashSet<string> _failed = []; // players the current page turned out unable to play high quality with
    private List<string> _usable = []; // newer players the current page's round found able to play high quality, newest first
    private int _page;                 // counts page loads, so a late answer never acts on the next page
    private int _round;
    private DateTime _roundStarted;
    private string? _latest;           // Disney+'s "latest" player, read at start-up and every 6 hours
    private DateTime _latestRead;
    private Task? _reading;
    private string? _siteVersion;      // what the current page asked for
    private string? _served;           // and the player version it got
    private bool _fallbackReload;      // the next page load is the fallback reload of this one

    private static HttpClient CreateClient()
    {
        var client = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd($"DisneyPlusDesktop/{AppVersion.Display}");
        return client;
    }

    public void Attach(CoreWebView2 core, CoreWebView2Environment env)
    {
        core.NavigationStarting += (_, e) =>
        {
            if (e.IsRedirected)
                return;
            _page++;
            // A new page starts afresh, except that the reload asked for by NextOlder skips the player that failed.
            if (!_fallbackReload)
                _failed.Clear();
            _fallbackReload = false;
            _usable = [];
            _ = RunRoundAsync();
        };
        // The site changes pages without loading them: a page open for long gets a fresh round before its player opens.
        core.SourceChanged += (_, _) =>
        {
            if (DateTime.UtcNow - _roundStarted > RoundRefresh)
                _ = RunRoundAsync();
        };
        core.AddWebResourceRequestedFilter(Bundle + "*", CoreWebView2WebResourceContext.All);
        core.WebResourceRequested += (_, e) =>
        {
            // Only the site's request for a player's entry module (not ours, not the chunks it imports).
            var uri = e.Request.Uri;
            if (!uri.StartsWith(Bundle, StringComparison.Ordinal) || !uri.EndsWith(Entry, StringComparison.Ordinal))
                return;
            var requested = uri[Bundle.Length..^Entry.Length];
            if (!IsRelease(requested))
                return;
            _siteVersion = requested;
            var version = Choose(requested, _usable, _failed);
            _served = version;
            var target = Bundle + version + Entry + ImportMark;
            var module = Encoding.UTF8.GetBytes($"export * from {JsonSerializer.Serialize(target)};\n");
            e.Response = env.CreateWebResourceResponse(new MemoryStream(module), 200, "OK",
                "Content-Type: text/javascript; charset=utf-8\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: *");
        };
    }

    /// <summary>The newest player found able to play high quality, or the site's own.</summary>
    internal static string Choose(string requested, IEnumerable<string> usable, ICollection<string> failed) =>
        usable.FirstOrDefault(v => !failed.Contains(v) && Version.Parse(v) >= Version.Parse(requested)) ?? requested;

    /// <summary>
    /// One background round: which newer players can play high quality now. They load their playback SDK from where
    /// Disney+'s player configuration says, so that is asked the way they ask it, and the playback SDK it names must have
    /// what the app's high quality feature needs. Each candidate must also be there on Disney+'s server.
    /// </summary>
    private async Task RunRoundAsync()
    {
        var round = ++_round;
        _roundStarted = DateTime.UtcNow;
        var usable = new List<string>();
        try
        {
            var problem = PlaybackSdkProblemAsync();
            await RefreshLatestAsync();
            var candidates = Candidates(_latest);
            var published = await Task.WhenAll(candidates.Select(IsPublishedAsync));
            if (await problem is "")
                usable = candidates.Where((_, i) => published[i]).ToList();
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException or InvalidOperationException)
        {
            // Not known: the site's own player.
        }
        if (round == _round) // else a newer round is on its way
            _usable = usable;
    }

    /// <summary>
    /// What the playback SDK a newer player would load lacks for high quality ("" = nothing). Players from 3.0.0 on ask
    /// version 2 of the configuration first and use version 1 when that has none of their settings.
    /// </summary>
    private async Task<string> PlaybackSdkProblemAsync()
    {
        var first = ConfigAsync($"v2/disneyplus?namespaces={Namespaces}");
        var second = ConfigAsync($"v1/disneyplus?namespaces=hive-dmp,{Namespaces}");
        var session = ConfigAsync($"v1/disneyplus?{Edge}namespaces=hive-dmp,{Namespaces}");
        var loader = await first;
        var v2 = loader is { } answer && LoaderSettings.Any(n => HasSettings(answer, n));
        if (!v2)
            loader = await second;
        var service = Address(loader, "dmp-js-distribution", "playbackServiceUrl") ?? Address(loader, "hive-dmp", "playbackServiceUrl");
        var edge = v2 ? await ConfigAsync($"v2/disneyplus?{Edge}namespaces=hive-dmp,{Namespaces}") : await session;
        var sessionScript = Address(edge, "dmp-js-distribution", "playbackSessionUrl") ?? Address(edge, "hive-dmp", "url");
        if (service is null || sessionScript is null)
            return "playback SDK address not found";
        var lacks = await Task.WhenAll(ScriptLacksAsync(service), ScriptLacksAsync(sessionScript));
        if (lacks.Any(l => l is null))
            return "playback SDK not readable";
        return string.Join("; ", lacks.Where(l => l!.Length > 0));
    }

    private static async Task<JsonElement?> ConfigAsync(string query)
    {
        using var response = await Http.GetAsync(Config + query);
        if (!response.IsSuccessStatusCode)
            return null;
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return doc.RootElement.ValueKind == JsonValueKind.Object ? doc.RootElement.Clone() : null;
    }

    private static bool HasSettings(JsonElement config, string name) =>
        Property(config, name) is { } ns &&
        (Property(Property(ns, "metadata"), "documentVersion") is { ValueKind: JsonValueKind.String } ||
         Property(ns, "document") is { ValueKind: JsonValueKind.Object } document && document.EnumerateObject().Any());

    private static string? Address(JsonElement? config, string name, string key) =>
        Property(Property(Property(config, name), "document"), key) is { ValueKind: JsonValueKind.String } url &&
        IsPlaybackScript(url.GetString()!) ? url.GetString() : null;

    private static JsonElement? Property(JsonElement? parent, string name) =>
        parent is { ValueKind: JsonValueKind.Object } p && p.TryGetProperty(name, out var value) ? value : null;

    private static async Task<bool> IsPublishedAsync(string version)
    {
        using var request = new HttpRequestMessage(HttpMethod.Head, Bundle + version + Entry);
        using var response = await Http.SendAsync(request);
        return response.IsSuccessStatusCode;
    }

    private static bool IsPlaybackScript(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps && uri.Host == "hiveplayer-static.bamgrid.com";

    /// <summary>
    /// What a playback SDK script lacks for high quality ("" = nothing, null = not known). The content at an address is
    /// the same every time, so it is read once per run.
    /// </summary>
    private async Task<string?> ScriptLacksAsync(string url)
    {
        var needs = url.Contains("/playback-service/") ? ServiceNeeds : url.Contains("/playback-session/") ? SessionNeeds : null;
        if (needs is null)
            return null;
        if (!_scriptLacks.TryGetValue(url, out var lacks))
        {
            var text = await Http.GetStringAsync(url);
            var missing = needs.Where(n => !text.Contains(n, StringComparison.Ordinal)).ToArray();
            lacks = missing.Length == 0 ? "" : $"{new Uri(url).AbsolutePath.Split('/')[^3]} lacks {string.Join(", ", missing)}";
            _scriptLacks[url] = lacks;
        }
        return lacks;
    }

    /// <summary>
    /// The page (in the player, on a PC that plays high quality) has loaded a playback SDK script: if it lacks what the
    /// app's high quality feature needs, the page is reloaded with an older player (the round should have seen it).
    /// </summary>
    public async Task CheckScriptAsync(CoreWebView2 core, string url)
    {
        if (!IsPlaybackScript(url))
            return;
        var page = _page;
        string? lacks;
        try
        {
            lacks = await ScriptLacksAsync(url);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or InvalidOperationException)
        {
            return; // unknown: keep this player
        }
        if (page == _page && lacks is { Length: > 0 })
            NextOlder(core);
    }

    /// <summary>
    /// The page's player can't play high quality here: reload with an older one, unless it already has the site's
    /// own player (nothing older to try).
    /// </summary>
    public void NextOlder(CoreWebView2 core)
    {
        if (_served is null || _served == _siteVersion)
            return;
        _failed.Add(_served);
        _fallbackReload = true;
        core.Reload();
    }

    /// <summary>Players newer than the site's to look at, newest first.</summary>
    internal static List<string> Candidates(string? latest) =>
        new[] { latest, Baseline.ToString(3) }
            .Where(v => v is not null && IsRelease(v))
            .Select(v => v!)
            .Distinct()
            .OrderByDescending(Version.Parse)
            .ToList();

    /// <summary>A plain release number such as 3.0.0 (not a tagged build like 3.1.0-canary-…).</summary>
    internal static bool IsRelease(string version)
    {
        var parts = version.Split('.');
        return parts.Length == 3 && parts.All(p => p.Length is > 0 and < 6 && p.All(char.IsAsciiDigit));
    }

    private Task RefreshLatestAsync()
    {
        if (_reading is { IsCompleted: false })
            return _reading;
        return DateTime.UtcNow - _latestRead > LatestRefresh ? _reading = ReadLatestAsync() : Task.CompletedTask;
    }

    private async Task ReadLatestAsync()
    {
        try
        {
            using var doc = JsonDocument.Parse(await Http.GetStringAsync(Manifest));
            if (doc.RootElement.TryGetProperty("tags", out var tags) && tags.TryGetProperty("latest", out var latest) &&
                latest.TryGetProperty("esm", out var esm) && esm.GetString() is { } url &&
                url.IndexOf("/bundle/", StringComparison.Ordinal) is var at and >= 0)
            {
                var version = url[(at + "/bundle/".Length)..].Split('/')[0];
                if (IsRelease(version))
                    _latest = version;
            }
            _latestRead = DateTime.UtcNow;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException or InvalidOperationException)
        {
            // Offline or changed format: 3.0.0 and the site's own player remain the candidates.
        }
    }
}
