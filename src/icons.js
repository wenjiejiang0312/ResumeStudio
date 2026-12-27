// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
'use strict';
// One stroke grid for workspace controls.
const glyphs={
 cloud:'M7 18H6a4.5 4.5 0 1 1 .8-8.9A6 6 0 0 1 18.5 9a4.5 4.5 0 0 1 .1 9H17 M9 15l2.2 2.2L16 12.5',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2Z',
 undo:'M9 4 3 10l6 6M3 10h11a6 6 0 0 1 6 6v3',redo:'m15 4 6 6-6 6M21 10H10a6 6 0 0 0-6 6v3',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
 down:'m6 9 6 6 6-6',up:'m6 15 6-6 6 6',right:'m9 6 6 6-6 6',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 upload:'M12 15V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 grid:'M3 4q0-1 1-1h6v7H3ZM14 3h6q1 0 1 1v6h-7ZM3 14h7v7H4q-1 0-1-1ZM14 14h7v6q0 1-1 1h-6Z',
 layers:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
 tune:'M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11M14 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 folder:'M2 19V6q0-2 2-2h6l2 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2ZM2 10h20',
 paper:'M5 4q0-2 2-2h7l5 5v13q0 2-2 2H7q-2 0-2-2ZM14 2v6h5M9 12h6m-6 4h4',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9.3 9a2.8 2.8 0 1 1 4.2 2.5Q12 12.5 12 14M12 17h.01',
 fit:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4',
 width:'M2 4v16m20 0V4M5 12h14M8 9l-3 3 3 3m8-6 3 3-3 3',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',close:'M6 6l12 12M6 18 18 6',check:'m5 12 5 5L20 7',
 magic:'m4 17 11-11 3 3L7 20a2 2 0 0 1-3-3ZM11 10l3 3M6 3v4M4 5h4M19 14v5m-2.5-2.5h5M19 2v3m-1.5-1.5h3',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 bin:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7',
 markdown:'M2 5h20v14H2ZM5 15V9l3 3 3-3v6m3-3 2 3 2-3m-2 3V9',
 backup:'M4 4h13l3 3v13H4ZM8 4v6h8V4M8 20v-6h8v6',
 reset:'M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7',
 screen:'M2 4h20v13H2ZM8 21h8m-4-4v4',
 warning:'M11 4q1-2 2 0l9 15q1 2-1 2H3q-2 0-1-2ZM12 10v4m0 3v.1',
 pen:'m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM13 7l4 4',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 5v1',
 grip:'M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1'
};
function icon(name) {
 return '<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(name==='grip'?3:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
