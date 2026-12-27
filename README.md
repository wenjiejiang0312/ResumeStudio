# 简历工作台 · ResumeStudio

在浏览器或 Windows 上制作中英文简历。六款模板共用一份内容，边写边预览 A4 排版，导出可选中文字的 PDF。无需注册，编辑器不会将简历上传到服务器。

**永久免费** · 全部模板和导出功能均可免费使用，简历不带水印。

[下载与模板预览](https://wenjiejiang0312.github.io/ResumeStudio/) · [在线编辑](https://wenjiejiang0312.github.io/ResumeStudio/app.html) · [Windows 单文件 EXE](https://github.com/wenjiejiang0312/ResumeStudio/releases/latest/download/ResumeStudio.exe) · [离线 HTML](https://github.com/wenjiejiang0312/ResumeStudio/releases/latest/download/ResumeStudio.html) · [所有版本](https://github.com/wenjiejiang0312/ResumeStudio/releases)

![新版简历工作台，左侧展示六种排版，右侧预览当前内容](docs/preview.png)

## 选一种打开方式

**Windows x64**　下载 `ResumeStudio.exe` 并双击。无需解压，无需管理员权限。首次打开会将应用副本、必要组件保存在当前用户的 `%LOCALAPPDATA%\ResumeStudioPublic` 下，并创建桌面快捷方式。删除下载目录里的文件后，仍然可以通过快捷方式启动。在「文件」中可以重新创建快捷方式。更新时先关闭程序，再启动新版 EXE。需要 .NET Framework 4.8 和 Microsoft Edge WebView2 运行时。当前 EXE 尚未进行代码签名，建议从本仓库的 Releases 下载并核对随附的 SHA-256 校验值。

**网页版**　直接在线打开，或用 Chrome、Edge 打开下载的单文件 `ResumeStudio.html`。导出时在打印窗口选择“另存为 PDF”，设置 A4、无边距、关闭页眉和页脚。彩色模板建议开启背景图形。

也可下载[包含 EXE、HTML 和组件许可的 ZIP](https://github.com/wenjiejiang0312/ResumeStudio/releases/latest/download/ResumeStudio-Windows-x64.zip)。

## 做一份简历

1. 点击「资料」替换示例，或在「文件」中清空当前语言的内容。也可以导入 [.md 简历](docs/markdown.md)，或者粘贴 Markdown 文本。
2. 在「内容」中拖动板块标题排序。展开板块可以改名、隐藏、添加条目，另可创建自由段落、分点列表和带时间的经历。获奖时间可以留空，或整栏隐藏。
3. 点击「模板」查看同一份简历的不同版式。在预览中点击项目可直接定位到相应输入框。窄屏上用「预览」和「编辑」切换。
4. 在「排版」中选择主题色、字号和间距。「适配一页」只调整排版，放不下时保留原样并自动分页。
5. 导出前检查隐私信息和总页数。隐藏手机号只影响专用字段，请另外检查正文及个人主页里的联系方式。

| 模板 | 排版特点 |
| --- | --- |
| 经典极简 | 黑白单栏，适合紧凑的项目描述 |
| 晴空横幅 | 浅色页眉、联系方式图标和分组标题 |
| 雾蓝双栏 | 首页面板展示姓名、教育和技能，右栏呈现经历，续页使用全宽 |
| 学术书页 | 居中衬线标题与双细线 |
| 左栏索引 | 小标题在左，正文在右 |
| 光轨履历 | 使用竖线和圆点串联各板块 |

## 文件、草稿与隐私

- **Markdown** 只导出当前语言可见文字。导入会替换当前语言的内容，包括隐藏的字段。可先看[格式说明与示例](docs/markdown.md)。
- **JSON** 包含两种语言的全部信息、隐藏项及排版。导入会替换两种语言的草稿。请妥善保管备份。
- 中英文独立编辑，不会自动翻译。Windows 版、网页版、下载的 HTML 各自保存本地草稿。换设备、移动 HTML 或清理浏览器数据前，请先导出 JSON。
- 支持 Ctrl + Z 撤销、Ctrl + Shift + Z 重做、Ctrl + S 备份草稿、Ctrl + P 导出 PDF。撤销记录只保留在当前会话中。

## 构建和测试

在项目根目录用 Node.js 构建单文件网页版。无需安装前端依赖。

```sh
node build.cjs
node tests/markdown.cjs
```

输出为 `dist/ResumeStudio.html`。更新 GitHub Pages 时运行 `node build.cjs --pages`，同步生成 `docs/app.html`，并提交两份源码目录 `src` 和 `docs` 的相关更改。下载页入口为 `docs/index.html`。

Windows 构建需要 PowerShell 7、Node.js、.NET Framework 4.8 和 WebView2 运行时。首次构建会下载指定版本的 WebView2 SDK 并核对文件摘要。测试使用独立的临时草稿目录和模拟桌面。

```powershell
pwsh -File ./build.ps1 -Test
```

输出包括 `dist/ResumeStudio.exe` 和 `dist/ResumeStudio-Windows-x64.zip`。应用内嵌微软 WebView2 SDK 的 LICENSE.txt 与 NOTICE.txt。

如需运行浏览器测试，请准备 Chrome 并安装 Playwright。测试覆盖中英文排版、分页、导入导出、隐私字段、草稿恢复和不同屏幕宽度。

```sh
npm install --no-save --package-lock=false playwright
node build.cjs --pages
node tests/layouts.cjs
node tests/editor.cjs
```

## 作者与版权

© 2026 wenjiejiang0312

本声明仅涉及简历工作台的原创部分。用户制作、分享和投递简历时无需标注工作台或作者。第三方组件的版权及许可单独保留。详见 [COPYRIGHT.txt](COPYRIGHT.txt)。
