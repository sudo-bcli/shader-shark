function icon(name) {
  const paths = {
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
    moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
    code: 'M7.5 6 2 12l5.5 6m9-12 5.5 6-5.5 6M14 3l-4 18',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    folder: 'M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v1M3 19l2-8h17l-2 8H3Z',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    play: 'M6 4.8a1 1 0 0 1 1.5-.87l12.3 7.2a1 1 0 0 1 0 1.74l-12.3 7.2A1 1 0 0 1 6 19.2z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    down: 'm6 9 6 6 6-6',
    wrap: 'M3 5h18M3 11h14a4 4 0 0 1 0 8h-4m2-3-3 3 3 3M3 18h4',
    copy: 'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1',
    screen: 'M4 4h16a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 17H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 4ZM12 17v3M8 20h8',
    expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
    shrink: 'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
    reset: 'M3.5 4v6h6M4 9.5a8.4 8.4 0 1 1 .3 6',
    back: 'M12 4a8.5 8.5 0 1 1-8.4 7.5M15 1l-4 3 4 3',
    image: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 14 5-5 4 4 5-6 4 5M10 8a1.4 1.4 0 1 1-2.8 0A1.4 1.4 0 1 1 10 8Z',
    sliders: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    close: 'M6 6l12 12M6 18 18 6',
    check: 'm4 12 5 5 11-11',
    ok: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7.5 12l3 3 6-6',
    plus: 'M12 4v16M4 12h16'
  };
  const fill = ['play','pause'].includes(name);
  return '<svg class="i-' + name + '" viewBox="0 0 24 24" aria-hidden="true" fill="' + (fill ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="' + (fill ? '0' : '1.75') + '"><path d="' + paths[name] + '"/></svg>';
}
document.querySelectorAll('[data-i]').forEach(el => el.outerHTML = icon(el.dataset.i));
