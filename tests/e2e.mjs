// Pruebas de extremo a extremo en el navegador. Se cargan desde la consola de la página abierta con ?prueba:
//   const T = await import('/tests/e2e.mjs');  await T.partidaCompleta();
// Juegan con controles de jugador: toques o clics en la posición real de cada objeto en pantalla, arrastres, teclas
// y botones de la interfaz. ER.probe solo se usa para LEER dónde está un objeto y comprobar el estado; nunca para resolver.
const $ = s => document.querySelector(s);
export const log = [];
const note = (...a) => { const t = a.join(' '); log.push(t); return t; };
export const wait = ms => new Promise(r => setTimeout(r, ms));
export async function until(fn, ms = 8000, what = 'condición') { const t0 = performance.now(); while (performance.now() - t0 < ms) { const v = fn(); if (v) return v; await wait(60); } throw new Error('Tiempo agotado esperando: ' + what); }
const P = () => window.ER.probe;
export const st = () => P().state();
export const idle = () => until(() => !P().busy(), 40000, 'fin de la animación');
const touch = () => document.documentElement.classList.contains('touch');
const ptype = () => touch() ? 'touch' : 'mouse';
let pid = 10;
function fire(target, type, x, y, id, ptype2) { target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: id, pointerType: ptype2 || ptype(), button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true })); }
// toque o clic en un punto del lienzo 3D; falla si algo de la interfaz tapa ese punto
export async function tapAt(x, y) {
  let top = document.elementFromPoint(x, y);
  if (top && top.closest('#vicbubble')) {   // como haría un jugador: cerrar el mensaje de Vicenta que tapa la sala
    const b = $('#vicbtns button.pri') || $('#vicbtns button'); note('mensaje de Vicenta cerrado con «' + (b ? b.textContent : 'nada') + '»');
    if (b) { b.click(); await wait(300); } top = document.elementFromPoint(x, y);
  }
  if (top !== $('#gl')) throw new Error(`Punto ${Math.round(x)},${Math.round(y)} tapado por ${top && (top.id || top.className || top.tagName)}`);
  const id = ++pid; fire(top, 'pointerdown', x, y, id); await wait(40); fire(top, 'pointerup', x, y, id); await wait(80);
}
export async function dragOn(x0, y0, x1, y1, steps = 8, el) {
  const t = el || $('#gl'), id = ++pid; fire(t, 'pointerdown', x0, y0, id);
  for (let i = 1; i <= steps; i++) { await wait(16); fire(t, 'pointermove', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, id); }
  await wait(30); fire(t, 'pointerup', x1, y1, id); await wait(60);
}
const frames = n => new Promise(r => { const f = () => --n > 0 ? requestAnimationFrame(f) : r(); requestAnimationFrame(f); });
const vis = p => p && p.front && p.x > innerWidth * .06 && p.x < innerWidth * .94 && p.y > innerHeight * .16 && p.y < innerHeight * .8 && document.elementFromPoint(p.x, p.y) === $('#gl');
// gira la vista arrastrando sobre la sala hasta que el objeto quede a la vista
export async function inView(id) {
  for (let i = 0; i < 40; i++) {
    const p = P().screen(id); if (vis(p)) return p;
    const y = innerHeight * .42, x = innerWidth * .5;
    const pos = P().pos();
    if (Math.abs(pos.pitch) > .5) await dragOn(x, y, x, y - pos.pitch / .0045 * .6);   // primero, mirar al frente
    else if (p && p.front && p.x > innerWidth * .06 && p.x < innerWidth * .94 && p.y < innerHeight * .16) await dragOn(x, y, x, y + 60);
    else if (p && p.front && p.x > innerWidth * .06 && p.x < innerWidth * .94 && p.y > innerHeight * .8) await dragOn(x, y, x, y - 60);
    else {   // girar hacia el objeto si se sabe a qué lado está; si no, siempre al mismo lado
      const W = innerWidth, d = Math.min(220, W * .3), f = p && p.front;
      if (f && p.x > W * .9 && p.x < W * 4) await dragOn(x, y, x - (p.x > W * 2 ? 90 : 35), y);   // a la derecha: pasos cortos para no pasarse
      else if (f && p.x < W * .1 && p.x > -W * 3) await dragOn(x, y, x + (p.x < -W ? 90 : 35), y);
      else await dragOn(x, y, x + d, y);
    }
    await frames(2);
  }
  throw new Error('No consigo ver ' + id);
}
export async function clickObj(id) { await idle(); const p = P().zone() === 'home' ? await inView(id) : P().screen(id); if (!p || !p.front) throw new Error('Objeto no visible: ' + id); await tapAt(p.x, p.y); await wait(120); }
export async function btn(text, scope = document) {
  const b = await until(() => [...scope.querySelectorAll('button')].find(e => e.offsetParent !== null && !e.disabled && e.textContent.trim().toLowerCase().includes(text.toLowerCase())), 15000, 'botón «' + text + '»');
  b.click(); await wait(120); return b;
}
export async function back() { await idle(); $('#back').click(); await wait(200); await idle(); }
export async function closeOv() { await wait(80); $('#ovclose').click(); await wait(150); }
export async function key(code, ms = 60) { dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true })); await wait(ms); dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true })); await wait(30); }
async function joystick(dy, ms) {
  const j = $('#joy'), r = j.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, id = ++pid;
  fire(j, 'pointerdown', cx, cy, id, 'touch'); fire(j, 'pointermove', cx, cy + dy, id, 'touch'); await wait(ms); fire(j, 'pointerup', cx, cy + dy, id, 'touch');
}
// camina hacia delante (+1) o hacia atrás (-1) hasta recorrer la distancia indicada, con teclado o joystick
export async function caminar(dir, dist) {
  const p0 = P().pos(), moved = () => Math.hypot(P().pos().x - p0.x, P().pos().z - p0.z), t0 = performance.now();
  if (touch()) {
    const j = $('#joy'), r = j.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, id = ++pid;
    fire(j, 'pointerdown', cx, cy, id, 'touch'); fire(j, 'pointermove', cx, cy - dir * 50, id, 'touch');
    while (moved() < dist && performance.now() - t0 < 30000) await wait(80);
    fire(j, 'pointerup', cx, cy - dir * 50, id, 'touch');
  } else {
    const code = dir > 0 ? 'ArrowUp' : 'ArrowDown'; dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
    while (moved() < dist && performance.now() - t0 < 30000) await wait(80);
    dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  }
  return moved();
}
const check = (cond, msg) => { if (!cond) throw new Error('FALLO: ' + msg); note('ok ·', msg); };

