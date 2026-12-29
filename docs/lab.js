import {loadCatalog, initialSource, workUrl} from './library.js?v=3';
import {preferredLanguage, translate, workText} from './i18n.js?v=3';
const $ = id => document.getElementById(id);
const node = (tag, cls, content) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (content != null) el.textContent = content;
  return el;
};
const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function remember(key, value) {
  try { localStorage.setItem(key,value); } catch {}
}
let language = preferredLanguage(read,navigator.languages?.[0] || navigator.language);
const t = text => translate(text,language);
const titleOf = item => workText(item,'title',language);
const description = document.querySelector('meta[name="description"]');
const originalDescription = description.content;
const originalTitle = document.title;
// Capture only UI labels, before any user content or CodeMirror nodes exist.
const labels = [];
for (const el of document.querySelectorAll('[title],[aria-label],[alt]')) {
  for (const attr of ['title','aria-label','alt']) {
    const text = el.getAttribute(attr);
    if (text) labels.push({el,attr,text});
  }
}
for (const el of document.querySelectorAll('[data-i18n]')) el.dataset.i18n = el.textContent;
function setMessage(el, text) {
  el.dataset.i18n = text;
  el.textContent = t(text);
}
function buttonLabel(id,text) {
  $(id).ariaLabel = $(id).title = t(text);
}
function setTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  $('theme').innerHTML = icon(dark ? 'sun' : 'moon');
  buttonLabel('theme',dark ? '切换到浅色模式' : '切换到深色模式');
}
let manualTheme = ['light','dark'].includes(read('shader-shark.theme'));
$('theme').onclick = () => {
  manualTheme = true;
  setTheme(root.dataset.theme !== 'dark');
  remember('shader-shark.theme',root.dataset.theme);
};
systemDark.addEventListener('change',e=>{ if (!manualTheme) setTheme(e.matches); });

let refreshEditor;
function localize() {
  const en = language === 'en';
  root.lang = language;
  description.content = t(originalDescription);
  document.title = t(originalTitle);
  for (const {el,attr,text} of labels) el.setAttribute(attr,t(text));
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  $('language').textContent = en ? '中' : 'EN';
  $('language').lang = en ? 'zh-CN' : 'en';
  buttonLabel('language',en ? '切换到中文' : 'Switch to English');
  setTheme(root.dataset.theme === 'dark');
  refreshEditor?.();
}
$('language').onclick = () => {
  closeMenus();
  language = language === 'en' ? 'zh-CN' : 'en';
  remember('shader-shark.language',language);
  localize();
};
localize();

