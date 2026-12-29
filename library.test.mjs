import test from 'node:test';
import {readFileSync} from 'node:fs';
import {preferredLanguage,translate,workText} from './docs/i18n.js';
import assert from 'node:assert/strict';
import {initialSource, readCatalog, workUrl} from './docs/library.js';

const builtin = {id:'silk', file:'silk.gdshader', code:'shader_type canvas_item;'};
const entry = {
  id:'water-ripple', title:'水波纹', code:'shader_type canvas_item;\r\nvoid fragment() {}',
  cover:'/media/ripple.webp', texture:'/media/water.jpg', tags:['UV'], date:'2026-01-01'
};
const [work] = readCatalog([entry], [builtin]);

test('portfolio content includes shareable source, preview assets and metadata',()=>{
  assert.equal(work.file,'water-ripple.gdshader');
  assert.equal(work.code,entry.code.replace('\r',''));
  assert.equal(work.texture,entry.texture);
  assert.equal(work.cover,entry.cover);
  assert.deepEqual(work.tags,entry.tags);
  assert.equal(work.date,entry.date);
});

test('malformed and duplicate works cannot hide the built-ins',()=>{
  const withId = id=>({...entry,id});
  const list = readCatalog([null,{},entry,entry,withId('silk'),withId('untitled'),withId('../bad')],[builtin]);
  assert.deepEqual(list,[work]);
  assert.throws(()=>readCatalog({},[builtin]));
  const [clean] = readCatalog([{...entry,cover:'javascript:bad',texture:'//other.example/file.png'}],[builtin]);
  assert.equal(clean.cover,'');
  assert.equal(clean.texture,'');
});

test('a shared URL opens the published shader even with an existing local draft',()=>{
  const draft = {file:'sketch.gdshader',code:'my edits'};
  const works = [work,builtin];
  assert.equal(initialSource(works,entry.id,draft),work);
  assert.equal(initialSource(works,'missing',draft),builtin);
  assert.equal(initialSource(works,null,draft).code,draft.code);
  assert.equal(initialSource([builtin],null,null),builtin);
  assert.equal(initialSource([builtin],null,{...builtin}),builtin);
});

test('links share IDs only and return to the editor after an edit',()=>{
  const base = 'https://sudo-bcli.github.io/shader-shark/';
  assert.equal(workUrl(base+'?from=test#fragment',entry.id),base+'?id=water-ripple');
  assert.equal(workUrl(base+'?id=water-ripple',null),base);
});

test('editor language, homepage language and browser locale apply in order',()=>{
  const settings = new Map();
  const language = locale=>preferredLanguage(key=>settings.get(key),locale);
  assert.equal(language('zh-Hant'),'zh-CN');
  assert.equal(language('ja-JP'),'en');
  settings.set('language','zh-CN'); // The previous homepage stored this automatically.
  assert.equal(language('en-US'),'en');
  settings.set('language','en');
  assert.equal(language('zh-CN'),'en');
  settings.set('preferredLanguage','zh-CN');
  assert.equal(language('en-US'),'zh-CN');
  settings.set('shader-shark.language','en');
  assert.equal(language('zh-CN'),'en');
  settings.set('shader-shark.language','invalid');
  assert.equal(language('en-US'),'zh-CN');
});

test('a published shader can translate each field independently without changing source',()=>{
  const source = {...entry,titleEn:'  Water  ',description:'波纹',descriptionEn:'  '};
  const [water] = readCatalog([source],[builtin]);
  assert.equal(workText(water,'title','en'),'Water');
  assert.equal(workText(water,'title','zh-CN'),entry.title);
  assert.equal(workText(water,'description','en'),'波纹');
  assert.equal(workText(work,'title','en'),entry.title);
  assert.equal(water.code,work.code);
  const [partial] = readCatalog([{...source,titleEn:17,descriptionEn:'Ripples'}],[builtin]);
  assert.equal(workText(partial,'title','en'),entry.title);
  assert.equal(workText(partial,'description','en'),'Ripples');
});

test('the diagnostic keeps the Godot message and line number in both languages',()=>{
  const diagnostic = '第 6 行 · Unknown identifier “speed”.';
  assert.equal(translate(diagnostic,'en'),'Line 6 · Unknown identifier “speed”.');
  assert.equal(translate(diagnostic,'zh-CN'),diagnostic);
  assert.equal(translate('WebGL context lost','en'),'WebGL context lost');
  assert.equal(translate('编译成功','en'),'Compiled');
});

test('all marked labels, tooltips and accessibility text have English translations',()=>{
  const html = readFileSync(new URL('./docs/index.html',import.meta.url),'utf8');
  const labels = html.matchAll(/data-i18n[^>]*>([^<]+)<|(?:title|aria-label|alt)="([^"]+)"/g);
  for (const [,content,attribute] of labels) {
    const label = content || attribute;
    assert.doesNotMatch(translate(label,'en'),/\p{Script=Han}/u,label);
  }
});
