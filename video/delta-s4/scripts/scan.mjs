// Barrido de errores: busca excepciones, NaN en las transiciones y planos negros. Uso: node scripts/scan.mjs desde hasta paso
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright-core';
const [a, b, step] = process.argv.slice(2).map(Number), root = process.cwd();
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((o) => srv.listen(0, o));
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await br.newPage(); pg.on('pageerror', (e) => console.log('ERR', e.message));
await pg.goto(`http://127.0.0.1:${srv.address().port}/src/index.html?still`); await pg.evaluate(() => window.ready);
const out = await pg.evaluate(async ([a, b, step]) => { const S = await import('./scenes.js'), T = [], bad = [], cx = window.canvas.getContext('2d');
  for (const s of S.SHOT_STARTS) for (const d of [-0.1, 0.1]) if (s + d >= a && s + d < b) T.push(s + d); for (let t = a; t < b; t += step) T.push(t);
  for (const t of T.sort((x, y) => x - y)) { try { await window.preload(t); window.seek(t); const d = cx.getImageData(0, 0, 1920, 1080).data; let m = 0; for (let i = 0; i < d.length; i += 4001 * 4) m = Math.max(m, d[i], d[i + 1]); if (m < 40) bad.push('negro ' + t.toFixed(2)); } catch (e) { bad.push(t.toFixed(2) + ' ' + e.message); } }
  return { n: T.length, bad }; }, [a, b, step]);
console.log(a, b, out.n, 'fotogramas ·', out.bad.length ? out.bad.join(' | ') : 'sin errores'); await br.close(); srv.close();