let notice;
function toast(message) {
  clearTimeout(notice);
  setMessage($('toast'),message);
  $('toast').hidden = false;
  notice = setTimeout(() => $('toast').hidden = true, 2300);
}
const words = text => Object.fromEntries(text.split(/\s+/).map(s => [s,true]));
const shaderMode = {
  name: 'clike',
  keywords: words('shader_type render_mode uniform global instance group_uniforms varying const struct return if else break for while do continue switch case default discard in out inout lowp mediump highp flat smooth'),
  types: words('void bool int uint float vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 sampler2D sampler2DArray sampler3D samplerCube samplerCubeArray canvas_item'),
  atoms: words('true false UV TIME COLOR TEXTURE TEXTURE_PIXEL_SIZE SCREEN_PIXEL_SIZE SCREEN_UV FRAGCOORD PI TAU E VERTEX NORMAL POINT_SIZE LIGHT LIGHT_VERTEX INSTANCE_ID VERTEX_ID MODEL_MATRIX CANVAS_MATRIX SCREEN_MATRIX'),
  builtin: words('hint_range source_color hint_screen_texture hint_default_white hint_default_black hint_enum filter_linear filter_nearest repeat_enable unshaded blend_mix blend_add blend_disabled'),
  blockKeywords: words('if else for while do switch'),
  hooks: {token(stream, state, style) {
    if (style === 'variable' && stream.match(/^\s*\(/,false)) return 'builtin';
  }}
};
const exampleTitles = {silk:'Silk Ribbons',sunset:'Neon Sunset',caustics:'Underwater Caustics',pixels:'Pixel Waves'};
const builtins = [window.silk, ...window.extraExamples].map(item=>{
  const id = item.file.split('.')[0];
  return {...item,id,titleEn:exampleTitles[id]};
});
const requested = new URLSearchParams(location.search).get('id');
const catalog = loadCatalog(builtins).catch(()=>null);
// Open built-ins and local drafts without waiting on the portfolio.
const shared = requested && !builtins.some(item=>item.id===requested);
if (shared) setMessage($('loadtext'),'正在读取作品');
const published = shared ? await catalog : [];
const samples = [...(published || []), ...builtins, {
  file:'untitled.gdshader', title:'新建着色器', titleEn:'New shader',
  code:'shader_type canvas_item;\n\nvoid fragment() {\n    COLOR = vec4(UV, 0.5, 1.0);\n}\n'
}];
const draftKey = 'shader-shark.v1';
let draft;
try { draft = JSON.parse(localStorage.getItem(draftKey)); } catch {}
let current = initialSource(samples,requested,draft);
let savedCode = current.draft ? null : current.code;
let textureVersion = 0;
let catalogFailed = published === null;
if (shared) {
  setMessage($('loadtext'),'正在加载 Godot 4.8');
  if (current.id!==requested) toast(catalogFailed ? '作品库暂时不可用，已打开内置示例' : '未找到这个作品，已打开内置示例');
}
$('file').textContent = current.file;
const editor = CodeMirror($('editor'), {
  value:current.code, mode:shaderMode, theme:'lab', indentUnit:4, tabSize:4,
  lineNumbers:true, styleActiveLine:true, matchBrackets:true, autoCloseBrackets:true,
  screenReaderLabel:t('Godot 着色器代码'), extraKeys:{
    Tab:cm => cm.somethingSelected() ? cm.indentSelection('add') : cm.execCommand('insertSoftTab'),
    'Shift-Tab':'indentLess', 'Ctrl-/':'toggleComment', 'Cmd-/':'toggleComment'
  }
});
let ready = false, playing = true, compileTimer, pendingSave, issue, renderFailed = false;
let uniforms = [], overrides = new Map(), inputTexture = '';
function status(message, type = '') {
  $('state').className = type;
  $('state').querySelector('svg')?.remove();
  setMessage($('statusText'),message);
  if (type === 'ok') $('state').insertAdjacentHTML('afterbegin',icon('ok'));
}
function clearError() {
  if (issue != null && editor.getLineNumber(issue) != null) {
    editor.removeLineClass(issue,'background','bad-line');
    editor.removeLineClass(issue,'gutter','bad-line');
  }
  issue = null;
  $('error').hidden = true;
}
function showError(message) {
  status('编译失败','bad');
  setMessage($('error'),message);
  $('error').hidden = false;
  const match = message.match(/第\s*(\d+)\s*行/);
  if (match) {
    const n = Math.min(editor.lastLine(),Math.max(0,Number(match[1])-1));
    issue = editor.addLineClass(n,'background','bad-line');
    editor.addLineClass(n,'gutter','bad-line');
  }
}
$('error').onclick = () => {
  if (!issue) return;
  const line = editor.getLineNumber(issue);
  editor.focus();
  editor.setCursor({line,ch:0});
  editor.scrollIntoView({line,ch:0},55);
};
function save() {
  // Just following a public link must never replace the visitor's draft.
  pendingSave = null;
  if (current.id && editor.getValue()===current.code) return;
  try {
    localStorage.setItem(draftKey,JSON.stringify({file:current.file, code:editor.getValue()}));
  } catch { toast('浏览器无法保存草稿，请手动导出'); }
}
window.addEventListener('pagehide',save);
function compile() {
  clearTimeout(compileTimer);
  if (!ready) return;
  clearError();
  try { window.gdCompile(editor.getValue()); }
  catch (err) { showError('引擎未能完成编译，请检查代码或重新加载。'); console.error(err); }
}
function setPageTitle() {
  const name = titleOf(current) || current.file;
  document.title = name + ' · Shader Shark';
}
function updateLink(id) {
  $('share').hidden = !id;
  if (new URLSearchParams(location.search).get('id') !== (id || null)) {
    history.replaceState(null,'',workUrl(location.href,id));
  }
}
$('share').hidden = !current.id;
if (requested && requested!==current.id) updateLink(null);
$('share').onclick = async () => {
  const url = workUrl(location.href,current.id);
  try {
    await navigator.clipboard.writeText(url);
    toast('作品链接已复制');
  } catch { window.prompt(t('复制作品链接'),url); }
};
editor.on('change', () => {
  updateLink(current.id && editor.getValue()===current.code ? current.id : null);
  clearTimeout(compileTimer);
  clearTimeout(pendingSave);
  pendingSave = setTimeout(save,350);
  clearError();
  if (ready) status('待编译');
  if ($('auto').checked) compileTimer = setTimeout(compile,350);
});
function updateCursor() {
  const p = editor.getCursor();
  $('cursor').textContent = language === 'en'
    ? 'Ln '+(p.line+1)+', Col '+(p.ch+1)
    : '行 '+(p.line+1)+'，列 '+(p.ch+1);
}
editor.on('cursorActivity',updateCursor);
$('auto').onchange = () => {
  clearTimeout(compileTimer);
  if ($('auto').checked) compile();
};
$('wrap').onclick = () => {
  const next = !editor.getOption('lineWrapping');
  editor.setOption('lineWrapping',next);
  $('wrap').setAttribute('aria-pressed',next);
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(editor.getValue()); toast('代码已复制'); }
  catch { editor.focus(); editor.execCommand('selectAll'); toast('代码已选中，请按 Ctrl + C'); }
};
$('run').onclick = () => {
  if (!ready) return toast(renderFailed ? '请先重新加载引擎' : '正在加载 Godot');
  compile();
  if ($('error').hidden) toast('运行成功');
};
$('download').onclick = () => {
  const url = URL.createObjectURL(new Blob([editor.getValue()],{type:'text/plain;charset=utf-8'}));
  const link = node('a');
  link.download = current.file.replace(/\.(gdshader|txt|shader)$/i,'') + '.gdshader';
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),3000);
  savedCode = editor.getValue();
};
function loadSource(item) {
  const code = editor.getValue();
  const unmodifiedSample = samples.some(s=>s.file===current.file && s.code===code);
  if (code !== item.code && !unmodifiedSample && code !== savedCode &&
      !window.confirm(t('切换会替换当前草稿。需要保留时，请先取消并导出代码。继续切换吗？'))) return;
  // Flush unsaved edits before changing documents, even inside the debounce interval.
  if (pendingSave) { clearTimeout(pendingSave); save(); }
  current = item;
  setPageTitle();
  updateLink(item.id);
  loadTexture(item);
  savedCode = item.code;
  overrides.clear();
  $('file').textContent = item.file;
  editor.setValue(item.code);
  editor.clearHistory();
  save();
  resetTime();
  compile();
}
$('open').onclick = () => $('source').click();
$('source').onchange = async () => {
  const file = $('source').files[0];
  $('source').value = '';
  if (!file) return;
  if (file.size > 1024 * 1024) return toast('仅支持 1 MB 以内的着色器文件');
  try { loadSource({file:file.name, code:await file.text()}); }
  catch { toast('读取着色器文件失败'); }
};
$('version').onclick = () => $('help').showModal();
function closeMenus() {
  for (const el of document.querySelectorAll('.menu')) {
    el.hidden = true;
    el.previousElementSibling.setAttribute('aria-expanded',false);
  }
}
function workOption(item) {
  const button = node('button','work');
  const swatch = node(item.cover ? 'img' : 'span','swatch');
  if (item.cover) {
    swatch.alt = '';
    swatch.loading = 'lazy';
    swatch.referrerPolicy = 'no-referrer';
    swatch.src = item.cover;
  }
  const info = node('span','work-info');
  info.append(node('span',null,titleOf(item)));
  const summary = workText(item,'description',language);
  if (summary) info.append(node('small',null,summary));
  const meta = [...item.tags,item.date].filter(Boolean).join(' · ');
  if (meta) info.append(node('small','meta',meta));
  button.append(swatch,info);
  return button;
}
function menu(id,list,active,action) {
  const button = $(id), panel = button.nextElementSibling;
  button.onclick = () => {
    const show = panel.hidden;
    closeMenus();
    if (!show) return;
    panel.replaceChildren();
    list.forEach((item,index) => {
      const selected = active(item);
      const option = item.published ? workOption(item) : node('button',null,titleOf(item));
      if (id==='examples' && index===0 && item.published) panel.append(node('span','group',t('主页作品')));
      if (item===builtins[0] && (index>0 || catalogFailed)) {
        panel.append(node('span','group',t(catalogFailed?'作品库暂时不可用 · 内置示例':'内置示例')));
      }
      if (id==='examples' && !item.published) {
        if (index===list.length-1) option.insertAdjacentHTML('afterbegin',icon('plus'));
        else option.prepend(node('span','swatch '+item.file.split('.')[0]));
      }
      option.setAttribute('aria-pressed',selected);
      if (selected) option.insertAdjacentHTML('beforeend',icon('check'));
      option.onclick = () => { closeMenus(); action(item); };
      panel.append(option);
    });
    panel.hidden = false;
    button.setAttribute('aria-expanded',true);
  };
}
document.addEventListener('pointerdown',e => { if (!e.target.closest('.drop')) closeMenus(); });
menu('examples',samples,s=>s===current,loadSource);
if (!shared) catalog.then(items=>{
  if (items?.length) samples.unshift(...items);
  catalogFailed = items===null;
  if (!$('library').hidden && (catalogFailed || items?.length)) {
    closeMenus();
    $('examples').click();
  }
});
let ratio = 0;
const canvas = $('canvas');
function resize() {
  const view = $('viewport');
  let w = view.clientWidth, h = view.clientHeight;
  if (ratio) {
    if (w/h > ratio) w = Math.round(h * ratio);
    else h = Math.round(w / ratio);
  }
  if (!w || !h) return;
  const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1920/Math.max(w,h));
  canvas.style.width = w+'px';
  canvas.style.height = h+'px';
  const width = Math.round(w*scale), height = Math.round(h*scale);
  if (canvas.width!==width) canvas.width = width;
  if (canvas.height!==height) canvas.height = height;
  $('resolution').textContent = width+' × '+height;
}
new ResizeObserver(resize).observe($('viewport'));
new ResizeObserver(()=>editor.refresh()).observe($('editor'));
menu('size',[{title:'自适应',titleEn:'Fit',ratio:0},{title:'16 : 9',ratio:16/9},{title:'4 : 3',ratio:4/3},{title:'1 : 1',ratio:1},{title:'9 : 16',ratio:9/16}], s=>s.ratio===ratio, s=>{
  setMessage($('size').firstElementChild,s.title);
  ratio = s.ratio;
  resize();
});
function fullButton() {
  const active = !!document.fullscreenElement || $('player').classList.contains('max');
  $('full').innerHTML = icon(active?'shrink':'expand');
  buttonLabel('full',active?'退出全屏':'全屏预览');
}
$('full').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if ($('player').classList.contains('max')) $('player').classList.remove('max');
  else {
    try { await $('player').requestFullscreen(); }
    catch { $('player').classList.add('max'); }
  }
  fullButton();
};
document.addEventListener('fullscreenchange',fullButton);
window.addEventListener('keydown',e=>{
  if (e.key==='Escape') {
    closeMenus();
    $('player').classList.remove('max');
    fullButton();
  }
  if (e.ctrlKey || e.metaKey) {
    const action = {enter:'run',s:'download'}[e.key.toLowerCase()];
    if (action) { e.preventDefault(); $(action).click(); }
  }
},true);
function splitAt(percent) {
  const n = Math.min(74,Math.max(26,percent));
  document.documentElement.style.setProperty('--side',n+'%');
  $('split').setAttribute('aria-valuenow',Math.round(n));
}
$('split').onpointerdown=e=>{
  $('split').setPointerCapture(e.pointerId);
  $('split').classList.add('dragging');
};
$('split').onpointermove=e=>{
  if ($('split').hasPointerCapture(e.pointerId)) splitAt(e.clientX/window.innerWidth*100);
};
$('split').onlostpointercapture=()=>$('split').classList.remove('dragging');
$('split').ondblclick=()=>splitAt(50);
$('split').onkeydown=e=>{
  if (['ArrowLeft','ArrowRight'].includes(e.key)) splitAt(Number($('split').getAttribute('aria-valuenow'))+(e.key==='ArrowLeft'?-2:2));
};
function resetTime() {
  if (ready) window.gdResetTime();
  $('time').textContent = '00:00.00';
}
$('play').onclick = () => {
  playing = !playing;
  if (ready) window.gdPlay(playing);
  $('play').innerHTML = icon(playing?'pause':'play');
  buttonLabel('play',playing?'暂停':'播放');
};
$('restart').onclick = resetTime;
window.labTick = (time,fps) => {
  const pad = v=>String(Math.floor(v)).padStart(2,'0');
  $('time').textContent = pad(time/60)+':'+pad(time%60)+'.'+pad((time*100)%100);
  $('fps').textContent = Math.round(fps)+' FPS';
};
window.labCompiled = data => {
  const result = JSON.parse(data);
  if (!result.ok) return showError(result.error);
  status('编译成功','ok');
  uniforms = result.uniforms;
  showControls();
};
window.labReady = () => {
  // Leave the bridge callback before calling into the engine again.
  setTimeout(() => {
    ready = true;
    setPageTitle();
    resize();
    if (inputTexture) window.gdTexture(inputTexture);
    window.gdPlay(playing);
    compile();
    $('loading').hidden = true;
  },0);
};
window.loadGodotRuntime = async path => {
  const response = await fetch(path+'.bin');
  if (!response.ok) throw new Error('无法加载 Godot 引擎');
  const total = Number(response.headers.get('Content-Length')) || 9680693;
  let bytes = 0;
  const counter = new TransformStream({
    transform(chunk, out) {
      bytes += chunk.byteLength;
      $('progress').value = Math.min(1,bytes/total);
      if (bytes>=total) setMessage($('loadtext'),'正在启动 Godot');
      out.enqueue(chunk);
    }
  });
  return new Response(response.body.pipeThrough(counter).pipeThrough(new DecompressionStream('gzip')), {headers:{'Content-Type':'application/wasm'}});
};
function loadError(error) {
  if (ready) return;
  renderFailed = true;
  status('引擎启动失败','bad');
  setMessage($('loadtext'),error.message || String(error));
  $('retry').hidden = false;
  $('progress').hidden = true;
}
$('retry').onclick = () => location.reload();
async function launch() {
  if (location.protocol === 'file:') throw new Error('请通过 HTTP 打开此工具，或运行本地启动脚本。');
  if (!window.WebAssembly || !window.DecompressionStream) throw new Error('请使用支持 WebAssembly 和流式解压的新版浏览器。');
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('此浏览器的 WebGL 2 不可用，请打开图形加速后重试。');
  resize();
  const engine = new Engine({
    executable:'engine/preview', canvas, canvasResizePolicy:0, focusCanvas:false, persistentPaths:[],
    onPrintError: (...args) => console.error(...args)
  });
  setTimeout(()=> { if (!ready && !renderFailed) loadError(new Error('引擎加载时间过长，请检查网络连接。')); },45000);
  await engine.startGame();
}
window.addEventListener('unhandledrejection',e=>{ if (!ready) loadError(e.reason); });
launch().catch(loadError);