/* ---------- entrada, tutorial y bienvenida ---------- */
export async function entrar(name = 'PRUEBA-E2E', tutorial = true) {
  await until(() => !$('#start').disabled, 15000, 'carga');
  if (!$('#resume').classList.contains('hidden')) await btn('nueva');
  if ($('#resume') && !$('#resume').classList.contains('hidden')) { note('confirmación: ' + $('#resumetext').textContent); await btn('sí, empezar'); }
  $('#playername').value = name; const ak = $('#accesskey'); if (ak && !$('#access').classList.contains('hidden')) ak.value = window.ER_ACCESS_KEY;
  const startTop = $('#start').getBoundingClientRect(); note('botón de entrada: y =', Math.round(startTop.top), '–', Math.round(startTop.bottom), 'de', innerHeight);
  $('#start').click(); await until(() => !$('#tuto').classList.contains('hidden'), 4000, 'oferta de tutorial');
  check(st().endAt === null, 'el reloj no corre durante la oferta de tutorial');
  if (!tutorial) { await btn('saltar'); }
  else {
    await btn('sí, enséñame');
    const cx = innerWidth * .5, cy = innerHeight * .42; await dragOn(cx, cy, cx + 240, cy, 12); await dragOn(cx, cy, cx - 120, cy, 8);
    await caminar(-1, .9);
    await clickObj('window'); await clickObj('item:pen');
    check(/completado/i.test($('#tuto').textContent), 'tutorial completado con mirar, caminar, examinar y recoger');
    check(st().endAt === null, 'el reloj sigue parado al acabar el tutorial');
    await btn('ir con vicenta');
  }
  await until(() => /cuenta atrás/i.test($('#victext').textContent), 40000, 'bienvenida de Vicenta');
  check(st().endAt === null, 'el reloj sigue parado durante la bienvenida');
  await btn('empezar'); await idle();
  check(st().endAt > Date.now(), 'el reloj empieza al cerrar la bienvenida');
}

