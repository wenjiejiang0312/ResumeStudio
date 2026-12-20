# ResumeStudio · 简历工作台

离线编辑中英文简历，实时查看 A4 排版，导出可选中文字的 PDF。无需注册，应用不会把草稿上传到服务器。

[下载 Windows x64 免安装版](https://github.com/wenjiejiang0312/ResumeStudio/releases/latest/download/ResumeStudio-Windows-x64.zip) · [下载单文件网页版](https://github.com/wenjiejiang0312/ResumeStudio/releases/latest/download/ResumeStudio.html) · [版本记录](https://github.com/wenjiejiang0312/ResumeStudio/releases)

![简历工作台界面，左侧编辑资料，右侧预览 A4 页面](docs/preview.png)

## 开始使用

- **Windows x64**　解压整个压缩包，双击 `ResumeStudio.exe`。请保留同目录的 HTML 和 DLL 文件。程序依赖 Microsoft Edge WebView2 运行时，当前版本未做代码签名。
- **浏览器**　下载 `ResumeStudio.html`，用 Chrome 或 Edge 打开。导出时在打印窗口选择“另存为 PDF”，纸张选 A4，边距选无，关闭页眉和页脚。

初次打开会看到虚构的示例简历。可以直接替换内容，或点击“清空”从空白简历开始。

1. 在“个人信息”填写姓名、联系方式和简介。空白联系方式会自动隐藏。
2. 在“简历内容”中增删或移动条目。项目要点每行一条。
3. 在“排版设置”中调整字号、章节间距和标题颜色。“自动适配一页”会尝试压缩排版，内容较多时会分页。
4. 检查预览，选择“导出 PDF”。发布前可勾选“隐藏手机号”，并检查手动填写的正文。

## 草稿与隐私

中文和英文分别编辑，不会自动翻译。草稿保存在本机，Windows 程序和浏览器各自保存。更换设备、移动 HTML 文件或清除浏览器数据前，请用“备份草稿”导出 JSON 文件，再用“导入草稿”恢复。导入会覆盖两种语言的草稿。

备份包含完整的中英文资料，勾选“隐藏手机号”只影响预览和 PDF。请妥善保管备份。

## 从源码构建

单文件网页仅需 Node.js，在仓库根目录运行以下命令。

```sh
node build.cjs
```

输出文件为 `dist/ResumeStudio.html`。编辑器的页面和交互位于 `src/editor.html` 与 `src/editor.js`，示例数据位于 `src/sample.json`。

Windows 版使用 C#、WinForms 和 WebView2。在安装了 Node.js、PowerShell 7、.NET Framework 4.8 及 WebView2 运行时的 Windows x64 环境下运行以下命令。

```powershell
pwsh -File ./build.ps1 -Test
```

首次构建会从 NuGet 下载指定版本的 WebView2 SDK 并验证 SHA-256。构建脚本生成 `dist/ResumeStudio-Windows-x64.zip`，同时在独立目录测试生成 PDF。不需要导出测试时可省略 `-Test`。

Windows 压缩包中的 `LICENSE.txt` 和 `NOTICE.txt` 随微软 WebView2 SDK 分发。