function selectTab(textures) {
  $('texturePanel').hidden = !textures;
  $('controls').hidden = textures;
  for (const id of ['textures','params']) {
    const active = (id==='textures') === textures;
    $(id).classList.toggle('selected',active);
    $(id).setAttribute('aria-pressed',active);
  }
  if ($('inspector').classList.contains('closed')) $('collapse').click();
}
$('params').onclick = ()=>selectTab(false);
$('textures').onclick = ()=>selectTab(true);
$('collapse').onclick = () => {
  const collapsed = $('inspector').classList.toggle('closed');
  $('collapse').setAttribute('aria-expanded',!collapsed);
  buttonLabel('collapse',collapsed?'展开面板':'折叠面板');
};
$('reset').onclick = () => {
  if (!$('texturePanel').hidden) return loadTexture(current);
  overrides.clear();
  uniforms.forEach(item=>window.gdParam(item.name,JSON.stringify(item.value)));
  showControls();
};
function showControls() {
  const panel = $('controls');
  panel.replaceChildren();
  if (!uniforms.length) {
    const hint = node('div','empty');
    setMessage(hint,'在代码中声明 uniform 以调节参数');
    panel.append(hint);
  }
  const previous = overrides;
  overrides = new Map();
  for (const u of uniforms) {
    const row = node('div','prop');
    const label = node('span','key',u.name);
    label.title = u.type+' '+u.name;
    row.append(label);
    const key = JSON.stringify(u);
    let val = previous.get(key) ?? u.value;
    function setValue(v) {
      val = v;
      overrides.set(key,v);
      window.gdParam(u.name,JSON.stringify(v));
    }
    if (previous.has(key)) setValue(val);
    function input(kind,title=u.name) {
      const element = node('input');
      element.type = kind;
      element.setAttribute('aria-label',title);
      return element;
    }
    function numeric(v,title,set,min,max,step) {
      const el = input('number',title);
      if (min!=null) el.min = min;
      if (max!=null) el.max = max;
      el.step = step || 'any';
      // Discard float32 representation noise without quantizing real steps.
      const format = n => {
        const clean = Number(n.toPrecision(7));
        return step===1 || Math.abs(clean * 100 - Math.round(clean * 100)) > 1e-8
          ? String(clean) : clean.toFixed(2);
      };
      el.value = format(v);
      el.oninput = ()=>{
        let n = el.valueAsNumber;
        if (!Number.isFinite(n)) return;
        v = Math.max(min??-Infinity,Math.min(max??Infinity,step===1?Math.round(n):n));
        set(v);
      };
      el.onchange = el.onblur = ()=>{ el.value = format(v); };
      el.refresh = n=>{ v = n; el.value = format(n); };
      return el;
    }
    if (u.type==='bool') {
      const toggle = input('checkbox');
      toggle.setAttribute('role','switch');
      toggle.checked = val;
      toggle.onchange = ()=>setValue(toggle.checked);
      row.append(toggle);
    } else if (u.color) {
      const swatch = node('label','colorField');
      const field = input('color'), hex = node('span','colorCode');
      field.value = '#'+val.slice(0,3).map(c=>Math.min(255,Math.max(0,Math.round(c*255))).toString(16).padStart(2,'0')).join('');
      function paint() { hex.textContent = field.value.toUpperCase(); swatch.style.background = field.value; }
      paint();
      field.oninput = () => {
        paint();
        const rgb = field.value.slice(1).match(/../g).map(h=>parseInt(h,16)/255);
        setValue([...rgb,...val.slice(3)]);
      };
      swatch.append(field);
      if (val.length===4) {
        const group = node('div','fieldSet');
        const alpha = numeric(val[3],u.name+' alpha',a=>setValue([...val.slice(0,3),a]),0,1,0.01);
        alpha.style.width='56px';
        group.append(swatch,hex,alpha);
        row.append(group);
      } else row.append(swatch,hex);
    } else if (Array.isArray(val)) {
      const fields = node('div','fieldSet');
      val.forEach((v,i)=>fields.append(numeric(v,u.name+'.'+'xyzw'[i],n=>{
        const next = val.slice(); next[i]=n; setValue(next);
      })));
      row.append(fields);
    } else {
      const range = input('range');
      const bound = Math.max(1,Math.ceil(Math.abs(u.value)*2));
      const step = u.type==='int' ? 1 : Number((u.step || 0.01).toPrecision(6));
      range.min = u.min == null ? -bound : Number(u.min.toPrecision(6));
      range.max = u.max == null ? bound : Number(u.max.toPrecision(6));
      range.step = step;
      const update = () => {
        if (u.min==null && val < +range.min) range.min = val;
        if (u.max==null && val > +range.max) range.max = val;
        range.value = val;
        const pct = (range.valueAsNumber - +range.min)/(+range.max - +range.min);
        range.style.setProperty('--level',pct*100+'%');
      };
      const numericField = numeric(val,u.name+' '+t('数值'),n=>{setValue(n);update();},u.min,u.max,step);
      numericField.dataset.uniform = u.name;
      range.oninput = () => { setValue(Number(range.valueAsNumber.toPrecision(7))); numericField.refresh(val); update(); };
      update();
      row.append(range,numericField);
    }
    panel.append(row);
  }
}
function setTexture(data,name,meta) {
  inputTexture = data;
  if (ready) window.gdTexture(data);
  $('thumbnail').hidden = !data;
  if (data) $('thumbnail').src = data;
  else $('thumbnail').removeAttribute('src');
  if (data) {
    delete $('textureName').dataset.i18n;
    delete $('textureMeta').dataset.i18n;
    $('textureName').textContent = name;
    $('textureMeta').textContent = meta;
  } else {
    setMessage($('textureName'),'选择或拖入图片');
    setMessage($('textureMeta'),'PNG / JPEG · 用作 TEXTURE');
  }
}
async function loadTexture(item) {
  const version = ++textureVersion;
  setTexture('');
  if (!item.texture) return;
  try {
    const response = await fetch(item.texture,{credentials:'omit',referrerPolicy:'no-referrer'});
    if (!response.ok) throw new Error('Texture unavailable');
    if (Number(response.headers.get('Content-Length'))>12*1024*1024) throw new Error('Large texture');
    const blob = await response.blob();
    if (version!==textureVersion) return;
    await textureFile(new File([blob],item.texture.split('/').pop(),{type:blob.type}),version);
  } catch {
    if (version===textureVersion) toast('作品纹理加载失败，已使用默认白色纹理');
  }
}
if (current.texture) loadTexture(current);
async function textureFile(file,version = ++textureVersion) {
  if (!file) return;
  if (!['image/png','image/jpeg'].includes(file.type)) return toast('请选择 PNG 或 JPEG 图片');
  if (file.size>12*1024*1024) return toast('请选择 12 MB 以内的图片');
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1,2048/Math.max(image.width,image.height));
    const c = node('canvas');
    c.width = Math.max(1,Math.round(image.width*scale));
    c.height = Math.max(1,Math.round(image.height*scale));
    c.getContext('2d').drawImage(image,0,0,c.width,c.height);
    image.close();
    if (version===textureVersion) setTexture(c.toDataURL(),file.name,c.width+' × '+c.height+' · TEXTURE');
  } catch { if (version===textureVersion) toast('图片解析失败'); }
}
$('textureFile').onchange = () => {
  textureFile($('textureFile').files[0]);
  $('textureFile').value = '';
};
$('textureTarget').onkeydown = e=>{ if (e.key==='Enter'||e.key===' ') { e.preventDefault(); $('textureFile').click(); } };
$('textureTarget').ondragover = e=>{ e.preventDefault(); $('textureTarget').classList.add('over'); };
$('textureTarget').ondragleave = ()=>$('textureTarget').classList.remove('over');
$('textureTarget').ondrop = e=>{
  e.preventDefault();
  $('textureTarget').classList.remove('over');
  textureFile(e.dataTransfer.files[0]);
};

// Update presentation in place. Leave the document, renderer and uniform values alone.
refreshEditor = () => {
  setPageTitle();
  updateCursor();
  editor.setOption('screenReaderLabel',t('Godot 着色器代码'));
  fullButton();
  buttonLabel('play',playing?'暂停':'播放');
  buttonLabel('collapse',$('inspector').classList.contains('closed')?'展开面板':'折叠面板');
  for (const field of $('controls').querySelectorAll('[data-uniform]')) {
    field.setAttribute('aria-label',field.dataset.uniform+' '+t('数值'));
  }
};
refreshEditor();
