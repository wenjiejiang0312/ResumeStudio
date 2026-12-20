using System;
using System.IO;
using System.Drawing;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Runtime.InteropServices;

sealed class Studio : Form {
    const string Home = "https://app.resumestudio.example/ResumeStudio.html";
    readonly WebView2 web = new WebView2();
    readonly string folder = AppDomain.CurrentDomain.BaseDirectory;
    bool busy;
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [STAThread] static void Main() {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Studio());
    }
    public Studio() {
        Text = "简历工作台";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(760,550);
        var screen = Screen.PrimaryScreen.WorkingArea;
        ClientSize = new Size(Math.Min(1480,screen.Width-70), Math.Min(1050,screen.Height-80));
        web.Dock = DockStyle.Fill;
        Controls.Add(web);
        Shown += Start;
        FormClosing += (s,e)=>{if(busy)e.Cancel=true;};
    }
    async void Start(object sender,EventArgs e) {
        try {
            string data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ResumeStudioPublic","WebView");
#if TEST
            data=Path.Combine(folder,"qa-profile");
#endif
            var env = await CoreWebView2Environment.CreateAsync(null,data);
            await web.EnsureCoreWebView2Async(env);
            var core=web.CoreWebView2;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.SetVirtualHostNameToFolderMapping(new Uri(Home).Host,folder,CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting+=(s,a)=>{if(new Uri(a.Uri)!=new Uri(Home))a.Cancel=true;};
            core.NewWindowRequested+=(s,a)=>a.Handled=true;
            core.WebMessageReceived+=Message;
#if TEST
            core.NavigationCompleted+=async (s,a)=>{
                try{
                    if(!a.IsSuccess)throw new Exception(a.WebErrorStatus.ToString());
                    await Task.Delay(650);
                    var count=await core.ExecuteScriptAsync("document.querySelector('#count').textContent");
                    File.WriteAllText(Path.Combine(folder,"result.txt"),count);
                    await core.ExecuteScriptAsync("document.querySelector('#pdf').click()");
                }catch(Exception err){Fail(err);}
            };
#endif
            core.Navigate(new Uri(Home).AbsoluteUri);
        } catch(Exception err) {Fail(err);}
    }
    void Fail(Exception err){
#if TEST
        File.WriteAllText(Path.Combine(folder,"failure.log"),err.ToString());
#else
        MessageBox.Show("无法启动工作台。可在浏览器打开同目录下的ResumeStudio.html。\n"+err.Message,Text);
#endif
        busy=false; Close();
    }
    async void Message(object sender, CoreWebView2WebMessageReceivedEventArgs e) {
        if(busy||new Uri(e.Source)!=new Uri(Home))return;
        var command=e.TryGetWebMessageAsString();
        bool pdf=command=="pdf";
        if(!pdf&&!command.StartsWith("backup:"))return;
        busy=true;
        string note="";
        try {
            string file;
#if TEST
            file=Path.Combine(folder,"native.pdf");
#else
            using(var dialog=new SaveFileDialog()) {
                dialog.Filter=pdf?"PDF 文档 (*.pdf)|*.pdf":"简历草稿 (*.json)|*.json";
                dialog.FileName=pdf?Clean(web.CoreWebView2.DocumentTitle)+".pdf":"简历草稿-"+DateTime.Now.ToString("yyyyMMdd")+".json";
                dialog.DefaultExt=pdf?"pdf":"json";
                dialog.RestoreDirectory=true;
                if(dialog.ShowDialog(this)!=DialogResult.OK)return;
                file=dialog.FileName;
                if(!Path.GetExtension(file).Equals(pdf?".pdf":".json",StringComparison.OrdinalIgnoreCase))throw new IOException("文件扩展名不正确。");
            }
#endif
            if(pdf){
                var cfg=web.CoreWebView2.Environment.CreatePrintSettings();
                cfg.ShouldPrintBackgrounds=true;
                cfg.ShouldPrintHeaderAndFooter=false;
                cfg.MarginTop=cfg.MarginBottom=cfg.MarginLeft=cfg.MarginRight=0;
                cfg.PageWidth=210/25.4;cfg.PageHeight=297/25.4;
                if(!await web.CoreWebView2.PrintToPdfAsync(file,cfg))throw new IOException("无法写入 PDF，请检查是否已在其他软件中打开。");
            }else File.WriteAllText(file,command.Substring(7),new UTF8Encoding(false));
            note="已保存到 "+file;
        } catch(Exception ex){
#if TEST
            File.WriteAllText(Path.Combine(folder,"failure.log"),ex.ToString());
#else
            MessageBox.Show(this,ex.Message,"保存失败");
#endif
        }finally{
            busy=false;
            web.CoreWebView2.PostWebMessageAsString(note);
#if TEST
            Close();
#endif
        }
    }
    static string Clean(string name){
        foreach(char ch in Path.GetInvalidFileNameChars())name=name.Replace(ch,'_');
        if(name.Length>80)name=name.Substring(0,80);
        return name.Trim();
    }
}
