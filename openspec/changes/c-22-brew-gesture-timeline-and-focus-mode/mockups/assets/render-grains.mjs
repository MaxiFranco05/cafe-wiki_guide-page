// Renders the app's current ProceduralBrewScene (v1.1.0 code) for the grain comparison mockup.
// Run from the repo root: node <mockups>/assets/render-grains.mjs <mockups>/assets
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const project = process.cwd().replace(/\\/g, '/');
const req = createRequire(project + '/package.json');
const { createServer } = await import('file:///' + req.resolve('vite').replace(/\\/g, '/').replace(/\.cjs$/, '.js'));
const server = await createServer({ root: project, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const React = req('react');
  const RDS = req('react-dom/server');
  const scene = await server.ssrLoadModule('/src/features/brewing/components/ProceduralBrewScene.tsx');
  const cat = await server.ssrLoadModule('/src/data/recipes/index.ts');
  const h = (React.default ?? React).createElement;
  const render = (RDS.default ?? RDS).renderToStaticMarkup;
  const frame = (recipeId, phaseId, progress, patch) => {
    const r = cat.RECIPES_BY_ID[recipeId];
    const idx = r.phases.findIndex((p) => p.id === phaseId);
    if (idx < 0) throw new Error(recipeId + ' ' + phaseId);
    const phases = r.phases.map((p, i) => (i === idx && patch ? { ...p, svgDirective: { ...p.svgDirective, ...patch } } : p));
    return render(h(scene.ProceduralBrewScene, { directive: phases[idx].svgDirective, progress, phases, phaseIndex: idx, reducedMotion: false }));
  };
  const ids = (id) => cat.RECIPES_BY_ID[id].phases.map((p) => p.id + ':' + p.svgDirective.vesselType + ':' + p.svgDirective.agitator).join(' ');
  console.log(ids('french-press-standard'));
  console.log(ids('v60-hoffmann-1cup'));
  const aero = Object.keys(cat.RECIPES_BY_ID).filter((k) => k.startsWith('aeropress'));
  aero.forEach((k) => console.log(k, ids(k)));
  const F = {};
  const add = (key, recipe, phase, run, patch) => {
    F[key + '-idle'] = frame(recipe, phase, 0.5, patch);
    F[key + '-run'] = frame(recipe, phase, run, patch);
  };
  add('press-pour', 'french-press-standard', 'pour', 0.6);
  add('press-steep', 'french-press-standard', 'steep', 0.6);
  add('press-break', 'french-press-standard', 'break_settle', 0.3);
  add('press-break-rest', 'french-press-standard', 'break_settle', 0.6, { agitator: 'none' });
  add('press-plunge', 'french-press-standard', 'plunge', 0.5);
  F['press-done'] = frame('french-press-standard', 'plunge', 1);
  add('v60-bloom', 'v60-hoffmann-1cup', 'bloom', 0.3);
  add('v60-bloom-rest', 'v60-hoffmann-1cup', 'bloom', 0.8, { pourStream: 'steady', agitator: 'none' });
  add('v60-drawdown', 'v60-hoffmann-1cup', 'drawdown', 0.5);
  add('aero-steep', 'aeropress-standard', 'steep', 0.3);
  writeFileSync(process.argv[2] + '/grain-frames.js', '// Snapshot of ProceduralBrewScene (v1.1.0 code) rendered with renderToStaticMarkup on 2026-12-12.\nwindow.GRAIN_FRAMES = ' + JSON.stringify(F) + ';\n');
  for (const [k, v] of Object.entries(F)) {
    const spins = [...v.matchAll(/--spin:(\d+)ms/g)].map((m) => +m[1]);
    const slow = spins.filter((s) => s >= 60000).length;
    console.log(k.padEnd(22), 'grains', (v.match(/data-grain-count="(\d+)"/g) || []).join(','), 'spins', spins.length, 'rest60s', slow, 'agit', v.match(/data-agitator-active="(\w+)"/)?.[1], 'cam', v.match(/data-camera="(\w+)"/)?.[1]);
  }
} finally { await server.close(); }
