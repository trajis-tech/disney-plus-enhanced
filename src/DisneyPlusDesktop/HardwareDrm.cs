using System.Text;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;

namespace DisneyPlusDesktop;

/// <summary>
/// Asks the browser once per browser process whether hardware DRM (PlayReady SL3000) is there, from an invisible page of
/// our own, before any Disney+ page asks. The browser looks it up only once and then keeps the answer, and a Disney+
/// page asking first can get a lasting "not supported" on a PC that has it (Issue #12):
///  • when it asks before the graphics process is up;
///  • when it is replaced by the next page (Disney+'s start page forwards to another address) while the browser is still
///    looking: then every later page is told "not supported", although the browser itself has found it.
/// This page waits for the graphics process and isn't replaced. Disney+ pages wait for its answer (see hardwareDrmReady in
/// player.js). It is built into the app: nothing is requested from the network, and no licence is involved.
/// </summary>
internal static class HardwareDrm
{
    /// <summary>What the browser answered, and the graphics card it runs on.</summary>
    internal readonly record struct Answer(bool Found, string Gpu);

    private const string Address = "https://hardware-drm.disneyplus-desktop.invalid/";
    private static readonly TimeSpan Limit = TimeSpan.FromSeconds(15);

    // Creating a WebGL context waits until the graphics process is up.
    private const string Page = """
        <!doctype html><meta charset="utf-8"><script>
        (async () => {
            let gpu = '', ok = false
            try {
                const gl = document.createElement('canvas').getContext('webgl')
                gpu = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
            } catch (_) { }
            try {
                await navigator.requestMediaKeySystemAccess('com.microsoft.playready.recommendation', [{
                    initDataTypes: ['cenc'], distinctiveIdentifier: 'not-allowed',
                    videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.640028"', robustness: '3000' }],
                }])
                ok = true
            } catch (_) { }
            chrome.webview.postMessage({ ok, gpu })
        })()
        </script>
        """;

    /// <summary>The answer, or null when there is none (it took too long, was cancelled, or the page couldn't be opened).</summary>
    public static async Task<Answer?> AskAsync(CoreWebView2Environment env, IntPtr window, CancellationToken cancel)
    {
        CoreWebView2Controller? controller = null;
        try
        {
            controller = await env.CreateCoreWebView2ControllerAsync(window);
            controller.IsVisible = false;
            var core = controller.CoreWebView2;
            var answer = new TaskCompletionSource<string>();
            core.WebMessageReceived += (_, e) => answer.TrySetResult(e.WebMessageAsJson);
            core.AddWebResourceRequestedFilter(Address + "*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_, e) => e.Response = env.CreateWebResourceResponse(
                new MemoryStream(Encoding.UTF8.GetBytes(Page)), 200, "OK", "Content-Type: text/html; charset=utf-8");
            core.Navigate(Address);
            if (await Task.WhenAny(answer.Task, Task.Delay(Limit, cancel)) != answer.Task)
                return null;

            using var doc = JsonDocument.Parse(await answer.Task);
            var gpu = doc.RootElement.GetProperty("gpu").GetString() ?? "";
            return new Answer(doc.RootElement.GetProperty("ok").GetBoolean(), gpu.Length > 200 ? gpu[..200] : gpu);
        }
        catch (Exception)
        {
            // This check only improves the page's own one: without it, the page asks the way it always did.
            return null;
        }
        finally
        {
            try { controller?.Close(); }
            catch (Exception) { /* its browser process is gone */ }
        }
    }
}
