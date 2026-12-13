import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
const project = process.cwd().replace(/\\/g, '/'); // run from the repo root
const req = createRequire(project + '/package.json');
const { createServer } = await import('file:///' + req.resolve('vite').replace(/\\/g, '/').replace(/\.cjs$/, '.js').replace('index.js','index.js'));
const server = await createServer({ root: project, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const React = req('react');
  const RDS = req('react-dom/server');
  const scene = await server.ssrLoadModule('/src/features/brewing/components/ProceduralBrewScene.tsx');
  const cat = await server.ssrLoadModule('/src/data/recipes/index.ts');
  const h = (React.default ?? React).createElement;
  const render = (RDS.default ?? RDS).renderToStaticMarkup;
  function frame(recipeId, phaseId, progress, patch) {
    const r = cat.RECIPES_BY_ID[recipeId];
    const idx = r.phases.findIndex((p) => p.id === phaseId);
    const phases = r.phases.map((p, i) => (i === idx && patch ? { ...p, svgDirective: { ...p.svgDirective, ...patch } } : p));
    return render(h(scene.ProceduralBrewScene, { directive: phases[idx].svgDirective, progress, phases, phaseIndex: idx, reducedMotion: false }));
  }
  const F = {
    'press-today-05': frame('french-press-standard', 'break_settle', 5 / 60),
    'press-today-30': frame('french-press-standard', 'break_settle', 30 / 60),
    'press-c22-05': frame('french-press-standard', 'break_settle', 5 / 60),
    'press-c22-30': frame('french-press-standard', 'break_settle', 0.4, { agitator: 'none' }),
    'v60-today-05': frame('v60-hoffmann-1cup', 'bloom', 5 / 45),
    'v60-today-12': frame('v60-hoffmann-1cup', 'bloom', 12 / 45),
    'v60-today-30': frame('v60-hoffmann-1cup', 'bloom', 30 / 45),
    'v60-c22-05': frame('v60-hoffmann-1cup', 'bloom', 0.3),
    'v60-c22-12': frame('v60-hoffmann-1cup', 'bloom', 0.7),
    'v60-c22-30': frame('v60-hoffmann-1cup', 'bloom', 0.8, { pourStream: 'steady', agitator: 'none' }),
    'focus-pulse2': frame('v60-hoffmann-1cup', 'pulse2', 0.52),
    'focus-drawdown': frame('v60-hoffmann-1cup', 'drawdown', 0.45),
    'hoff-0': frame('v60-hoffmann-1cup', 'bloom', 0.3),
    'hoff-1': frame('v60-hoffmann-1cup', 'pulse2', 0.52),
    'hoff-2': frame('v60-hoffmann-1cup', 'pulse3', 0.4),
    'hoff-3': frame('v60-hoffmann-1cup', 'pulse4', 0.4),
    'hoff-4': frame('v60-hoffmann-1cup', 'pulse5', 0.3),
    'hoff-5': frame('v60-hoffmann-1cup', 'drawdown', 0.45),
  };
  const out = process.argv[2];
  mkdirSync(out, { recursive: true });
  const js = '// Snapshot of the app\'s ProceduralBrewScene markup (src/features/brewing/components/ProceduralBrewScene.tsx),\n// rendered with renderToStaticMarkup on 2026-12-12. C-22 frames emulate the rest window (see README).\nwindow.C22_FRAMES = ' + JSON.stringify(F) + ';\n';
  writeFileSync(out + '/scene-frames.js', js);
  console.log(Object.entries(F).map(([k, v]) => k + ':' + v.length + ':' + (v.match(/data-camera="(\w+)"/)?.[1]) + ':' + (v.match(/data-agitator-active="(\w+)"/)?.[1])).join('\n'));
} finally { await server.close(); }
