// Lista de cortes y planos en segundos, para que saltos.py no confunda un cambio de plano con un defecto. node scripts/cortes-lista.mjs salida.json
import fs from 'node:fs'; import { CORTES } from '../src/montaje.js'; import { FPS } from '../src/linea.js';
const s = (f) => +(f / FPS).toFixed(4);
fs.writeFileSync(process.argv[2], JSON.stringify({ cortes: CORTES.map((c) => [s(c.f0), s(c.f0 + (c.entra?.[1] ?? 0))]), planos: CORTES.map((c) => ({ id: `${c.id ?? c.fn?.name ?? c.tipo}`, t0: s(c.f0), t1: s(c.f1) })) }));
