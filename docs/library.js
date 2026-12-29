// The portfolio and this project share an origin on GitHub Pages.
// Work links resolve to published IDs only, never to arbitrary script or file URLs.
function mediaPath(value) {
  if (typeof value !== 'string') return '';
  if (/^https:\/\/[^/\s]+/i.test(value)) return value;
  if (value.startsWith('/media/') && !value.includes('..') && !value.includes('\\')) return value;
  return '';
}

export function readCatalog(data, builtins) {
  if (!Array.isArray(data)) throw new Error('Invalid shader catalog');
  const taken = new Set(['untitled', ...builtins.map(item => item.id)]);
  const works = [];
  for (const item of data) {
    if (!item || typeof item.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.id)
        || taken.has(item.id) || typeof item.title !== 'string' || !item.title.trim()
        || typeof item.code !== 'string' || !item.code.trim()) continue;
    taken.add(item.id);
    works.push({
      id:item.id, file:item.id+'.gdshader', title:item.title.trim(),
      titleEn:typeof item.titleEn === 'string' ? item.titleEn.trim() : '',
      descriptionEn:typeof item.descriptionEn === 'string' ? item.descriptionEn.trim() : '',
      code:item.code.replace(/\r\n?/g,'\n'), published:true,
      cover:mediaPath(item.cover), texture:mediaPath(item.texture),
      description:typeof item.description === 'string' ? item.description : '',
      tags:Array.isArray(item.tags) ? item.tags.filter(t=>typeof t==='string') : [],
      date:typeof item.date === 'string' ? item.date : ''
    });
  }
  return works;
}

export async function loadCatalog(builtins) {
  // Standalone copies run offline with the four bundled examples.
  if (!location.pathname.startsWith('/shader-shark/')) return [];
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(), 7000);
  try {
    const res = await fetch('/shaders.json', {cache:'no-cache', signal:controller.signal});
    if (!res.ok) throw new Error('Shader catalog '+res.status);
    return readCatalog(await res.json(), builtins);
  } finally {
    clearTimeout(timeout);
  }
}

export function initialSource(samples, requested, draft) {
  if (requested) return samples.find(item=>item.id===requested) || samples.find(item=>!item.published) || samples[0];
  if (typeof draft?.file === 'string' && typeof draft?.code === 'string') {
    // Older editor versions saved even untouched examples as drafts.
    return samples.find(item=>item.file===draft.file && item.code===draft.code)
      || {file:draft.file, code:draft.code, draft:true};
  }
  return samples[0];
}

export function workUrl(href,id) {
  const url = new URL(href);
  url.search = '';
  url.hash = '';
  if (id) url.searchParams.set('id',id);
  return url.href;
}
