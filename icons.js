const paths = {
  github: 'M9 21v-3.5c-4 1.2-4-2-6-2.5m12 6v-3.5c0-1-.3-1.8-1-2.2 3.7-.4 7-1.7 7-6.5 0-1.4-.5-2.6-1.5-3.5.4-1 .3-2.2-.1-3.3-1.4 0-2.9.8-4 1.5a14 14 0 0 0-6.8 0C7.4 2.8 6 2 4.6 2c-.4 1.1-.5 2.3-.1 3.3C3.5 6.2 3 7.4 3 8.8c0 4.8 3.3 6.1 7 6.5-.7.4-1 1.2-1 2.2',
  folder:'M3 6a2 2 0 0 1 2-2h5l2 3h8a2 2 0 0 1 2 2l-2 10H3L2 6zm0 5h18',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  map:'M3 9h6v6H3zM15 3h6v6h-6zM15 15h6v6h-6zM9 12h3V6h3m-3 6v6h3',
  files:'M7 3h9l5 5v10H7zM15 3v6h6M3 7v15h14',
  chart:'M4 20V9m8 11V4m8 16v-7',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  code:'m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  shield:'m12 2 8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6',
  close:'M6 6l12 12M18 6 6 18',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  next:'m9 6 6 6-6 6',search:'M18 10a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0zm-2 6 5 5',
  branch:'M6 3v12m0 0a3 3 0 1 0 0 6 3 3 0 1 0 0-6zm0 0c9 0 12-2 12-6m0 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6z',
  focus:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0',
  layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 11v5m0-9v.5'
};
export function icon(name) {
  return '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
