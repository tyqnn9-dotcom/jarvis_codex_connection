using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Threading;

internal static class CodexRelayLauncher {
    private static string Quote(string value) {
        var result = new StringBuilder("\"");
        int slashes = 0;
        foreach (char c in value) {
            if (c == '\\') {
                slashes++;
                continue;
            }
            result.Append('\\', c == '"' ? slashes * 2 + 1 : slashes);
            result.Append(c);
            slashes = 0;
        }
        return result.Append('\\', slashes * 2).Append('"').ToString();
    }

    private static Thread Copy(Stream source, Stream destination, bool closeDestination) {
        var thread = new Thread(() => {
            try {
                var buffer = new byte[8192];
                int count;
                while ((count = source.Read(buffer, 0, buffer.Length)) != 0) {
                    destination.Write(buffer, 0, count);
                    destination.Flush();
                }
            } catch (IOException) {
                // The other end disconnected.
            } finally {
                if (closeDestination) destination.Dispose();
            }
        });
        thread.IsBackground = true;
        thread.Start();
        return thread;
    }

    private static int Main(string[] args) {
        string root = AppDomain.CurrentDomain.BaseDirectory;
        string real = Environment.GetEnvironmentVariable("JARVIS_REAL_CODEX");
        if (String.IsNullOrWhiteSpace(real) || !File.Exists(real)) {
            Console.Error.WriteLine("Jarvis: the original Codex executable is unavailable.");
            return 1;
        }
        string program = real;
        string arguments = String.Join(" ", Array.ConvertAll(args, Quote));
        if (Array.IndexOf(args, "app-server") >= 0 && Array.IndexOf(args, "--analytics-default-enabled") >= 0) {
            program = Path.Combine(root, ".venv", "Scripts", "python.exe");
            arguments = "-B -X utf8 -u " + Quote(Path.Combine(root, "desktop_relay.py")) + " " + Quote(real) + " " + arguments;
        }
        var start = new ProcessStartInfo(program, arguments) {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        start.EnvironmentVariables["CODEX_CLI_PATH"] = real;
        using (var child = Process.Start(start)) {
            Copy(Console.OpenStandardInput(), child.StandardInput.BaseStream, true);
            Thread output = Copy(child.StandardOutput.BaseStream, Console.OpenStandardOutput(), false);
            Thread error = Copy(child.StandardError.BaseStream, Console.OpenStandardError(), false);
            child.WaitForExit();
            output.Join();
            error.Join();
            return child.ExitCode;
        }
    }
}
