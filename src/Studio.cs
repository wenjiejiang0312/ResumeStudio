// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
using System;
using System.IO;
using System.Drawing;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class Studio : Form {
    static readonly Uri Home = new Uri(NativeHost.Home);
    readonly WebView2 web = new WebView2();
    bool busy;
    public Studio() {
        Text = "简历工作台";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
#if TEST
        Opacity = 0;
        ShowInTaskbar = false;
#endif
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
            string data=Path.Combine(NativeHost.Root,"WebView");
            CoreWebView2Environment.SetLoaderDllFolderPath(NativeHost.Runtime);
            var env = await CoreWebView2Environment.CreateAsync(null,data);
            await web.EnsureCoreWebView2Async(env);
            var core=web.CoreWebView2;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(s,a)=>{
                a.Response = new Uri(a.Request.Uri)==Home
                    ? env.CreateWebResourceResponse(NativeHost.Resource("ResumeStudio.html"),200,"OK",
                        "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store")
                    : env.CreateWebResourceResponse(null,403,"Forbidden","");
            };
            core.NavigationStarting+=(s,a)=>{if(new Uri(a.Uri)!=Home)a.Cancel=true;};
            core.NewWindowRequested+=(s,a)=>a.Handled=true;
            core.WebMessageReceived+=Message;
            core.NavigationCompleted+=async (s,a)=>{
                try{
                    if(!a.IsSuccess&&a.WebErrorStatus==CoreWebView2WebErrorStatus.OperationCanceled)return;
                    if(!a.IsSuccess)throw new Exception(a.WebErrorStatus.ToString());
                    await Task.Delay(250);
                    if(IsDisposed)return;
#if !PRIVATE
                    try {
                        string note=NativeHost.Shortcut(true);
                        if(note.Length>0)core.PostWebMessageAsString(note);
                    } catch(Exception ex) {
                        core.PostWebMessageAsString("未能自动创建快捷方式，可稍后重试。"+ex.Message);
                    }
#endif
#if TEST
                    string count=await core.ExecuteScriptAsync("document.querySelector('#count').textContent");
                    File.WriteAllText(Path.Combine(NativeHost.Folder,"result.txt"),count);
                    await core.ExecuteScriptAsync(@"(()=>{
                        const host=window.chrome.webview;
                        const steps=['shortcut','markdown:# 简历测试\n\n- UTF-8 ✓','backup:{}'];
                        function next(e) {
                          if(e && e.data.startsWith('error:')) return;
                          if(steps.length)host.postMessage(steps.shift());
                          else { host.removeEventListener('message',next); document.querySelector('#pdf').click(); }
                        }
                        host.addEventListener('message',next); next();
                    })()");
#endif
                }catch(Exception err){Fail(err);}
            };
            core.Navigate(Home.AbsoluteUri);
        } catch(Exception err) {Fail(err);}
    }
    void Fail(Exception err){
        NativeHost.Fail(err);
        busy=false; Close();
    }
    async void Message(object sender, CoreWebView2WebMessageReceivedEventArgs e) {
        if(busy||new Uri(e.Source)!=Home)return;
        var command=e.TryGetWebMessageAsString();
        bool pdf=command=="pdf";
        bool md=command.StartsWith("markdown:",StringComparison.Ordinal);
        if(!pdf&&!md&&command!="shortcut"&&!command.StartsWith("backup:",StringComparison.Ordinal))return;
        busy=true;
        string note="";
        try {
            if(command=="shortcut"){note=NativeHost.Shortcut(false);return;}
            string file, ext=pdf?"pdf":md?"md":"json";
#if TEST
            file=Path.Combine(NativeHost.Folder,"native."+ext);
#else
            using(var dialog=new SaveFileDialog()) {
                dialog.Filter=pdf?"PDF 文档 (*.pdf)|*.pdf":md?"Markdown 简历 (*.md)|*.md":"简历草稿 (*.json)|*.json";
                dialog.FileName=(pdf||md?Clean(web.CoreWebView2.DocumentTitle):"简历草稿-"+DateTime.Now.ToString("yyyyMMdd"))+"."+ext;
                dialog.DefaultExt=ext;
                dialog.RestoreDirectory=true;
                if(dialog.ShowDialog(this)!=DialogResult.OK)return;
                file=dialog.FileName;
                if(!Path.GetExtension(file).Equals("."+ext,StringComparison.OrdinalIgnoreCase))throw new IOException("文件扩展名不正确。");
            }
#endif
            if(pdf){
                var cfg=web.CoreWebView2.Environment.CreatePrintSettings();
                cfg.ShouldPrintBackgrounds=true;
                cfg.ShouldPrintHeaderAndFooter=false;
                cfg.MarginTop=cfg.MarginBottom=cfg.MarginLeft=cfg.MarginRight=0;
                cfg.PageWidth=210/25.4;cfg.PageHeight=297/25.4;
                if(!await web.CoreWebView2.PrintToPdfAsync(file,cfg))throw new IOException("无法写入 PDF，请检查是否已在其他软件中打开。");
            }else File.WriteAllText(file,command.Substring(md?9:7),new UTF8Encoding(false));
            note="已保存到 "+file;
        } catch(Exception ex){
#if TEST
            NativeHost.Fail(ex);
#endif
            note="error:"+ex.Message;
        }finally{
            busy=false;
            web.CoreWebView2.PostWebMessageAsString(note);
#if TEST
            if(pdf||Environment.ExitCode!=0)Close();
#endif
        }
    }
    static string Clean(string name){
        foreach(char ch in Path.GetInvalidFileNameChars())name=name.Replace(ch,'_');
        if(name.Length>80)name=name.Substring(0,80);
        return name.Trim();
    }
}
