using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Windows.Forms;

internal static class JarvisDesktopStart {
    [STAThread]
    private static void Main() {
        try {
            if (Process.GetProcessesByName("ChatGPT").Any(process => process.MainWindowHandle != IntPtr.Zero)) {
                throw new InvalidOperationException("请先彻底退出当前的 Codex，再从这个入口重新打开。");
            }
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string desktop = Path.Combine(local, "Microsoft", "WindowsApps", "chatgpt-desktop.exe");
            string relay = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "jarvis-codex.exe");
            if (!File.Exists(desktop) || !File.Exists(relay)) {
                throw new InvalidOperationException("找不到 Codex 或贾维斯转发程序。");
            }
            string core = Path.Combine(local, "OpenAI", "Codex", "bin");
            string native = new DirectoryInfo(core).GetDirectories()
                .OrderByDescending(folder => folder.LastWriteTimeUtc)
                .Select(folder => Path.Combine(folder.FullName, "codex.exe"))
                .FirstOrDefault(File.Exists);
            if (native == null) throw new InvalidOperationException("找不到已安装的 Codex 命令行程序。");
            var start = new ProcessStartInfo(desktop) { UseShellExecute = false };
            start.EnvironmentVariables["JARVIS_REAL_CODEX"] = native;
            start.EnvironmentVariables["CODEX_CLI_PATH"] = relay;
            Process.Start(start).Dispose();
        } catch (Exception error) {
            MessageBox.Show(error.Message, "Jarvis Codex", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
    }
}
