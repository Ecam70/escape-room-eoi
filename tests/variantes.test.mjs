// Comprueba que todas las variantes de partida tienen una respuesta única y coherente.
// Uso: node tests/variantes.test.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { makeVariant, checkVariant } = require('../js/variants.js');
let fails = 0; const words = {}, codes = new Set();
for (let s = 0; s < 5000; s++) {
  const v = makeVariant(s), e = checkVariant(v);
  if (e.length) { fails++; if (fails < 10) console.log('semilla', s, e); }
  words[v.word] = (words[v.word] || 0) + 1; codes.add(v.code);
}
const c = makeVariant(0);
const classic = c.word === 'CIMA' && c.code === '3816' && c.dial === '130' && c.P === 19 && c.F === 1820;
console.log('variantes revisadas: 5000 · con errores:', fails, '· contraseñas:', JSON.stringify(words), '· códigos distintos:', codes.size, '· semilla 0 clásica:', classic);
console.log('ejemplo semilla 0:', JSON.stringify({ word: c.word, dates: c.dates.map(d => d.d + ' ' + d.m), P: c.P, V: c.V, F: c.F, N: c.N, code: c.code, invest: c.invest.map(o => o.n), best: c.investBest }));
const v7 = makeVariant(7); console.log('ejemplo semilla 7:', JSON.stringify({ word: v7.word, dates: v7.dates.map(d => d.d + ' ' + d.m), P: v7.P, V: v7.V, F: v7.F, N: v7.N, code: v7.code, invest: v7.invest.map(o => o.n), best: v7.investBest }));
process.exit(fails || !classic ? 1 : 0);
