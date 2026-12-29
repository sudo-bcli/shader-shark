import test from 'node:test';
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
