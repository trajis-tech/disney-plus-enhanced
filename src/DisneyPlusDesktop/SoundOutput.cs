using System.Runtime.InteropServices;

namespace DisneyPlusDesktop;

/// <summary>
/// What the current sound output can do beyond stereo, which decides whether Disney+'s Dolby sound is worth asking for
/// (see "Dolby sound" in player.js). The browser can't tell: it says "yes" to spatial sound on every PC.
/// </summary>
internal static unsafe class SoundOutput
{
    private static readonly Guid EnumeratorClass = new("BCDE0395-E52F-467C-8E3D-C4579291692E"); // MMDeviceEnumerator
    private static readonly Guid EnumeratorId = new("A95664D2-9614-4F35-A746-DE8DB63617E6");    // IMMDeviceEnumerator
    private static readonly Guid AudioClientId = new("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2");   // IAudioClient
    private static readonly Guid SpatialClientId = new("BBF8E066-AAAA-49BE-9A4D-FD2A858EA27F"); // ISpatialAudioClient
    private const uint InProcess = 1; // CLSCTX_INPROC_SERVER

    /// <summary>
    /// "spatial" (Dolby Atmos for Headphones / home theater, Windows Sonic: spatial sound is on), "surround" (more than two
    /// channels), "stereo", or "" when it can't be told (e.g. no sound output).
    /// </summary>
    public static string Kind()
    {
        void* enumerator = null, device = null;
        try
        {
            if (CoCreateInstance(EnumeratorClass, null, InProcess, EnumeratorId, &enumerator) < 0)
                return "";
            // IMMDeviceEnumerator::GetDefaultAudioEndpoint(eRender, eMultimedia)
            if (((delegate* unmanaged[Stdcall]<void*, int, int, void**, int>)Method(enumerator, 4))(enumerator, 0, 1, &device) < 0)
                return "";
            if (SpatialObjects(device) > 0)
                return "spatial";
            return Channels(device) switch { > 2 => "surround", > 0 => "stereo", _ => "" };
        }
        finally
        {
            Release(device);
            Release(enumerator);
        }
    }

    /// <summary>How many moving sounds the output can place: 0 while spatial sound is off.</summary>
    private static uint SpatialObjects(void* device)
    {
        void* client = Activate(device, SpatialClientId);
        if (client is null)
            return 0;
        uint count = 0;
        // ISpatialAudioClient::GetMaxDynamicObjectCount
        int result = ((delegate* unmanaged[Stdcall]<void*, uint*, int>)Method(client, 5))(client, &count);
        Release(client);
        return result < 0 ? 0 : count;
    }

    /// <summary>The channels Windows mixes for the output, e.g. 2 or 6.</summary>
    private static int Channels(void* device)
    {
        void* client = Activate(device, AudioClientId);
        if (client is null)
            return 0;
        byte* format = null;
        // IAudioClient::GetMixFormat; the channel count is the second 16-bit value of a WAVEFORMATEX.
        int result = ((delegate* unmanaged[Stdcall]<void*, byte**, int>)Method(client, 8))(client, &format);
        int channels = result < 0 || format is null ? 0 : *(ushort*)(format + 2);
        if (format is not null)
            Marshal.FreeCoTaskMem((IntPtr)format);
        Release(client);
        return channels;
    }

    private static void* Activate(void* device, Guid id)
    {
        void* client = null;
        // IMMDevice::Activate
        int result = ((delegate* unmanaged[Stdcall]<void*, Guid*, uint, void*, void**, int>)Method(device, 3))(device, &id, InProcess, null, &client);
        return result < 0 ? null : client;
    }

    private static void* Method(void* instance, int index) => (*(void***)instance)[index];

    private static void Release(void* instance)
    {
        if (instance is not null)
            Marshal.Release((IntPtr)instance);
    }

    [DllImport("ole32.dll", ExactSpelling = true)]
    private static extern int CoCreateInstance(in Guid type, void* outer, uint context, in Guid id, void** instance);
}
