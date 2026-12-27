// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Windows.Forms;

[assembly: AssemblyTitle("简历工作台")]
[assembly: AssemblyProduct("ResumeStudio")]
[assembly: AssemblyCopyright("© 2026 wenjiejiang0312")]
[assembly: AssemblyVersion("2.0.2.0")]
[assembly: AssemblyFileVersion("2.0.2.0")]
[assembly: AssemblyDescription("离线简历编辑、A4 预览与 PDF 导出")]

// The standalone executable is also the app. Only the redistributables are
// unpacked. Never expose the local data directory to the embedded web page.
static class NativeHost {
#if PRIVATE
    public const string Home = Legacy.Home;
    const string Profile = Legacy.Profile;
#else
    public const string Home = "https://app.resumestudio.example/ResumeStudio.html";
    const string Profile = "ResumeStudioPublic";
#endif
    public static readonly string Folder = AppDomain.CurrentDomain.BaseDirectory;
#if TEST
    public static readonly string Root = Path.Combine(Folder, "test-data");
    static readonly string Desktop = Path.Combine(Folder, "test-desktop");
#else
    public static readonly string Root = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), Profile);
    static readonly string Desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
#endif
    public static readonly string Runtime = Path.Combine(Root, "Runtime", BuildInfo.SdkVersion);
    static readonly string[] Assets = {
        "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll",
        "WebView2Loader.dll", "LICENSE.txt", "NOTICE.txt", "COPYRIGHT.txt"
    };

    public static Stream Resource(string name) {
        Stream s = typeof(NativeHost).Assembly.GetManifestResourceStream(name);
        if (s == null) throw new IOException("缺少应用组件 " + name);
        return s;
    }

    // Replace a stale or partially unpacked file atomically. Identical files are
    // left alone, including a running copy launched from the desktop shortcut.
    static void WriteIfChanged(string path, byte[] bytes) {
        if (File.Exists(path) && File.ReadAllBytes(path).SequenceEqual(bytes)) return;
        string temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try {
            File.WriteAllBytes(temp, bytes);
            if (File.Exists(path)) File.Replace(temp, path, null);
            else File.Move(temp, path);
        } catch (IOException) {
            if (!File.Exists(path) || !File.ReadAllBytes(path).SequenceEqual(bytes)) throw;
        } finally { if (File.Exists(temp)) File.Delete(temp); }
    }

    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [STAThread]
    static void Main() {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {
            Directory.CreateDirectory(Runtime);
            foreach (string file in Assets) {
                using (var source = Resource(file))
                using (var buffer = new MemoryStream()) {
                    source.CopyTo(buffer);
                    WriteIfChanged(Path.Combine(Runtime, file), buffer.ToArray());
                }
            }
            AppDomain.CurrentDomain.AssemblyResolve += Resolve;
            Launch();
        } catch (Exception err) { Fail(err); }
    }

    static Assembly Resolve(object sender, ResolveEventArgs args) {
        string name = new AssemblyName(args.Name).Name + ".dll";
        if (name != Assets[0] && name != Assets[1]) return null;
        return Assembly.LoadFrom(Path.Combine(Runtime, name));
    }

    // Keep the first reference to the WebView2 types after AssemblyResolve.
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Launch() { Application.Run(new Studio()); }

    public static void Fail(Exception err) {
        Environment.ExitCode = 1;
#if TEST
        File.WriteAllText(Path.Combine(Folder,"failure.log"),err.ToString());
#else
        MessageBox.Show("无法启动简历工作台。请检查 Microsoft Edge WebView2 运行时，"
            + "或下载单文件网页版使用。\n\n" + err.Message, "简历工作台",
            MessageBoxButtons.OK, MessageBoxIcon.Error);
#endif
    }

    // Save only the shortcut filename. Its existence also records that the
    // automatic first-run offer was handled. Respect manually deleted links.
    public static string Shortcut(bool automatic) {
        string exe = Application.ExecutablePath;
        string bin = Path.Combine(Root, "Windows");
        string record = Path.Combine(bin, "shortcut.txt");
        string[] names = { "简历工作台.lnk", "简历工作台 - ResumeStudio.lnk" };
        if (String.IsNullOrEmpty(Desktop)) throw new IOException("找不到桌面目录。");
        Directory.CreateDirectory(bin);
        Directory.CreateDirectory(Desktop);
        string owned = File.Exists(record) ? File.ReadAllText(record) : "";
        if (!names.Contains(owned)) owned = "";
        if (automatic && owned != "" && !File.Exists(Path.Combine(Desktop, owned))) return "";
#if PRIVATE
        string target = exe;
#else
        string target = Path.Combine(bin, "ResumeStudio.exe");
        if (owned == "" && File.Exists(target) && !File.ReadAllBytes(target).SequenceEqual(File.ReadAllBytes(exe)))
            throw new IOException("快捷方式目录中已有不同的程序。请检查 " + target);
#endif
        if (automatic && owned != "" && String.Equals(exe, target, StringComparison.OrdinalIgnoreCase))
            return "";

        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell", true));
        try {
            bool exists = false;
            if (owned != "" && File.Exists(Path.Combine(Desktop, owned))) {
                dynamic saved = shell.CreateShortcut(Path.Combine(Desktop, owned));
                try { exists = String.Equals((string)saved.TargetPath, target, StringComparison.OrdinalIgnoreCase); }
                finally { Marshal.FinalReleaseComObject(saved); }
                if (!exists && automatic) return "";
            }
            string name = exists ? owned : names.FirstOrDefault(n => !File.Exists(Path.Combine(Desktop, n)));
            if (name == null) throw new IOException("桌面上已有同名快捷方式，请先重命名。");
            if (!String.Equals(exe, target, StringComparison.OrdinalIgnoreCase))
                WriteIfChanged(target, File.ReadAllBytes(exe));
            if (exists) return automatic ? "" : "桌面上已有“" + Path.GetFileNameWithoutExtension(name) + "”快捷方式";
            dynamic link = shell.CreateShortcut(Path.Combine(Desktop, name));
            try {
                link.TargetPath = target;
                link.WorkingDirectory = Path.GetDirectoryName(target);
                link.Description = "简历工作台 · ResumeStudio";
                link.IconLocation = target + ",0";
                link.Save();
            } finally { Marshal.FinalReleaseComObject(link); }
            File.WriteAllText(record, name);
            return "已创建桌面快捷方式“" + Path.GetFileNameWithoutExtension(name) + "”";
        } finally { Marshal.FinalReleaseComObject(shell); }
    }
}
