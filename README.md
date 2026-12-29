# Shader Shark

**[打开在线编辑器](https://sudo-bcli.github.io/shader-shark/)** · [在主页中嵌入](#在主页中嵌入) · [本地运行](#本地运行)

在浏览器里编写并预览 Godot 4.8 的 2D `canvas_item` 着色器。编辑器使用 CodeMirror 5，画面由单线程 Godot Web 和 WebGL 2 渲染。所有运行资源随工具一起提供。

## 语言和外观

用顶部的 **EN / 中** 切换中英文，点太阳或月亮切换浅色和深色。首次打开时优先沿用个人主页的语言选择，否则使用浏览器语言。主题默认跟随系统。手动选择后，浏览器会单独记住编辑器的设置。切换不会重新加载预览、修改代码或重置参数。

## 发布作品

打开[作品库中的水波纹示例](https://sudo-bcli.github.io/shader-shark/?id=water-ripple)。选中作品后，文件名旁的链接按钮会复制该作品的公开网址。修改源码、调整参数或上传本地纹理不会修改线上作品。手动修改源码后，网址会移除作品标识，浏览器保存编辑草稿。

作品库从同一域名的 [shaders.json](https://sudo-bcli.github.io/shaders.json) 读取主页发布的作品。要发布新作品，在[主页的 Shader 管理页](https://app.pagescms.org/github/sudo-bcli/sudo-bcli.github.io/source/file/shaders)添加作品名、标识和完整源码，可选填介绍、封面、PNG 或 JPEG 纹理、日期和标签。保存到主页仓库的 `source` 分支，等部署完成后刷新作品库。已有作品的标识请保持不变。英文作品名和英文简介均可选填，留空时显示原文。

独立部署在其他路径时默认只加载内置示例。需要接入自己的作品库时，调整 [library.js](docs/library.js) 中的加载地址，数据格式参见[主页的作品列表](https://github.com/sudo-bcli/sudo-bcli.github.io/blob/source/public/shaders.json)。图片路径可指向同源的 `/media/`，外部纹理地址需允许跨域读取。加载作品列表失败时仍可使用内置示例。

## 在主页中嵌入

给项目卡片添加链接 `https://sudo-bcli.github.io/shader-shark/` 就能打开独立页面。要在主页内直接编辑，可以加入以下 HTML。

```html
<iframe
  src="https://sudo-bcli.github.io/shader-shark/"
  title="Shader Shark · Godot 2D 着色器编辑器"
  loading="lazy"
  allow="fullscreen; clipboard-write"
  allowfullscreen
  style="display:block;width:100%;height:clamp(680px,85vh,1000px);border:0"
></iframe>
```

宽度在 720 像素以上时，左边是编辑器，右边是预览。较窄的窗口会自动改为上下排列，向下滚动可查看参数。

## 本地运行

Windows 可双击 `start.cmd`。也可用 Python 3.9 或更新版本运行 `python serve.py`。服务器只监听本机回环地址，关闭终端即可停止。浏览器需支持 WebAssembly、WebGL 2 与 DecompressionStream。直接双击 HTML 会受本地文件访问限制。

## GitHub Pages

发布源为 `main` 分支的 `/docs` 目录。直接提交静态文件，`docs/.nojekyll` 用于跳过 Jekyll 处理。更新预览引擎后，需要一起提交重新导出的 `docs/engine/`。

在其他静态网站上部署时，完整上传 `docs/` 下的内容并保留目录结构。引擎文件 `engine/preview.bin` 已用 gzip 压缩，由应用自行解压。将其作为普通二进制文件提供，不要手动添加 Content-Encoding 响应头。

## 使用

- 左侧输入源码，停止输入 350 毫秒后自动编译。也可以关闭自动编译，按 Ctrl + Enter 运行。点击报错可跳到对应行，编译失败时保留上一份有效材质。
- 右侧可暂停动画、时间归零、切换画幅和全屏。拖动中间分隔线调整两侧宽度，双击恢复等宽。
- 参数面板可编辑标量、布尔、颜色和常用向量。滑块读取 `hint_range`。调整只作用于预览，按「重置」恢复代码默认值。
- 纹理面板接受不超过 12 MB 的 PNG 和 JPEG，长边超过 2048 像素时会等比缩小。预览将图像铺满 TextureRect，默认使用纯白纹理。
- Ctrl + / 切换行注释。Ctrl + S 将左侧源码导出为 `.gdshader`。仅当前文件名和代码在浏览器本地自动保存，纹理和调参值不写入草稿。
- 支持独立的 2D 着色器。没有项目内的资源、灯光、其他场景节点或外部 include。引擎会将内置 TIME 替换为每帧更新的私有参数以便暂停和重置。预览不更改导出的源码。

## 修改与检查

编辑网页直接修改 `docs/index.html`、`docs/lab.css` 和 `docs/lab.js`，英文文案在 `docs/i18n.js`。示例在 `docs/silk.js` 与 `docs/examples.js`。Godot 项目在 `godot/`。

运行 `node --test library.test.mjs` 检查语言选择、双语文案、作品列表与分享链接，建议使用 Node.js 22.12+。

使用 Godot 4.8 标准版与对应的 Web 导出模板，在项目根目录运行以下 PowerShell 命令。

```powershell
godot --headless --path godot --script test_preview.gd
.\godot\export.ps1
```

测试包含故意写错的 shader 函数，以验证报错行和材质回退。完整导出会更新内置引擎许可，压缩 WebAssembly，并在引擎加载器中接入网页的解压函数。纯前端改动无需重新导出。

[Godot 及组件许可](docs/godot-license.txt) · [CodeMirror 许可](docs/vendor/LICENSE)