/* ---------- los ocho retos ---------- */
export async function reloj() {
  await clickObj('note'); check(!!st().docs.mabel, 'nota de Mabel leída'); await closeOv();
  await clickObj('clock'); await idle();
  // horas: arrastrar la aguja corta; minutos: arrastrar la larga en pasos
  let s = st(), h = Math.floor(s.clock / 60), m = s.clock % 60;
  let a = P().clockScreen(h, m), b = P().clockScreen(10, m); await dragOn(a.x, a.y, b.x, b.y, 10);
  check(Math.floor(st().clock / 60) === 10, 'arrastrar la aguja de las horas cambia la hora (' + $('#clockread').textContent + ')');
  m = st().clock % 60; const p0 = P().clockScreen(null, m), id = ++pid; fire($('#gl'), 'pointerdown', p0.x, p0.y, id);
  for (let mm = m + 5; mm <= 55; mm += 5) { const q = P().clockScreen(null, mm); fire($('#gl'), 'pointermove', q.x, q.y, id); await wait(30); }
  fire($('#gl'), 'pointerup', p0.x, p0.y, id);
  check($('#clockread').textContent === '10:55', 'arrastrar la aguja de los minutos lleva el reloj a 10:55');
  await until(() => st().solved.clock, 3000, 'reloj resuelto'); await idle();
  await clickObj('item:key'); check(st().inv.includes('key'), 'llave recogida'); await back();
}
export async function taquillaMabel() {
  await clickObj('lockers'); await idle();
  await clickObj('locker:0'); check(st().fails.lockerMabel === 1 && !st().solved.lockerMabel, 'la llave no abre una taquilla equivocada');
  await clickObj('locker:1'); await until(() => st().solved.lockerMabel, 3000, 'taquilla de Mabel'); await idle();
  await clickObj('item:brick'); await clickObj('item:pi_met'); check(st().inv.includes('brick') && st().inv.includes('pi_met'), 'pieza azul y pósit rosa recogidos'); await back();
}
export async function portatil() {
  await clickObj('laptop'); await until(() => $('#ltkb'));
  const V = P().V(), press = ch => [...document.querySelectorAll('#ltkb button')].find(b => b.textContent === ch).click();
  for (const ch of 'ZZZZ') press(ch); await wait(700); check(st().fails.laptop === 1, 'contraseña errónea registrada como fallo');
  for (const ch of V.word) { press(ch); await wait(40); }
  await until(() => st().solved.laptop, 3000, 'portátil'); await until(() => document.querySelector('.lt-tabs'));
  check($('.sheet').textContent.includes(V.P + ' €'), 'la hoja muestra el precio de esta variante (' + V.P + ' €)');
  await btn('calculadora', $('.lt-tabs')); for (const k of ['1', '8', '2', '0', '÷', '(', '1', '9', '−', '5', ')', '=']) [...document.querySelectorAll('.calc-keys button')].find(b => b.textContent === (k === '.' ? ',' : k)).click();
  check($('.calc-disp b').textContent === '130', 'calculadora: 1820 ÷ (19 − 5) = ' + $('.calc-disp b').textContent);
  await closeOv();
}
export async function taquillaMireia() {
  const V = P().V(); await clickObj('lockers'); await idle(); await clickObj('locker:3'); await idle();
  for (let i = 0; i < 3; i++) { const target = +V.dial[i]; let n = 0; while (st().dials[i] !== target && n++ < 12) { if (i === 1) await btn('▲', $('#zpanel').querySelectorAll('.zp-dial')[1]); else await clickObj('dial:' + i); } }
  await until(() => st().solved.lockerMireia, 3000, 'taquilla de Mireia (' + V.dial + ')'); await idle();
  await clickObj('item:uv'); check(st().inv.includes('uv'), 'linterna recogida'); await back(); await back();
}
export async function torre() {
  await clickObj('lego'); await idle(); check(st().flags.blueOnTable, 'la pieza azul queda sobre la mesa');
  const COL = { red: 'roja', yellow: 'amarilla', green: 'verde', blue: 'azul', orange: 'naranja' };
  for (const n of ['red', 'yellow', 'green', 'blue', 'orange']) {   // la pieza en la sala si se ve; si no, su botón del panel
    if (vis(P().screen('brick:' + n))) await clickObj('brick:' + n); else { note('pieza ' + COL[n] + ' fuera de la vista: se usa el panel'); await btn(COL[n], $('#zpanel')); }
    await idle();
  }
  await wait(1000); check(!st().solved.lego && st().stack.length === 5 && st().fails.lego === 1, 'una torre equivocada no se desmonta (fallo 1)');
  const li = [...$('#zpanel').querySelectorAll('.zp-stack li')].find(l => /naranja/.test(l.textContent)); li.querySelector('[data-a="dn"]').click(); await wait(200);
  await until(() => st().solved.lego, 3000, 'torre corregida con el panel'); note('ok · torre corregida bajando solo la pieza naranja'); await idle(); await wait(900);
  await clickObj('item:pi_cost'); await clickObj('item:noteMaria'); check(ER.probe.ov() === 'doc', 'nota de María se lee al recogerla'); await closeOv(); await back();
}
export async function planta() { await clickObj('plant'); check(st().inv.includes('pi_seg'), 'pósit amarillo de la planta'); }
export async function papelera() { await clickObj('bin'); check(st().inv.includes('paper'), 'papel de la papelera'); await closeOv(); }
export async function cajon() {
  await clickObj('sideboard'); await idle();
  const target = [0, 1, 2, 4];
  for (let i = 0; i < 4; i++) { let n = 0; while (st().colors[i] !== target[i] && n++ < 7) { if (i % 2) await clickObj('cbtn:' + i); else $('#zpanel').querySelector(`[data-a="cb"][data-i="${i}"]`).click(); await wait(120); } }
  check(/blanco.*rojo.*negro.*verde/i.test($('#zpanel').textContent) || st().solved.hats, 'el panel nombra los colores de los botones');
  await until(() => st().solved.hats, 3000, 'cajón de María'); await idle();
  await clickObj('item:card'); await clickObj('item:pi_ing'); check(st().inv.includes('card') && st().inv.includes('pi_ing'), 'tarjeta y pósit naranja'); await back();
}
async function dragPostit(id, block) {
  const src = $(`.cv-pis .cv-pi[data-id="${id}"]`) || $(`.cv-blk .cv-pi[data-id="${id}"]`), dst = $(`.cv-blk[data-k="${block}"]`);
  dst.scrollIntoView({ block: 'center', inline: 'center' }); src.scrollIntoView({ block: 'nearest', inline: 'nearest' }); await wait(120);
  const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect(), x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height * .8;
  const id2 = ++pid; fire(src, 'pointerdown', x0, y0, id2);
  for (let i = 1; i <= 8; i++) { fire(window, 'pointermove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8, id2); await wait(20); }
  fire(window, 'pointerup', x1, y1, id2); await wait(200);
}
export async function lienzo(desde = 0) {
  if (desde === 0) { await clickObj('board'); await idle(); await btn('pantalla completa', $('#zpanel')); await until(() => $('.cv')); }
  if (desde === 0) {
  // un error a propósito: costes y métricas cambiados; después se recoloca sin despegar los demás
  await dragPostit('pi_seg', 'segmentos'); await dragPostit('pi_ing', 'ingresos');
  await dragPostit('pi_cost', 'metricas');
  // seleccionar y tocar
  $('.cv-pis .cv-pi[data-id="pi_met"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 77, clientX: 1, clientY: 1 })); dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 77, clientX: 1, clientY: 1 })); await wait(100);
  $('.cv-blk[data-k="costes"]').click(); await until(() => /de 4/.test($('.cv .ovmsg').textContent), 3000, 'orientación del lienzo');
  }
  check(!st().solved.canvas && st().fails.canvas === 1 && /2 de 4/.test($('.cv .ovmsg').textContent), 'lienzo con dos pósits mal: orientación sin decir la casilla («' + $('.cv .ovmsg').textContent.slice(0, 60) + '…»)');
  await dragPostit('pi_cost', 'costes');   // el que estaba en costes vuelve al inventario
  check(st().inv.includes('pi_met'), 'al recolocar, el pósit desplazado vuelve a la bandeja');
  await dragPostit('pi_met', 'metricas');
  await until(() => st().solved.canvas, 3000, 'lienzo completo');
  await btn('encender la linterna'); check(st().flags.codeSeen && !!$('.cv-pi em'), 'con la linterna se ven las cifras en el lienzo ampliado');
  await btn('apagar la linterna'); await btn('volver a la sala'); await back();
}
export async function puerta(probarErrores = true) {
  const V = P().V(); await clickObj('door'); await idle(); await clickObj('keypad'); await until(() => $('#kpc'));
  $('#kpc').click(); await wait(150); check(st().cardIn, 'tarjeta validada');
  const kp = ch => [...document.querySelectorAll('#kpg button')].find(b => b.textContent === ch).click();
  if (probarErrores) { for (const c of '0000') kp(c); kp('✓'); await wait(300); check(st().fails.code === 1 && !st().over, 'código erróneo rechazado'); await wait(900); }
  for (const c of V.code) kp(c); kp('✓');
  await until(() => $('.decide'), 3000, 'decisión final'); check(st().flags.codeOk && !st().over, 'código correcto: falta la decisión');
  const opts = [...document.querySelectorAll('.decide .opts button')];
  if (probarErrores) { const wrong = [0, 1, 2].find(i => i !== V.investBest); opts[wrong].click(); await wait(300); check(!st().over && /necesitarías/.test($('.decide .ovmsg').textContent), 'decisión equivocada: explica el error y deja reintentar'); }
  opts[V.investBest].click();
  await until(() => !$('#end').classList.contains('hidden'), 9000, 'pantalla final');
  const s = st(); check(s.over && s.result.won && Object.keys(s.solved).length === 8, 'victoria con los ocho retos (' + Object.keys(s.solved).join(', ') + ')');
  return s.result;
}
export async function partidaCompleta(name, tutorial = true) {
  log.length = 0; const t0 = performance.now();
  await entrar(name, tutorial);
  await reloj(); await taquillaMabel(); await portatil(); await taquillaMireia(); await torre(); await planta(); await papelera(); await cajon(); await lienzo();
  const r = await puerta();
  note('resultado:', JSON.stringify(r), '· duración de la prueba', Math.round((performance.now() - t0) / 1000), 's');
  return log.slice();
}

// Lanza una prueba larga sin bloquear: el estado se consulta con estado()
export function lanzar(fn) {
  const r = window.__run = { fin: false, error: null, t0: performance.now() };
  Promise.resolve().then(fn).then(v => { r.valor = v; }, e => { r.error = e.message; log.push('ERROR: ' + e.message); }).finally(() => { r.fin = true; r.seg = Math.round((performance.now() - r.t0) / 1000); });
  return 'lanzada';
}
export const estado = () => ({ fin: window.__run && window.__run.fin, error: window.__run && window.__run.error, seg: window.__run && (window.__run.seg || Math.round((performance.now() - window.__run.t0) / 1000)), log: log.slice(-12) });

/* ---------- imposible escapar sin los ocho retos ---------- */
// Prepara (antes de recargar) una partida guardada casi completa a la que le falta un requisito.
// La base es el estado de una partida ganada, guardado en localStorage['e2e_base'].
export function prepararFalta(falta, codigoForzado = false) {
  const s = JSON.parse(localStorage.getItem('e2e_base')); s.endAt = Date.now() + 25 * 60 * 1000;
  if (falta) delete s.solved[falta];
  if (falta === 'hats') { s.cardIn = false; s.inv = s.inv.filter(i => i !== 'card'); }
  if (codigoForzado) s.flags.codeOk = 1;   // guardado manipulado: el código ya figuraba como aceptado
  const k = 'er_partida_prueba', v = JSON.stringify(s);
  const put = () => { localStorage.setItem(k, v); localStorage.removeItem('er_leaderboard_prueba'); };   // después del guardado automático de la página
  addEventListener('pagehide', put); document.addEventListener('visibilitychange', put);
  localStorage.setItem(k, v); return Object.keys(s.solved).join(',');
}
export async function intentarSalir(falta) {
  log.length = 0;
  await until(() => !$('#start').disabled && !$('#resume').classList.contains('hidden'), 15000, 'portada con partida guardada');
  await btn('continuar'); await until(() => $('#intro').classList.contains('hidden'), 8000, 'sala'); await idle();
  const V = P().V(); await clickObj('door'); await idle(); await clickObj('keypad'); await wait(400);
  check(!$('.decide'), 'el teclado no salta a la decisión final aunque el guardado diga lo contrario');
  await until(() => $('#kpc'), 3000, 'teclado');
  const kp = ch => [...document.querySelectorAll('#kpg button')].find(b => b.textContent === ch).click();
  $('#kpc').click(); await wait(200);
  for (const c of V.code) kp(c); kp('✓'); await wait(500);
  const d = $('#kpd').textContent, s = st();
  if (falta === 'hats') check(!s.cardIn && /TARJETA NO DETECTADA/.test(d), 'sin tarjeta el teclado no acepta el código («' + d + '»)');
  else if (falta) check(s.cardIn && /PROYECTO INCOMPLETO/.test(d), 'código correcto pero falta ' + falta + ': «' + d + '»');
  check(!$('.decide') && !s.over && !s.flags.investOk, 'sin decisión final ni victoria');
  return log.slice();
}

/* ---------- ayudas y recuperación de una partida a medias ---------- */
const vicOpen = async () => { await idle(); $('#vicbtn').click(); await until(() => !$('#vicbubble').classList.contains('hidden'), 4000, 'bocadillo de Vicenta'); await wait(150); };
const coste = () => +$('#hintcount').textContent;
export async function ayudasTorre() {
  await vicOpen(); await btn('orientación'); check(coste() === 0 && st().helpSeen.lego === 1, 'la orientación es gratis (ayudas 0)');
  await btn('pista · suma 1'); check(coste() === 1 && st().hints === 1, 'la pista suma 1 ayuda');
  await btn('gracias');
  await vicOpen(); await btn('repasar'); check(coste() === 1, 'repasar la pista ya vista no suma (ayudas 1)');
  await btn('gracias');
  await vicOpen(); await btn('repasar'); await btn('gracias');
  check(coste() === 1 && st().hints === 1, 'pedir dos veces la misma pista no la cobra dos veces');
  await vicOpen(); await btn('solución · suma 2'); check(coste() === 3 && st().sols === 1, 'la solución suma 2 ayudas (ayudas 3)');
  await btn('gracias');
  await vicOpen(); await btn('repasar'); await btn('gracias'); check(coste() === 3, 'repasar la solución es gratis');
}
const foto = s => ({ id: s.id, name: s.name, seed: s.seed, endAt: s.endAt, inv: s.inv, solved: s.solved, stack: s.stack, dials: s.dials, placed: s.placed, hints: s.hints, sols: s.sols, helpSeen: s.helpSeen, fails: s.fails, docs: s.docs, got: s.got, flags: s.flags, learned: s.learned });
export async function recuperacionA(name = 'PRUEBA-RECUPERA') {
  log.length = 0;
  await entrar(name, false); await reloj(); await taquillaMabel(); await portatil(); await taquillaMireia();
  await clickObj('lego'); await idle();
  for (const n of ['red', 'yellow', 'green']) { await clickObj('brick:' + n); await idle(); }
  check(st().stack.length === 3 && !st().solved.lego, 'torre a medias (3 piezas)');
  await ayudasTorre();
  localStorage.setItem('e2e_snap', JSON.stringify(foto(st())));
  note('foto guardada antes de recargar: ' + Object.keys(st().solved).join(', ') + ' · torre ' + st().stack.join('-'));
  return log.slice();
}
export async function recuperacionB() {
  log.length = 0; const antes = JSON.parse(localStorage.getItem('e2e_snap'));
  await until(() => !$('#start').disabled && !$('#resume').classList.contains('hidden'), 15000, 'portada con partida guardada');
  note('portada: ' + $('#resumetext').textContent);
  check(/4 de 8 retos/.test($('#resumetext').textContent) && /sigue corriendo/.test($('#resumetext').textContent), 'la portada ofrece continuar y avisa de que el reloj sigue');
  await btn('continuar'); await until(() => $('#intro').classList.contains('hidden'), 8000, 'sala'); await idle();
  const ahora = foto(st()), dif = Object.keys(antes).filter(k => JSON.stringify(antes[k]) !== JSON.stringify(ahora[k]));
  check(!dif.length, 'tras recargar se recupera todo igual (inventario, retos, torre, ruedas, ayudas, fallos, documentos, fecha límite)' + (dif.length ? ' · difiere: ' + dif.join(', ') : ''));
  check($('#hintcount').textContent === '3' && $('#progress').textContent === '4/8', 'el marcador muestra 4/8 y 3 ayudas');
  // terminar la partida desde ahí
  await clickObj('lego'); await idle();
  for (const n of ['blue', 'orange']) { await clickObj('brick:' + n); await idle(); }
  await wait(1000); const li = [...$('#zpanel').querySelectorAll('.zp-stack li')].find(l => /naranja/.test(l.textContent)); li.querySelector('[data-a="dn"]').click();
  await until(() => st().solved.lego, 3000, 'torre'); await idle(); await wait(900);
  await clickObj('item:pi_cost'); await clickObj('item:noteMaria'); await closeOv(); await back();
  await planta(); await papelera(); await cajon(); await lienzo();
  const r = await puerta(false);
  check(r.stars === 2 && r.cost === 3, 'con 3 ayudas la valoración baja a dos estrellas (' + r.stars + ')');
  const lb = JSON.parse(localStorage.getItem('er_leaderboard_prueba') || '[]').filter(x => x.id === antes.id);
  check(lb.length === 1, 'una sola entrada en la clasificación simulada');
  return log.slice();
}

/* ---------- avisos de Vicenta (abrir con ?prueba&segundos=330) ---------- */
const vicDice = re => until(() => !$('#vicbubble').classList.contains('hidden') && re.test($('#victext').textContent), 150000, 'Vicenta: ' + re);
export async function avisos(name = 'PRUEBA-AVISOS') {
  log.length = 0;
  await entrar(name, false);
  await vicDice(/cinco minutos/i); note('ok · aviso de cinco minutos (quedan ' + $('#timer').textContent + ')'); await btn('sigo yo');
  await clickObj('laptop'); await until(() => $('#ltkb'));
  const press = ch => [...document.querySelectorAll('#ltkb button')].find(b => b.textContent === ch).click();
  for (let i = 0; i < 3; i++) { for (const ch of 'ZZZZ') press(ch); await wait(900); }
  check(st().fails.laptop === 3, 'tres contraseñas erróneas');
  await vicDice(/pregunta, sin coste/i); note('ok · tras tres fallos, Vicenta hace una pregunta: «' + $('#victext').textContent.slice(0, 80) + '…»');
  await btn('lo pienso'); await closeOv(); await idle();
  const t0 = Date.now(); await vicDice(/sin avanzar/i);
  note('ok · orientación ofrecida tras ' + Math.round((Date.now() - st().lastProg) / 1000) + ' s sin avanzar');
  await btn('sí, oriéntame'); await wait(300); check($('#hintcount').textContent === '0' && /Orientación/.test($('#victext').textContent), 'la orientación ofrecida es gratis');
  await btn('gracias'); await wait(6000); check($('#vicbubble').classList.contains('hidden'), 'no vuelve a interrumpir enseguida');
  return log.slice();
}
