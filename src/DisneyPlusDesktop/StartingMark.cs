using System.Diagnostics;
using System.Text;
using System.Text.Json;

namespace DisneyPlusDesktop;

/// <summary>
/// A small file that exists only while a 4K HDR video is starting. Some graphics drivers stop the whole PC at that moment
/// (seen on an AMD card), so nothing else gets to remember it and the next start would do it again. A file left behind by an
/// app that no longer runs tells the next start, which then uses 1080p (see noteStopped4k in player.js).
/// </summary>
internal static class StartingMark
{
    private const string Prefix = "starting-4k-";

    /// <summary>A start that never ended: the graphics card (as the browser names it), when, in Unix milliseconds, and the
    /// card the monitor was connected to (as Windows names it).</summary>
    internal sealed record Stopped(string Gpu, long At, string? Card = null);

    private static readonly List<string> LeftBehind = [];

    private static string Own => Path.Combine(AppPaths.Root, $"{Prefix}{Environment.ProcessId}.json");

    /// <summary>Written through to the disk at once, as the PC may stop a moment later.</summary>
    public static void Set(string gpu, string card)
    {
        try
        {
            Directory.CreateDirectory(AppPaths.Root);
            var stopped = new Stopped(gpu.Length > 200 ? gpu[..200] : gpu, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(), card);
            using var file = new FileStream(Own, FileMode.Create, FileAccess.Write, FileShare.Read, 1, FileOptions.WriteThrough);
            file.Write(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(stopped)));
            file.Flush(flushToDisk: true);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            // Without it, a stopped PC just isn't remembered.
        }
    }

    public static void Clear() => Delete(Own);

    /// <summary>The latest start left behind by an app that no longer runs, or null.</summary>
    public static Stopped? FindLeftBehind()
    {
        Stopped? latest = null;
        try
        {
            foreach (var path in Directory.GetFiles(AppPaths.Root, Prefix + "*.json"))
            {
                if (!int.TryParse(Path.GetFileNameWithoutExtension(path)[Prefix.Length..], out int id) || IsRunning(id))
                    continue; // another window of the app
                try
                {
                    if (JsonSerializer.Deserialize<Stopped>(File.ReadAllText(path)) is { Gpu: not null } stopped && stopped.At > (latest?.At ?? 0))
                        latest = stopped;
                }
                catch (Exception ex) when (ex is IOException or JsonException or UnauthorizedAccessException)
                {
                    // An empty file: the PC stopped while it was written. It still tells that a start never ended.
                    latest ??= new Stopped("", new DateTimeOffset(File.GetLastWriteTimeUtc(path)).ToUnixTimeMilliseconds());
                }
                LeftBehind.Add(path);
            }
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            // No data folder yet.
        }
        return latest;
    }

    /// <summary>The page has remembered what was left behind.</summary>
    public static void ForgetLeftBehind()
    {
        LeftBehind.ForEach(Delete);
        LeftBehind.Clear();
    }

    /// <summary>Process ids are used again, so only a running copy of this app counts.</summary>
    private static bool IsRunning(int id)
    {
        if (id == Environment.ProcessId)
            return false; // this process has only just started: the file is an earlier one's
        try
        {
            using var self = Process.GetCurrentProcess();
            using var other = Process.GetProcessById(id);
            return other.ProcessName == self.ProcessName;
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
        {
            return false;
        }
    }

    private static void Delete(string path)
    {
        try
        {
            File.Delete(path);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            // Tried again at the next start.
        }
    }
}
