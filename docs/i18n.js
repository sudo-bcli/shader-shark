export function preferredLanguage(read, browser) {
  for (const key of ['shader-shark.language','preferredLanguage']) {
    const choice = read(key);
    if (choice === 'zh-CN' || choice === 'en') return choice;
  }
  if (read('language') === 'en') return 'en';
  return /^zh(-|$)/i.test(browser) ? 'zh-CN' : 'en';
}

export function workText(work, field, language) {
  return (language === 'en' && work[field+'En']) || work[field] || '';
}

// Source strings are also the Chinese UI. Never translate editor text or CMS data here.
const english = {
  'Shader Shark · Godot 2D 着色器在线编辑器':'Shader Shark · Online Godot 2D Shader Editor',
  '在浏览器中编辑、调试和预览 Godot 4 的 canvas_item 着色器。实时渲染，支持调节参数和导入纹理。':'Edit, debug and preview Godot 4 canvas_item shaders in your browser. Adjust uniforms and import textures in real time.',
  '切换到浅色模式':'Switch to light mode',
  '切换到深色模式':'Switch to dark mode',
  '关于与快捷键':'About and shortcuts',
  '关于 Godot 4.8 与快捷键':'About Godot 4.8 and keyboard shortcuts',
  '作品库':'Library',
  '打开本地 .gdshader 文件':'Open a local .gdshader file',
  '打开':'Open',
  '导出 .gdshader 文件':'Export a .gdshader file',
  '导出':'Export',
  '运行 (Ctrl + Enter)':'Run (Ctrl + Enter)',
  '运行':'Run',
  '代码编辑器':'Code editor',
  '复制作品链接':'Copy link',
  '复制已发布的作品链接':'Copy the link to the published shader',
  '修改代码时自动编译':'Compile automatically as you type',
  '自动编译':'Auto-compile',
  '自动换行':'Wrap lines',
  '复制代码':'Copy code',
  'Godot 着色器代码':'Godot shader code',
  '调整面板宽度':'Resize panels',
  '着色器预览':'Shader preview',
  '预览':'Preview',
  '自适应':'Fit',
  '全屏预览':'Fullscreen preview',
  '退出全屏':'Exit fullscreen',
  'Godot 渲染画面':'Godot render',
  '重新加载':'Reload',
  '暂停':'Pause',
  '播放':'Play',
  '时间归零':'Restart from zero',
  '参数':'Uniforms',
  '纹理':'Texture',
  '恢复默认值':'Restore defaults',
  '重置':'Reset',
  '折叠面板':'Collapse panel',
  '展开面板':'Expand panel',
  '在代码中声明 uniform 以调节参数':'Declare a uniform in your shader to adjust it here.',
  '数值':'value',
  '输入纹理':'Input texture',
  '选择或拖入图片':'Choose or drop an image',
  'PNG / JPEG · 用作 TEXTURE':'PNG / JPEG · Used as TEXTURE',
  '关闭':'Close',
  '用 Godot 4.8 Web 在浏览器内渲染 2D':'Godot 4.8 Web renders 2D',
  '着色器。预览对象是铺满画面的 TextureRect，默认纹理为纯白色。可在「纹理」中载入本地图片。':'shaders in your browser. A TextureRect fills the preview with a white texture by default. Open the Texture tab to load an image.',
  '在「作品库」中选择作品，点击文件名旁的链接图标即可分享已发布的版本。编辑源码后，改动只保存在本地。':'Choose a shader in the Library and click the link icon beside its filename to share the published version. Edits stay in this browser.',
  '参数调整只影响预览。导出会保存左侧源码。草稿保存在当前浏览器，重要代码请及时导出。':'Uniform changes only affect the preview. Export saves the code in the editor. Drafts stay in this browser, so export important changes.',
  '切换注释':'Toggle comment',
  'GitHub 源码':'Source on GitHub',
  'Godot 许可':'Godot license',
  'CodeMirror 许可':'CodeMirror license',

  '主页作品':'Portfolio',
  '内置示例':'Built-in examples',
  '作品库暂时不可用 · 内置示例':'Library unavailable · Built-in examples',
  '作品库暂时不可用，已打开内置示例':'Library unavailable. Opened a built-in example.',
  '未找到这个作品，已打开内置示例':'Shader not found. Opened a built-in example.',
  '作品链接已复制':'Link copied',
  '浏览器无法保存草稿，请手动导出':'Could not save this draft. Export your code to keep it.',
  '代码已复制':'Code copied',
  '代码已选中，请按 Ctrl + C':'Code selected. Press Ctrl + C to copy.',
  '运行成功':'Shader running',
  '切换会替换当前草稿。需要保留时，请先取消并导出代码。继续切换吗？':'Switching shaders will replace this draft. To keep it, cancel and export your code first. Continue?',
  '仅支持 1 MB 以内的着色器文件':'Choose a shader file up to 1 MB.',
  '读取着色器文件失败':'Could not read the shader file.',
  '作品纹理加载失败，已使用默认白色纹理':'Could not load the texture. Using the default white texture.',
  '请选择 PNG 或 JPEG 图片':'Choose a PNG or JPEG image.',
  '请选择 12 MB 以内的图片':'Choose an image up to 12 MB.',
  '图片解析失败':'Could not decode the image.',

  '正在读取作品':'Loading shader',
  '正在加载引擎':'Loading engine',
  '正在加载 Godot 4.8':'Loading Godot 4.8',
  '正在加载 Godot':'Loading Godot',
  '正在启动 Godot':'Starting Godot',
  '请先重新加载引擎':'Reload the engine first.',
  '编译失败':'Compile failed',
  '编译成功':'Compiled',
  '待编译':'Pending',
  '引擎未能完成编译，请检查代码或重新加载。':'Compilation failed. Check the code or reload the editor.',
  '请声明 shader_type canvas_item; 当前预览仅支持 2D 着色器。':'Add “shader_type canvas_item;” to your code. Only 2D shaders are supported.',
  '着色器编译失败，请检查语法。':'Shader compilation failed. Check the syntax.',
  '无法加载 Godot 引擎':'Could not load the Godot engine.',
  '引擎启动失败':'Engine failed to start',
  '请通过 HTTP 打开此工具，或运行本地启动脚本。':'Open this page over HTTP or run the local launcher.',
  '请使用支持 WebAssembly 和流式解压的新版浏览器。':'Use a browser with WebAssembly and streaming decompression support.',
  '此浏览器的 WebGL 2 不可用，请打开图形加速后重试。':'WebGL 2 is unavailable. Enable graphics acceleration and try again.',
  '引擎加载时间过长，请检查网络连接。':'Engine loading timed out. Check your connection.'
};

export function translate(message, language) {
  if (language !== 'en') return message;
  if (Object.hasOwn(english,message)) return english[message];
  // Preserve Godot's diagnostic text and line number for navigation.
  return message.replace(/^第\s*(\d+)\s*行/, 'Line $1');
}
