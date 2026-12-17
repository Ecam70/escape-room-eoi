/* Lógica del juego: cámara, interacción, retos, inventario, ayudas de Vicenta, guardado y final */
(function () {
  const ER = window.ER, $ = id => document.getElementById(id), PI = Math.PI;
  let renderer, scene, camera, composer, outline, R, uvSpot, envBase = .4;
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(0, 0), HOME0 = new THREE.Vector3(0, 1.62, 1.35), HOME = HOME0.clone();
  // ?prueba: partida de prueba (clasificación simulada en este navegador, nunca la común). Solo en prueba: ?semilla=N y ?segundos=N
  const Q = new URLSearchParams(location.search), TEST = Q.has('prueba');
  const LIMIT = TEST && +Q.get('segundos') > 0 ? Math.min(2100, +Q.get('segundos')) : 35 * 60, keys = {};
  const SAVEKEY = TEST ? 'er_partida_prueba' : 'er_partida_v1', LBKEY = TEST ? 'er_leaderboard_prueba' : 'er_leaderboard_v1';
  const CH7 = ['clock', 'lockerMabel', 'laptop', 'lockerMireia', 'lego', 'hats', 'canvas'];
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const newSeed = () => TEST && Q.get('semilla') !== null ? Math.max(0, +Q.get('semilla') | 0) : 1 + Math.floor(Math.random() * 1e9);
  const fresh = () => ({
    v: 1, id: uuid(), seed: 0, name: '', started: false, over: false, result: null, endAt: null, tut: 0, debug: false,
    hints: 0, sols: 0, helpSeen: {}, helpLog: [], inv: [], got: {}, solved: {}, stack: [], colors: [5, 3, 0, 2], dials: [0, 0, 0], placed: {},
    flags: {}, cardIn: false, coffee: 0, clock: 190, docs: {}, met: {}, notes: '', fails: {}, learned: [], lastProg: 0,
    zone: 'home', sel: null, uv: false, uvK: 0
  });
  const NOSAVE = new Set(['zone', 'sel', 'uv', 'uvK', 'started']);
  const S = fresh();   // no se expone: solo ER.dbg (que marca la partida como de prueba) da acceso al estado
  let yaw = 0, pitch = -.05, camBusy = false, zoneCamCur = null, ov = null, hoverIt = null, mouseMoved = true;
  const par = new THREE.Vector2();
  // pantalla táctil (móvil o tableta): joystick, pellizco y textos adaptados
  const TOUCH = document.documentElement.classList.contains('touch'), joy = { x: 0, y: 0 };
  let lastPT = 'mouse';
  const tapWord = TOUCH ? 'Toca' : 'Haz clic en';

  /* ---------- utilidades ---------- */
  const tweens = [], eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eout = t => 1 - Math.pow(1 - t, 3);
  const tw = (dur, fn, done, ease) => tweens.push({ t: 0, dur, fn, done, ease: ease || eio });
  const later = (ms, fn) => setTimeout(fn, ms);
  const has = id => S.inv.includes(id);
  const visibleChain = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a.join('');
  const el = html => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const cost = () => S.hints + 2 * S.sols;

  /* ---------- sonido (sintetizado) ---------- */
  let AC = null, master = null, muted = false;
  function audioInit() {
    if (AC) return;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = muted ? 0 : .5; master.connect(AC.destination);
      const pad = AC.createGain(); pad.gain.value = .028; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; pad.connect(lp); lp.connect(master);
      [110, 164.8, 220.4, 246.9, 329.2].forEach((f, i) => { const o = AC.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; const g = AC.createGain(); g.gain.value = .5; const l = AC.createOscillator(); l.frequency.value = .05 + i * .023; const lg = AC.createGain(); lg.gain.value = .45; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(pad); o.start(); l.start(); });
    } catch (e) { AC = null; }
  }
  function tone(f, d, type, vol, at, slide) {
    if (!AC) return; const t = AC.currentTime + (at || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .2, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .05);
  }
  const sfx = {
    click: () => tone(620, .06, 'triangle', .12), tick: () => tone(1500, .03, 'square', .05),
    pick: () => { tone(660, .1, 'sine', .18); tone(990, .16, 'sine', .16, .07); },
    ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .32, 'triangle', .17, i * .09)),
    err: () => { tone(160, .22, 'sawtooth', .12); tone(120, .28, 'sawtooth', .1, .1); },
    open: () => { tone(220, .5, 'sine', .14, 0, 90); tone(880, .08, 'square', .05); },
    page: () => tone(300, .12, 'triangle', .06, 0, 900), uv: () => tone(90, .6, 'sine', .2, 0, 240),
    win: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .7, 'triangle', .18, i * .13))
  };

  /* ---------- mensajes ---------- */
  let capT = 0;
  // con el tutorial abierto, los mensajes salen justo debajo de su tarjeta para que no los tape
  function placeCaption() { const t = $('tuto'), c = $('caption'); c.style.top = t.classList.contains('hidden') ? '' : Math.round(t.getBoundingClientRect().bottom + 8) + 'px'; }
  function say(t, ms) {
    const c = $('caption'); placeCaption(); c.textContent = t; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(() => c.classList.remove('on'), ms || Math.max(3800, t.length * 62));
    const m = document.querySelector('#ovbox .ovmsg'); if (m) m.textContent = t;   // dentro de una ventana, el mensaje se ve en ella
  }
  let vicT = 0, talkUntil = 0;
  function vicSay(text, btns, sticky) {
    $('vicbubble').classList.remove('hidden'); $('victext').textContent = text; talkUntil = performance.now() + Math.min(4200, 900 + text.length * 22);
    const bb = $('vicbtns'); bb.innerHTML = '';
    (btns || []).forEach(b => { const e = document.createElement('button'); e.textContent = b[0]; if (b[2]) e.className = 'pri'; e.onclick = ev => { ev.stopPropagation(); sfx.click(); b[1](); }; bb.appendChild(e); });
    clearTimeout(vicT); if (!sticky) vicT = setTimeout(vicHide, Math.max(7000, text.length * 85));
  }
  function vicHide() { $('vicbubble').classList.add('hidden'); clearTimeout(vicT); }
  function vicBye() { vicHide(); if (S.zone === 'tv') exitZone(); }
  const vicOpen = () => !$('vicbubble').classList.contains('hidden');
  // la burbuja de Vicenta aparece dentro de un reto; fuera, hay que ir a su pantalla (o ella ofrece ayuda)
  function vicSync() {
    const tv = S.zone === 'tv', inCh = S.started && !S.over && !!S.endAt && !tv && (ov ? ['laptop', 'keypad', 'decide', 'canvas'].includes(ov) : S.zone !== 'home');
    $('vic').classList.toggle('tv', tv); $('vicbtn').classList.toggle('hidden', !inCh); if (!inCh && !tv) vicHide();
    renderZPanel();
  }

  /* ---------- ayudas: orientación (gratis), pista (1) y solución (2) ---------- */
  const TNAME = { clock: 'El reloj parado', lockerMabel: 'La taquilla de la llave', laptop: 'El portátil', lockerMireia: 'La taquilla de Mireia', lego: 'La torre de piezas', hats: 'El cajón de María', canvas: 'El Lean Canvas', code: 'El código de la puerta', door: 'La puerta', invest: 'La decisión final' };
  const HLABEL = ['Orientación · gratis', 'Pista · suma 1 ayuda', 'Solución · suma 2 ayudas'], HKIND = ['Orientación', 'Pista', 'Solución'];
  function helpText(t, l) {
    const v = ER.V, best = v.invest[v.investBest];
    const H = {
      clock: ['Sobre la mesa hay una nota de Mabel con su plan Pomodoro. Y el reloj de la pared lleva parado toda la tarde… ¿casualidad?', 'Suma desde las 9:00: cuatro bloques de 25 minutos de foco y, entre ellos, solo tres descansos de 5.', 'Solución: 25+5+25+5+25+5+25 son 115 minutos. Pon el reloj a las 10:55.'],
      lockerMabel: ['La llave lleva una etiqueta: «Taller 4». ¿Quién impartió ese taller? Lo dicen la nota de la mesa y el programa de talleres.', 'El taller 4 fue el de productividad, el de la nota del Pomodoro. Busca en la pared de ladrillo la taquilla de quien firma esa nota.', 'Solución: acércate a las taquillas y abre la de «Mabel C.» con la llave. Dentro hay dos cosas: llévate las dos.'],
      lego: ['Eva Seguido nos enseñó a pensar con las manos. Lee la tarjeta que hay junto a la caja de piezas: una pieza por fase, y lo primero, abajo.', 'Cada fase tiene su pieza en el póster de Design Thinking, encima de la cafetera. El orden de las fases lo cuenta un libro de la estantería.', 'Solución, de abajo arriba: roja (empatizar), amarilla (definir), verde (idear), naranja (prototipar) y azul (testear).'],
      hats: ['El cajón de María tiene cuatro botones. Su nota plantea cuatro puntos de una reunión de negocio: cada punto pide una forma de pensar distinta.', 'El libro «Seis sombreros para pensar» de la estantería dice qué color va con cada forma de pensar: datos, emociones, riesgos, ideas nuevas…', 'Solución: blanco (datos), rojo (emociones), negro (riesgos) y verde (ideas nuevas), de izquierda a derecha.'],
      laptop: ['El portátil pide una contraseña de cuatro letras y te enseña cuatro fechas. ¿Dónde has visto un calendario de talleres?', 'Busca en el programa de talleres (junto a la puerta) quién ocupó la sala en cada una de esas fechas, en ese orden. Quédate con la inicial de su apellido.', 'Solución: ' + list(v.dates.map(d => d.who.split(' ').pop())) + '. La contraseña es ' + v.word + '.'],
      lockerMireia: ['En la hoja de cálculo de Mireia hay una celda sin resolver: el punto de equilibrio. Esa cifra abre su taquilla.', 'Punto de equilibrio = costes fijos ÷ (precio − coste variable). Tienes una calculadora en el portátil y en el cuaderno.', `Solución: ${num(v.F)} ÷ (${v.P} − ${v.V}) = ${v.N}. Marca ${v.dial.split('').join('-')} en las ruedas de la taquilla de Mireia.`],
      canvas: ['El Lean Canvas de la pizarra tiene bloques vacíos. Hay cuatro pósits repartidos por la sala: uno asoma entre las hojas de la planta; los otros están en una taquilla, en la caja de piezas y en un cajón.', 'Pega cada pósit en su bloque. Pregúntate a qué responde cada uno: ¿a quién vendo?, ¿cómo cobro?, ¿en qué gasto?, ¿qué mido?', `Solución: «Autónomos y micropymes» va en Segmentos de clientes; «Suscripción ${v.P} €/mes» en Flujos de ingresos; «Servidores, IA y marketing» en Estructura de costes; «Altas, CAC y churn» en Métricas clave.`],
      code: ['La puerta pide un código de cuatro cifras, y el lienzo ya está completo. En esta sala hay cosas que solo se ven con otra luz…', 'Enciende la linterna ultravioleta y mira los pósits de la pizarra. Las cifras se leen en el orden en que se rellena un Lean Canvas: rebusca en la papelera.', `Solución: Segmentos (2.º), Ingresos (6.º), Costes (7.º) y Métricas (8.º). El código es ${v.code}.`],
      door: ['Para salir necesitas dos cosas: una tarjeta de coworker y un código de cuatro cifras.', 'Pasa la tarjeta por el lector del teclado y después teclea el código que esconden los pósits del Lean Canvas.', `Solución: tarjeta, ${v.code} y pulsa ✓.`],
      invest: ['La puerta pide una última decisión. Compara las tres mejoras con el mismo indicador: el punto de equilibrio.', 'Para cada opción, recalcula costes fijos ÷ (precio − coste variable) con los datos de la hoja de Mireia. La mejor es la que deja la cifra más baja.', `Solución: «${best.text}» Deja el punto de equilibrio en ${best.n} clientes; las otras, en ${list(v.invest.filter(o => o !== best).map(o => o.n + ''))}.`]
    };
    return H[t][l];
  }
  function topic() {
    const s = S.solved, z = S.zone;
    if (ov === 'laptop') return s.laptop ? (s.lockerMireia ? null : 'lockerMireia') : 'laptop';
    if (ov === 'decide') return 'invest';
    if (ov === 'canvas') return s.canvas ? 'code' : 'canvas';
    if (z === 'clock' && !s.clock) return 'clock';
    if (z === 'lego' && !s.lego) return 'lego';
    if (z === 'drawer' && !s.hats) return 'hats';
    if (z === 'lockerMireia' && !s.lockerMireia) return 'lockerMireia';
    if (z === 'lockers' && !s.lockerMabel && has('key')) return 'lockerMabel';
    if (z === 'board') return s.canvas ? 'code' : 'canvas';
    if (z === 'door' || ov === 'keypad') return S.flags.codeOk ? 'invest' : s.canvas && s.hats ? 'door' : null;
    return null;
  }
  function nextTopic() {
    const s = S.solved;
    if (!s.clock) return 'clock'; if (!s.lockerMabel) return 'lockerMabel'; if (!s.laptop) return 'laptop'; if (!s.lockerMireia) return 'lockerMireia';
    if (!s.lego) return 'lego'; if (!s.hats) return 'hats'; if (!s.canvas) return 'canvas'; if (!S.flags.codeSeen) return 'code'; if (!S.flags.codeOk) return 'door'; return 'invest';
  }
  function prereq(t) {
    const s = S.solved;
    if (t === 'lockerMabel' && !s.clock && !has('key')) return 'Esa taquilla se abre con una llave pequeña que todavía no tienes. Yo empezaría por el reloj parado y la nota de Mabel.';
    if (t === 'lego' && !s.lockerMabel) return 'A esa torre le falta una pieza: alguien la guardó bajo llave. Yo empezaría por el reloj parado y la nota de Mabel.';
    if (t === 'hats' && !S.flags.maria) return 'Para ese cajón necesitas una nota de María que todavía no tienes. Está guardada en la caja de piezas de la mesa.';
    if (t === 'lockerMireia' && !s.laptop) return 'La combinación de esa taquilla está dentro del portátil de la mesa. Primero tendrás que desbloquearlo.';
    if (t === 'code' && !s.lockerMireia) return 'Te falta una herramienta para ver lo invisible. Está en la taquilla de Mireia.';
    if (t === 'door' && !S.cardIn && !has('card') && !s.hats) return 'Para la puerta te falta la tarjeta de coworker. Está en el cajón de María, en el aparador.';
    return null;
  }
  function vicMenu() {
    if (!S.started || S.over || !S.endAt) return;
    const t = topic() || nextTopic(), p = prereq(t);
    if (p) return vicSay(p + ' (Esta orientación es gratis.)', [['Gracias', vicBye, 1]], true);
    const seen = S.helpSeen[t] || 0, b = [];
    if (seen < 3) b.push([HLABEL[seen], () => showHelp(t, seen), 1]);
    if (seen) b.push(['Repasar lo visto · gratis', () => showHelp(t, seen - 1)]);
    b.push(['Ahora no', vicBye]);
    vicSay(TNAME[t] + '. ' + (seen >= 3 ? 'Ya te di la solución de este reto: repasarla es gratis.' : seen ? 'Puedo darte más ayuda. Repasar lo que ya viste no cuenta.' : 'La orientación es gratis. Cada pista suma 1 ayuda y cada solución, 2.'), b, true);
  }
  function showHelp(t, l) {
    if (l >= (S.helpSeen[t] || 0)) {   // ayuda nueva: solo entonces cuenta
      S.helpSeen[t] = l + 1; if (l === 1) S.hints++; if (l === 2) S.sols++;
      S.helpLog.push([t, l]); updHelp(); save();
    }
    const b = [['Gracias', vicBye, 1]];
    if (l < 2) b.unshift([(S.helpSeen[t] > l + 1 ? 'Volver a ver la ' + HKIND[l + 1].toLowerCase() + ' · gratis' : HLABEL[l + 1]), () => showHelp(t, l + 1)]);
    vicSay(HKIND[l] + ' · ' + helpText(t, l), b, true);
  }
  function updHelp() { $('hintcount').textContent = cost(); }

  /* ---------- aprendizaje, preguntas tras tres fallos y avisos de Vicenta ---------- */
  const LEARN = {
    clock: 'La técnica Pomodoro reparte el día en bloques de foco y descansos cortos: planificar el tiempo es planificar la energía.',
    lockerMabel: 'Relacionar datos de fuentes distintas (una etiqueta, una nota, un programa) es la base de cualquier análisis.',
    laptop: 'La información útil suele estar ya en tus documentos: leer con un propósito concreto es más rápido que buscar a ciegas.',
    lockerMireia: 'El punto de equilibrio son las ventas mínimas para no perder dinero: costes fijos entre el margen de cada cliente.',
    lego: 'Design Thinking sigue un orden: empatizar, definir, idear, prototipar y testear. Empezar por las personas evita construir lo que nadie quiere.',
    hats: 'Los seis sombreros separan los modos de pensar: primero los datos, luego las emociones, después los riesgos y al final las ideas.',
    canvas: 'El Lean Canvas resume un negocio en una página: a quién vendes, cómo cobras, en qué gastas y qué mides.',
    door: 'Con los números del negocio se decide mejor: compara siempre las opciones con el mismo indicador.'
  };
  const QUESTION = {
    laptop: '¿Qué tienen en común esas cuatro fechas? ¿En qué documento de la sala aparecen fechas de talleres?',
    lockerMabel: '¿Qué taller lleva el número de la etiqueta? ¿Quién lo impartió?',
    lego: 'Si diseñaras un producto para alguien, ¿qué harías antes: preguntarle qué necesita o construirle un prototipo?',
    canvas: 'Mira cada pósit: ¿responde a quién compra, a cómo cobras, a en qué gastas o a qué mides?',
    code: '¿Has mirado los pósits de la pizarra con otra luz? ¿Y en qué orden se rellena un Lean Canvas?',
    invest: '¿Has calculado el punto de equilibrio que deja cada opción? La calculadora está debajo de las opciones.'
  };
  function fail(k) {
    S.fails[k] = (S.fails[k] || 0) + 1; save();
    if (S.fails[k] === 3 && QUESTION[k]) later(1100, () => { if (!S.over) vicSay('Te hago una pregunta, sin coste: ' + QUESTION[k], [['Pedir ayuda', vicMenu], ['Lo pienso', vicHide, 1]], true); });
  }
  const progress = () => { S.lastProg = Date.now(); };
  function nudge() {   // orientación opcional tras dos minutos sin progreso, una sola vez por tramo
    if (!S.endAt || S.over || ov || camBusy || S.zone === 'tv' || vicOpen() || tut) return;
    if (Date.now() - S.lastProg < 120000 || S.flags.nudged === S.lastProg) return;
    S.flags.nudged = S.lastProg; save();
    vicSay('Llevas un rato sin avanzar. ¿Quieres que te oriente? La orientación es gratis.', [['Sí, oriéntame', () => { const t = topic() || nextTopic(), p = prereq(t); if (p) vicSay(p, [['Gracias', vicHide, 1]], true); else showHelp(t, 0); }, 1], ['No, gracias', vicHide]], true);
  }

  /* ---------- inventario ---------- */
  const svg = s => `<svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`;
  const ITEMS = {
    key: { name: 'Llave pequeña', desc: 'Lleva una etiqueta: «Taller 4». ¿De quién será la taquilla?', icon: svg('<circle cx="15" cy="17" r="8" fill="none" stroke="#e2b64a" stroke-width="4"/><path d="M21 22 38 39M31 32l5-5M35 36l4-4" stroke="#e2b64a" stroke-width="4" stroke-linecap="round"/>') },
    brick: { name: 'Pieza azul', desc: 'Una pieza de construcción. Alguien la apartó de su caja.', icon: svg('<rect x="6" y="20" width="36" height="18" rx="2" fill="#2e6fd8"/><rect x="10" y="14" width="8" height="6" rx="1" fill="#2e6fd8"/><rect x="20" y="14" width="8" height="6" rx="1" fill="#2e6fd8"/><rect x="30" y="14" width="8" height="6" rx="1" fill="#2e6fd8"/>') },
    paper: { name: 'Papel arrugado', desc: 'Apuntes rescatados de la papelera. Tócalo para leer.', doc: 'bin', icon: svg('<path d="M10 8l10-3 9 4 9-2 3 14-4 10 3 9-12 3-10-3-9 2-2-13 3-11z" fill="#efece4" stroke="#b8b2a4" stroke-width="1.5"/><path d="M16 18h16M15 25h18M17 32h12" stroke="#9aa2b4" stroke-width="2"/>') },
    noteMaria: { name: 'Nota de María', desc: 'Una nota doblada. Tócala para leer.', doc: 'maria', icon: svg('<rect x="9" y="7" width="30" height="34" rx="2" fill="#fdf3e3" stroke="#d6c7a8" stroke-width="1.5"/><path d="M14 16h20M14 22h20M14 28h14" stroke="#1d3f8f" stroke-width="2"/><path d="M26 36h9" stroke="#b3261e" stroke-width="2"/>') },
    uv: { name: 'Linterna ultravioleta', desc: 'Tócala para encenderla o apagarla. Revela tintas invisibles.', icon: svg('<rect x="8" y="20" width="22" height="9" rx="3" fill="#2a2d35"/><path d="M30 18l9-4v21l-9-4z" fill="#8d939c"/><circle cx="40" cy="24.500" r="3.500" fill="#a16bff"/><path d="M44 17l3-2M45 24.500h3M44 32l3 2" stroke="#a16bff" stroke-width="2" stroke-linecap="round"/>') },
    card: { name: 'Tarjeta de coworker', desc: 'Tarjeta de acceso del Coworking EOI. Sirve para el lector de la puerta.', icon: svg('<rect x="5" y="12" width="38" height="25" rx="3" fill="#fafafa"/><rect x="5" y="17" width="38" height="6" fill="#ff5a4e"/><rect x="10" y="28" width="14" height="3" fill="#9aa2b4"/><text x="29" y="33" font-size="7" font-weight="800" fill="#1b2130">EOI</text>') },
    pen: { name: 'Bolígrafo', desc: 'Tócalo para abrir tu cuaderno: documentos, pistas y avances.', icon: svg('<path d="M10 38l4-10L33 9l6 6-19 19z" fill="#f4f6fb" stroke="#9fb3d9" stroke-width="1.2"/><path d="M14 28l19-19 2 2-19 19z" fill="#3a6fd8"/><path d="M33 9l6 6 3-3-6-6z" fill="#f0564a"/><path d="M10 38l4-10 6 6z" fill="#e2b64a"/>') }
  };
  const PCOLOR = { pi_seg: 'amarillo', pi_ing: 'naranja', pi_cost: 'verde', pi_met: 'rosa' };
  function info(id) {
    const p = ER.POSTITS[id];
    if (p) return { name: p.name, desc: '«' + p.text + '». Selecciónalo y pégalo en su bloque del Lean Canvas.', postit: true };
    return ITEMS[id];
  }
  function give(id, quiet) { if (has(id)) return; S.inv.push(id); S.got[id] = 1; progress(); renderInv(); if (!quiet) sfx.pick(); save(); }
  function drop(id) { S.inv = S.inv.filter(i => i !== id); if (S.sel === id) S.sel = null; renderInv(); save(); }
  function renderInv() {
    const e = $('inv'); e.innerHTML = '';
    S.inv.forEach(id => {
      const it = info(id), d = document.createElement('button'); d.className = 'slot' + (S.sel === id ? ' sel' : '') + (id === 'uv' && S.uv ? ' uvon' : '');
      d.setAttribute('aria-label', it.name + (S.sel === id ? ' (seleccionado)' : '')); d.title = it.name;
      d.innerHTML = it.postit ? `<div class="pi" style="background:${ER.POSTITS[id].color}">${esc(ER.POSTITS[id].text)}</div>` : it.icon;
      d.onmouseenter = () => { const i = $('invinfo'); i.innerHTML = `<b>${esc(it.name)}</b> · ${esc(it.desc)}`; i.classList.add('on'); };
      d.onmouseleave = () => $('invinfo').classList.remove('on');
      d.onclick = ev => {
        ev.stopPropagation();
        if (TOUCH) { const i = $('invinfo'); i.innerHTML = `<b>${esc(it.name)}</b> · ${esc(it.desc)}`; i.classList.add('on'); clearTimeout(i._t); i._t = setTimeout(() => i.classList.remove('on'), 3200); }
        invClick(id);
      };
      e.appendChild(d);
    });
  }
  function invClick(id) {
    const it = info(id); sfx.click();
    if (it.doc) return showDoc(it.doc);
    if (id === 'uv') return toggleUV();
    if (id === 'pen') return openNotebook();
    if (it.postit) { S.sel = S.sel === id ? null : id; renderInv(); if (S.sel && S.zone !== 'board') say('Pósit seleccionado. Acércate a la pizarra para pegarlo en un bloque del Lean Canvas.'); return; }
    say(it.name + ': ' + it.desc);
  }
  function toggleUV() {
    S.uv = !S.uv; sfx.uv(); renderInv(); $('uvvig').classList.toggle('on', S.uv);
    const a = S.uvK, b = S.uv ? 1 : 0; tw(.7, t => { S.uvK = a + (b - a) * t; applyDim(); });
    if (S.uv && S.solved.canvas && (S.zone === 'board' || ov === 'canvas')) S.flags.codeSeen = 1;
    if (S.uv && !S.flags.uvFirst) { S.flags.uvFirst = 1; vicSay('¡Luz ultravioleta! Con ella aparecen tintas que a simple vista no existen. Pasea el haz por la sala: ' + (TOUCH ? 'arrastra el dedo por la pantalla.' : 'mueve el ratón.')); }
    if (ov === 'canvas') renderCanvasView(); renderZPanel();
  }
  function applyDim() {
    const k = 1 - S.uvK * .9;
    ER.lights.forEach(l => l.intensity = l.userData.base * k); scene.environmentIntensity = envBase * k;
    ER.glows.forEach(g => g.m.color.copy(g.base).multiplyScalar(Math.max(k, .12)));
    uvSpot.intensity = 11 * S.uvK;
  }

  /* ---------- ventanas superpuestas ---------- */
  function openOv(kind, node, onClose) {
    if (ov) { const c = $('overlay')._close; $('overlay')._close = null; ov = null; if (c) c(true); }
    ov = kind; const b = $('ovbox'); b.innerHTML = ''; b.classList.remove('zoom'); b.appendChild(node); $('overlay').classList.remove('hidden'); $('overlay')._close = onClose; hover(null); vicSync();
    const f = node.querySelector('[autofocus]') || $('ovclose'); try { f.focus({ preventScroll: true }); } catch (e) { }
  }
  function closeOv() { if (!ov) return; const c = $('overlay')._close; ov = null; $('overlay').classList.add('hidden'); $('ovbox').innerHTML = ''; $('ovbox').classList.remove('zoom'); if (c) c(); vicSync(); }
  const DOCMET = { mabel: 'clock', legocard: 'lego', maria: 'hats' };
  function showDoc(id, back) {
    const d = ER.docs[id], w = document.createElement('div'); w.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:10px';
    if (!S.docs[id]) { S.docs[id] = 1; if (DOCMET[id]) S.met[DOCMET[id]] = 1; save(); }
    d.c.className = 'doc'; d.c.setAttribute('role', 'img'); d.c.setAttribute('aria-label', d.cap); w.appendChild(d.c);
    const cap = document.createElement('div'); cap.className = 'doccap'; cap.textContent = d.cap + (TOUCH ? ' · toca el documento para ampliarlo · ✕ para cerrar' : ' · clic fuera para cerrar'); w.appendChild(cap);
    sfx.page(); openOv('doc', w, back ? (replaced => { if (!replaced) later(30, back); }) : null);
  }

  // --- cuaderno: avances, documentos, pistas, aprendizajes, apuntes y calculadora ---
  const NBTABS = [['av', 'Avances'], ['docs', 'Documentos'], ['help', 'Pistas'], ['learn', 'Aprendizajes'], ['notes', 'Mis apuntes'], ['calc', 'Calculadora']];
  const COLN = ['blanco', 'rojo', 'negro', 'amarillo', 'verde', 'azul'];
  const BN = { red: 'roja', yellow: 'amarilla', green: 'verde', orange: 'naranja', blue: 'azul' };
  function status(k) {
    const s = S.solved;
    switch (k) {
      case 'clock': return s.clock ? 'Resuelto: el reloj marca las 10:55.' : 'Pendiente. Ahora marca las ' + $('clockread').textContent + '.';
      case 'lockerMabel': return s.lockerMabel ? 'Abierta.' : has('key') ? 'Tienes una llave con la etiqueta «Taller 4».' : 'Cerrada con llave.';
      case 'laptop': return s.laptop ? 'Desbloqueado.' : 'Bloqueado' + (S.fails.laptop ? ' · ' + S.fails.laptop + ' intentos fallidos.' : '.');
      case 'lockerMireia': return s.lockerMireia ? 'Abierta.' : 'Ruedas en ' + S.dials.join('-') + '.';
      case 'lego': return s.lego ? 'Torre completa: la caja se abrió.' : 'Torre: ' + S.stack.length + ' de 5 piezas' + (S.stack.length ? ' (' + S.stack.map(n => BN[n]).join(', ') + ')' : '') + (S.flags.blueOnTable ? '.' : ' · a la caja le falta una pieza.');
      case 'hats': return s.hats ? 'Abierto.' : 'Botones: ' + S.colors.map(c => COLN[c]).join(', ') + '.';
      case 'canvas': return s.canvas ? 'Completo.' : Object.keys(S.placed).length + ' de 4 bloques vacíos con pósit.';
      case 'door': return S.over && S.result && S.result.won ? 'Abierta.' : S.flags.codeOk ? 'Código aceptado · falta la decisión final.' : S.cardIn ? 'Tarjeta validada · falta el código.' : 'Cerrada: pide tarjeta y código.';
    }
  }
  const CHN = { clock: 'Reloj parado', lockerMabel: 'Taquilla de la llave', laptop: 'Portátil', lockerMireia: 'Taquilla de Mireia', lego: 'Torre de piezas', hats: 'Cajón de María', canvas: 'Lean Canvas', door: 'Puerta de salida' };
  function openNotebook(tab) {
    const box = el(`<div class="nb" role="dialog" aria-label="Cuaderno"><div class="nb-head"><b>Cuaderno</b><span>${esc(S.name || '')}</span></div><div class="nb-tabs" role="tablist"></div><div class="nb-body"></div></div>`);
    const tabs = box.querySelector('.nb-tabs'), body = box.querySelector('.nb-body');
    const show = t => {
      [...tabs.children].forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-selected', b.dataset.t === t); }); body.innerHTML = '';
      if (t === 'av') {
        const met = Object.keys(CHN).filter(k => S.met[k] || S.solved[k]);
        body.appendChild(el(`<p class="nb-sum">Retos superados: <b>${Object.keys(S.solved).length} de 8</b>. Ayudas: <b>${cost()}</b> (${S.hints} pistas, ${S.sols} soluciones).</p>`));
        if (!met.length) body.appendChild(el('<p class="nb-empty">Aún no has descubierto ningún reto. Explora la sala.</p>'));
        const ul = el('<ul class="nb-list"></ul>'); met.forEach(k => ul.appendChild(el(`<li class="${S.solved[k] ? 'ok' : ''}"><b>${CHN[k]}</b><span>${esc(status(k))}</span></li>`))); body.appendChild(ul);
        if (met.length < 8) body.appendChild(el('<p class="nb-empty">Sigue explorando: hay más retos en la sala.</p>'));
      } else if (t === 'docs') {
        const ids = Object.keys(S.docs).filter(id => ER.docs[id]);
        if (!ids.length && !S.solved.laptop) body.appendChild(el('<p class="nb-empty">Aquí aparecerán los documentos que leas: notas, carteles, libros…</p>'));
        const ul = el('<ul class="nb-docs"></ul>');
        ids.forEach(id => { const b = el(`<li><button>${esc(ER.docs[id].cap)}</button></li>`); b.firstChild.onclick = () => { sfx.click(); showDoc(id, () => openNotebook('docs')); }; ul.appendChild(b); });
        if (S.solved.laptop) ul.appendChild(el(`<li><div class="nb-sheet"><b>Hoja de cálculo de Mireia</b> · Precio ${ER.V.P} € · Coste variable ${ER.V.V} € · Costes fijos ${num(ER.V.F)} € al mes</div></li>`));
        body.appendChild(ul);
      } else if (t === 'help') {
        if (!S.helpLog.length) body.appendChild(el('<p class="nb-empty">Todavía no has pedido ayuda a Vicenta. Releer aquí lo consultado es gratis.</p>'));
        S.helpLog.forEach(([tp, l]) => body.appendChild(el(`<div class="nb-hint"><i>${TNAME[tp]} · ${HKIND[l]}</i>${esc(helpText(tp, l))}</div>`)));
      } else if (t === 'learn') {
        if (!S.learned.length) body.appendChild(el('<p class="nb-empty">Cada reto superado deja aquí lo que repasa de los talleres.</p>'));
        S.learned.forEach(k => body.appendChild(el(`<div class="nb-hint"><i>${CHN[k]}</i>${esc(LEARN[k])}</div>`)));
      } else if (t === 'notes') {
        const ta = el(`<textarea class="nb-notes" maxlength="2000" placeholder="Apunta aquí lo que quieras recordar: cifras, sospechas, órdenes…" aria-label="Mis apuntes"></textarea>`);
        ta.value = S.notes || ''; let nt = 0; ta.oninput = () => { S.notes = ta.value; clearTimeout(nt); nt = later(400, save); };
        body.appendChild(ta); later(50, () => ta.focus());
      } else if (t === 'calc') body.appendChild(calcNode());
    };
    NBTABS.forEach(([k, n]) => { const b = el(`<button role="tab" data-t="${k}">${n}</button>`); b.onclick = () => { sfx.click(); show(k); }; tabs.appendChild(b); });
    sfx.page(); openOv('notebook', box); show(tab || 'av');
  }

  // --- calculadora (sin eval: analizador propio) ---
  function calcEval(src) {
    const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.'); let i = 0;
    const peek = () => s[i], num = () => { const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
    const fac = () => { if (peek() === '-') { i++; return -fac(); } if (peek() === '(') { i++; const v = add(); if (peek() !== ')') throw 0; i++; return v; } return num(); };
    const mul = () => { let v = fac(); while (peek() === '*' || peek() === '/') { const o = s[i++], w = fac(); v = o === '*' ? v * w : v / w; } return v; };
    const add = () => { let v = mul(); while (peek() === '+' || peek() === '-') { const o = s[i++], w = mul(); v = o === '+' ? v + w : v - w; } return v; };
    try { const v = add(); if (i !== s.length || !isFinite(v)) return NaN; return v; } catch (e) { return NaN; }
  }
  function calcNode() {
    const n = el('<div class="calc" role="group" aria-label="Calculadora"><div class="calc-disp" aria-live="polite"><small>&nbsp;</small><b>0</b></div><div class="calc-keys"></div></div>');
    let expr = '', last = ''; const d = n.querySelector('b'), sm = n.querySelector('small');
    const fmtv = v => isNaN(v) ? 'Error' : (Math.round(v * 10000) / 10000).toLocaleString('es-ES', { maximumFractionDigits: 4 });
    const press = k => {
      if (k === 'C') expr = ''; else if (k === '⌫') expr = expr.slice(0, -1);
      else if (k === '=') { const v = calcEval(expr); last = expr + ' ='; expr = isNaN(v) ? '' : String(Math.round(v * 10000) / 10000); d.textContent = fmtv(v); sm.textContent = last; sfx.tick(); return; }
      else expr += k;
      sfx.tick(); d.textContent = expr.replace(/\./g, ',') || '0'; sm.textContent = last || ' ';
    };
    ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '⌫', '='].forEach(k => { const b = document.createElement('button'); b.textContent = k === '.' ? ',' : k; if ('÷×−+='.includes(k)) b.className = 'op'; b.setAttribute('aria-label', { '÷': 'dividir', '×': 'multiplicar', '−': 'restar', '+': 'sumar', '=': 'igual', '⌫': 'borrar', 'C': 'borrar todo' }[k] || k); b.onclick = e => { e.stopPropagation(); press(k); }; n.querySelector('.calc-keys').appendChild(b); });
    n._press = press; return n;
  }

  // --- Lean Canvas a pantalla completa: arrastrar y soltar, o seleccionar y tocar ---
  const CVAREA = { problema: '1/1/3/3', solucion: '1/3/2/5', metricas: '2/3/3/5', valor: '1/5/3/7', ventaja: '1/7/2/9', canales: '2/7/3/9', segmentos: '1/9/3/11', costes: '3/1/4/6', ingresos: '3/6/4/11' };
  function openCanvasView() {
    S.met.canvas = 1;
    const box = el(`<div class="cv" role="dialog" aria-label="Lean Canvas a pantalla completa">
      <div class="cv-head"><b>Lean Canvas · FacturIA</b><span>${TOUCH ? 'Arrastra un pósit a su bloque, o tócalo y después toca el bloque.' : 'Arrastra un pósit a su bloque, o selecciónalo y haz clic en el bloque.'} Para recolocarlo, arrástralo de nuevo; para despegarlo, ${TOUCH ? 'tócalo' : 'haz clic en él'}.</span></div>
      <div class="cv-scroll"><div class="cv-uvline">EL ORDEN LO MARCA EL LIENZO: 1 → 9</div><div class="cv-grid"></div></div>
      <div class="cv-tray"><b>Tus pósits</b><div class="cv-pis"></div></div>
      <div class="ovmsg" role="status" aria-live="polite"></div>
      <div class="cv-foot"><button class="cv-uv"></button><button class="pri cv-back" autofocus>Volver a la sala</button></div></div>`);
    box.querySelector('.cv-back').onclick = () => { sfx.click(); closeOv(); };
    box.querySelector('.cv-uv').onclick = () => { if (has('uv')) toggleUV(); };
    openOv('canvas', box); renderCanvasView(); bindCanvasDrag(box);
    if (S.uv && S.solved.canvas) S.flags.codeSeen = 1;
  }
  function piHTML(id, placed) {
    const p = ER.POSTITS[id], sel = S.sel === id;
    return `<button class="cv-pi${sel ? ' sel' : ''}${placed ? ' placed' : ''}" data-id="${id}" style="background:${p.color}" aria-label="Pósit ${PCOLOR[id]}: ${esc(p.text)}${sel ? ' (seleccionado)' : ''}"><span>${esc(p.text)}</span><i>${PCOLOR[id]}</i>${S.uv ? `<em aria-label="cifra ultravioleta ${p.digit}">${p.digit}</em>` : ''}</button>`;
  }
  function renderCanvasView() {
    const box = document.querySelector('#ovbox .cv'); if (!box) return;
    const B = ER.BOARD.blocks, g = box.querySelector('.cv-grid'); g.innerHTML = '';
    box.classList.toggle('uv', S.uv);
    for (const k in B) {
      const pid = S.placed[k], b = el(`<div class="cv-blk${B[k].txt ? '' : ' empty'}" data-k="${k}" role="button" tabindex="0" aria-label="Bloque ${esc(B[k].t.toLowerCase())}${pid ? ', con el pósit ' + esc(ER.POSTITS[pid].text) : B[k].txt ? '' : ', vacío'}"><h4>${esc(B[k].t)}</h4>${B[k].txt ? `<p>${esc(B[k].txt)}</p>` : ''}${pid ? piHTML(pid, true) : ''}</div>`);
      b.style.gridArea = CVAREA[k]; g.appendChild(b);
    }
    const tray = box.querySelector('.cv-pis'), mine = S.inv.filter(i => ER.POSTITS[i]);
    tray.innerHTML = mine.length ? mine.map(i => piHTML(i, false)).join('') : `<span class="nb-empty">${S.solved.canvas ? 'Lienzo completo.' : 'No llevas pósits. Búscalos por la sala.'}</span>`;
    const u = box.querySelector('.cv-uv'); u.classList.toggle('hidden', !has('uv')); u.textContent = S.uv ? 'Apagar la linterna' : 'Encender la linterna';
  }
  function bindCanvasDrag(box) {
    let dr = null;
    const blkAt = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest('.cv-blk'); };
    box.addEventListener('pointerdown', e => {
      const p = e.target.closest('.cv-pi'); if (!p || S.solved.canvas) return;
      dr = { id: p.dataset.id, placed: p.classList.contains('placed'), x: e.clientX, y: e.clientY, src: p, ghost: null }; e.preventDefault();
    });
    const move = e => {
      if (!dr) return;
      if (!dr.ghost && Math.hypot(e.clientX - dr.x, e.clientY - dr.y) > 8) { dr.ghost = dr.src.cloneNode(true); dr.ghost.classList.add('ghost'); document.body.appendChild(dr.ghost); dr.src.classList.add('dragging'); }
      if (dr.ghost) { dr.ghost.style.left = e.clientX + 'px'; dr.ghost.style.top = e.clientY + 'px'; box.querySelectorAll('.cv-blk.over').forEach(b => b.classList.remove('over')); const b = blkAt(e.clientX, e.clientY); if (b) b.classList.add('over'); }
    };
    const up = e => {
      if (!dr) return; const d = dr; dr = null;
      if (d.ghost) { d.ghost.remove(); const b = blkAt(e.clientX, e.clientY); if (b) placePostit(b.dataset.k, d.id); else renderCanvasView(); return; }
      sfx.click();
      if (d.placed) unstick(d.id); else { S.sel = S.sel === d.id ? null : d.id; renderInv(); renderCanvasView(); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); const cancel = () => { if (dr && dr.ghost) dr.ghost.remove(); dr = null; renderCanvasView(); }; addEventListener('pointercancel', cancel);
    box.addEventListener('click', e => { const b = e.target.closest('.cv-blk'); if (!b || e.target.closest('.cv-pi')) return; blockClick(b.dataset.k); });
    box.addEventListener('keydown', e => { const b = e.target.closest('.cv-blk'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); blockClick(b.dataset.k); } });
    const stop = new MutationObserver(() => { if (!document.body.contains(box)) { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); stop.disconnect(); } });
    stop.observe($('ovbox'), { childList: true });
  }

  // --- portátil ---
  let ltPw = '';
  function openLaptop() { S.met.laptop = 1; const box = el('<div class="laptop" role="dialog" aria-label="Portátil"></div>'); openOv('laptop', box); renderLaptop(box); }
  function renderLaptop(box) {
    box = box || document.querySelector('.laptop'); if (!box) return; const v = ER.V;
    if (!S.solved.laptop) {
      ltPw = '';
      box.innerHTML = `<div class="lt-login"><div class="lt-user">F</div><div class="lt-name">Coworker · proyecto FacturIA</div>
        <div class="lt-pass" id="ltp" aria-label="Contraseña de cuatro letras" aria-live="polite"><div></div><div></div><div></div><div></div></div>
        <div class="lt-hint">Pista de contraseña: <b>«Cuatro tardes, cuatro ponentes. De cada uno, la inicial de su APELLIDO.»</b></div>
        <div class="lt-dates">${v.dates.map(d => `<div><i>${d.m}</i>${d.d}</div>`).join('')}</div>
        <div class="kb" id="ltkb"></div></div>`;
      const kb = box.querySelector('#ltkb');
      ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM⌫'].forEach(r => { const row = document.createElement('div'); [...r].forEach(ch => { const b = document.createElement('button'); b.textContent = ch; if (ch === '⌫') { b.className = 'w'; b.setAttribute('aria-label', 'borrar'); } b.onclick = () => ltKey(ch); row.appendChild(b); }); kb.appendChild(row); });
    } else {
      box.innerHTML = `<div class="lt-desk"><div class="lt-tabs"><button class="on" data-t="x">Finanzas_FacturIA.xlsx</button><button data-t="a">Agente IA</button><button data-t="c">Calculadora</button></div><div class="lt-body" id="ltb"></div></div>`;
      const tabs = box.querySelectorAll('.lt-tabs button'), body = box.querySelector('#ltb');
      const show = t => {
        tabs.forEach(b => b.classList.toggle('on', b.dataset.t === t));
        if (t === 'c') { body.innerHTML = ''; body.appendChild(calcNode()); return; }
        body.innerHTML = t === 'x' ? `<table class="sheet"><tr><th></th><th>A</th><th>B</th></tr>
          <tr class="h"><th>1</th><td>FacturIA · modelo de suscripción</td><td>Valor</td></tr>
          <tr><th>2</th><td>Precio de la suscripción (por cliente y mes)</td><td class="n">${v.P} €</td></tr>
          <tr><th>3</th><td>Coste variable (por cliente y mes)</td><td class="n">${v.V} €</td></tr>
          <tr><th>4</th><td>Costes fijos (al mes)</td><td class="n">${num(v.F)} €</td></tr>
          <tr><th>5</th><td><b>Punto de equilibrio (clientes al mes)</b></td><td class="q">¿ ? ? ?</td></tr>
          <tr><th>6</th><td colspan="2" class="note">Taller 10 · «Si no sabéis cuántos clientes necesitáis para no perder dinero, no tenéis un negocio: tenéis un hobby caro. Calculadlo. Por cierto: esa cifra es también la combinación de mi taquilla.» — Mireia B.</td></tr></table>`
          : `<div class="chat"><small>Agente configurado en el taller 6 · «IA aplicada a la gestión del proyecto» (Pedro Martín)</small>
          <div class="u">Resume lo que me falta para el Demo Day.</div>
          <div class="a">1) El Lean Canvas de la pizarra tiene cuatro bloques vacíos. 2) El pitch está listo. 3) La sala se bloquea a las 22:30: para salir hacen falta la tarjeta de coworker y un código.</div>
          <div class="u">¿Y cuál es el código?</div>
          <div class="a">No lo tengo. Solo consta que alguien lo dejó escrito «donde todos lo miran y nadie lo ve». Mi hipótesis: hace falta otra luz. En la taquilla de Mireia había algo que podría servir.</div></div>`;
      };
      tabs.forEach(b => b.onclick = () => { sfx.click(); show(b.dataset.t); }); show('x');
    }
  }
  function ltKey(ch) {
    if (S.solved.laptop || ov !== 'laptop') return; const p = $('ltp'); if (!p || p.classList.contains('err')) return;
    if (ch === '⌫') ltPw = ltPw.slice(0, -1); else if (ltPw.length < 4) ltPw += ch; sfx.tick();
    [...p.children].forEach((d, i) => d.textContent = ltPw[i] || '');
    if (ltPw.length === 4) {
      if (ltPw === ER.V.word) { solve('laptop'); ER.drawLaptop(true); later(350, () => renderLaptop()); say('¡Contraseña correcta! Echa un ojo a la hoja de cálculo y al agente de IA.'); }
      else { sfx.err(); fail('laptop'); p.classList.add('err'); say('Contraseña incorrecta.'); later(550, () => { ltPw = ''; p.classList.remove('err'); [...p.children].forEach(d => d.textContent = ''); }); }
    }
  }

  // --- teclado de la puerta y decisión final ---
  let kpCode = '';
  function openKeypad() {
    S.met.door = 1;
    if (S.flags.codeOk && CH7.every(k => S.solved[k]) && S.cardIn) return openDecision();
    kpCode = '';
    const k = el(`<div class="keypad" role="dialog" aria-label="Teclado de la puerta"><div class="kp-disp sm" id="kpd" aria-live="polite"></div><button class="kp-card" id="kpc"><b></b><span></span></button><div class="kp-grid" id="kpg"></div></div>`);
    openOv('keypad', k);
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✓'].forEach(ch => { const b = document.createElement('button'); b.textContent = ch; if (ch === 'C') { b.className = 'c'; b.setAttribute('aria-label', 'borrar'); } if (ch === '✓') { b.className = 'ok'; b.setAttribute('aria-label', 'confirmar'); } b.onclick = () => kpKey(ch); $('kpg').appendChild(b); });
    $('kpc').onclick = () => {
      if (S.cardIn) return; if (!has('card')) { sfx.err(); return say('El lector espera una tarjeta de coworker. No llevas ninguna encima.'); }
      S.cardIn = true; drop('card'); progress(); sfx.ok(); kpDraw(); save();
    };
    kpDraw();
  }
  function kpDraw(msg, err) {
    const d = $('kpd'); if (!d) return; d.classList.toggle('err', !!err);
    if (msg) { d.classList.add('sm'); d.textContent = msg; }
    else if (!S.cardIn) { d.classList.add('sm'); d.textContent = 'ACERQUE SU TARJETA'; }
    else { d.classList.remove('sm'); d.textContent = (kpCode + '----').slice(0, 4).split('').join(' '); }
    const c = $('kpc'); c.classList.toggle('ok', S.cardIn); c.querySelector('span').textContent = S.cardIn ? 'Tarjeta de coworker validada' : 'Lector de tarjetas · ' + (TOUCH ? 'toca' : 'haz clic') + ' para pasar la tuya';
  }
  function kpKey(ch) {
    if (S.over || ov !== 'keypad') return;
    if (!S.cardIn) { sfx.err(); kpDraw('TARJETA NO DETECTADA', true); later(900, () => kpDraw()); return; }
    if (ch === 'C') { kpCode = ''; sfx.tick(); return kpDraw(); }
    if (ch === '✓') {
      if (kpCode !== ER.V.code) { sfx.err(); fail('code'); kpCode = ''; kpDraw('CÓDIGO INCORRECTO', true); later(1000, () => kpDraw()); return; }
      const miss = CH7.filter(k => !S.solved[k]);
      if (miss.length) {   // el código solo no basta: la puerta exige el proyecto completo
        sfx.err(); kpCode = ''; kpDraw('PROYECTO INCOMPLETO', true); later(1800, () => kpDraw());
        return say(`El código es correcto, pero la puerta solo se abre con el proyecto listo para el Demo Day: te ${miss.length === 1 ? 'queda 1 reto' : 'quedan ' + miss.length + ' retos'} por resolver.`, 6000);
      }
      S.flags.codeOk = 1; progress(); save(); sfx.ok(); kpDraw('CÓDIGO CORRECTO');
      return later(800, () => { if (ov === 'keypad') openDecision(); });
    }
    if (kpCode.length < 4) { kpCode += ch; sfx.tick(); kpDraw(); }
  }
  function openDecision() {
    const v = ER.V, box = el(`<div class="decide" role="dialog" aria-label="Decisión final">
      <div class="kicker">Puerta · último paso</div><h3>Una decisión de emprendedor</h3>
      <p>La puerta guarda una pregunta del jurado del Demo Day. Tu hoja de cálculo dice: precio <b>${v.P} €</b>, coste variable <b>${v.V} €</b> y costes fijos <b>${num(v.F)} €</b> al mes. Ahora necesitas <b>${v.N} clientes</b> para no perder dinero.</p>
      <p class="q">Un inversor te financia <b>una sola</b> mejora. ¿Cuál deja tu punto de equilibrio más bajo?</p>
      <div class="opts"></div><div class="ovmsg" role="status" aria-live="polite"></div>
      <details class="dcalc"><summary>Calculadora</summary></details></div>`);
    const opts = box.querySelector('.opts');
    v.invest.forEach((o, i) => { const b = el(`<button><b>${'ABC'[i]}</b><span>${esc(o.text)}</span></button>`); if ((S.flags.investTried || []).includes(i)) b.classList.add('no'); b.onclick = () => choose(i, b); opts.appendChild(b); });
    box.querySelector('.dcalc').appendChild(calcNode());
    openOv('decide', box);
  }
  function choose(i, b) {
    if (S.over) return; const v = ER.V, o = v.invest[i];
    if (i === v.investBest) { S.flags.investOk = 1; save(); return win(); }
    sfx.err(); b.classList.add('no'); S.flags.investTried = [...new Set([...(S.flags.investTried || []), i])]; fail('invest');
    say(`Con la opción ${'ABC'[i]} necesitarías ${o.n} clientes al mes para cubrir costes. Hay otra mejora que deja la cifra más baja: calcula las tres y vuelve a elegir.`, 7000);
  }

  /* ---------- progreso ---------- */
  function solve(k) {
    if (S.solved[k] || S.over) return;   // un temporizador pendiente no resuelve nada con la partida terminada
    S.solved[k] = true; sfx.ok(); progress(); $('progress').textContent = Object.keys(S.solved).length + '/8';
    if (LEARN[k] && !S.learned.includes(k)) S.learned.push(k);
    save(); renderZPanel();
    if (k !== 'door') later(1500, () => { if (!S.over) vicSay('¡Reto superado! Lo aprendido: ' + LEARN[k], [['Seguir', vicHide, 1]]); });
  }
  function collect(id, mesh, msg) { mesh.visible = false; give(id); hover(null); if (msg) say(msg); }

  /* ---------- retos ---------- */
  function setClock() {
    const m = S.clock, a = -(m % 60) / 60 * 2 * PI, b = -(m % 720) / 720 * 2 * PI;
    R.mHand.rotation.z = a; R.hHand.rotation.z = b;
    const h = Math.floor(m / 60) % 12 || 12; $('clockread').textContent = h + ':' + String(m % 60).padStart(2, '0');
  }
  let clockT = 0;
  function clockSet(v) {
    if (S.solved.clock) return; v = ((v % 720) + 720) % 720; if (v === S.clock) return; S.clock = v; sfx.tick(); setClock();
    clearTimeout(clockT); if (S.clock === 655) clockT = setTimeout(() => {
      if (S.clock !== 655 || S.solved.clock) return; solve('clock'); $('clockctrl').classList.add('hidden'); sfx.open();
      tw(1.4, t => R.clockHinge.rotation.y = PI - 1.75 * t, () => { R.items.key.visible = true; say('El reloj gira sobre una bisagra. Detrás hay un hueco… y una llave colgada.'); });
    }, 650);
  }
  const clockStep = d => clockSet(S.clock + d);
  function moveBrick(b, pos, ry, dur) {
    const g = b.g, a = g.position.clone(), r0 = g.rotation.y, lift = .16;
    tw(dur || .45, t => { g.position.lerpVectors(a, pos, t); g.position.y += Math.sin(t * PI) * lift; g.rotation.y = r0 + (ry - r0) * t; }, null, eout);
  }
  const ORDER = ['red', 'yellow', 'green', 'orange', 'blue'];
  const stackPos = i => R.stackBase.clone().add(new THREE.Vector3(0, i * R.BH, 0));
  function restack(instant) {
    for (const n in R.bricks) {
      const b = R.bricks[n], i = S.stack.indexOf(n), pos = i >= 0 ? stackPos(i) : b.home, ry = i >= 0 ? 0 : b.ry;
      if (instant) { b.g.position.copy(pos); b.g.rotation.y = ry; } else if (b.g.position.distanceTo(pos) > .001) moveBrick(b, pos, ry);
    }
  }
  let legoT = 0;
  function brickClick(k) {
    if (S.solved.lego) return; const i = S.stack.indexOf(k);
    if (i >= 0) { S.stack.splice(i, 1); sfx.click(); say('Retiras la pieza ' + BN[k] + '.' + (i < S.stack.length ? ' Las de encima bajan un piso.' : '')); }
    else { if (k === 'blue' && !S.flags.blueOnTable) return; S.stack.push(k); sfx.click(); say('Pieza ' + BN[k] + ' en el piso ' + S.stack.length + ' de 5.'); }
    afterStack();
  }
  function afterStack() {
    restack(); progress(); save(); renderZPanel(); clearTimeout(legoT);
    if (S.stack.length === 5) legoT = later(750, () => {
      if (S.solved.lego || S.stack.length !== 5) return;
      if (S.stack.join() === ORDER.join()) {
        solve('lego'); sfx.open(); R.items.pi_cost.visible = !S.got.pi_cost; R.items.noteMaria.visible = !S.got.noteMaria;
        tw(.9, t => R.legoDrawer.position.z = .141 + .21 * t, () => say('¡Empatizar, definir, idear, prototipar y testear! La caja ha soltado un cajoncito: mira lo que hay dentro.'));
      } else { sfx.err(); fail('lego'); say('La torre se tambalea: no cuenta bien la historia del proceso. No hace falta desmontarla: ' + (TOUCH ? 'toca' : 'haz clic en') + ' una pieza para retirarla o reordénala con las flechas del panel.', 7000); }
    });
  }
  function moveInStack(i, d) { const j = i + d; if (S.solved.lego || j < 0 || j >= S.stack.length) return; [S.stack[i], S.stack[j]] = [S.stack[j], S.stack[i]]; sfx.click(); afterStack(); }
  function paintBtns() { R.cbtns.forEach((b, i) => b.material.color.setHex(R.COLORS[S.colors[i]])); }
  function cbtn(i) {
    if (S.solved.hats) return; S.colors[i] = (S.colors[i] + 1) % 6; paintBtns(); sfx.tick(); save(); renderZPanel();
    const b = R.cbtns[i]; tw(.15, t => b.position.z = .018 - Math.sin(t * PI) * .008);
    if (S.colors.join() === '0,1,2,4') later(350, () => {
      if (S.solved.hats || S.colors.join() !== '0,1,2,4') return; solve('hats'); sfx.open(); R.items.card.visible = !S.got.card; R.items.pi_ing.visible = !S.got.pi_ing;
      tw(1.0, t => R.drawer.position.z = .455 + .34 * t, () => say('Clic. El cajón de María se desliza: dentro hay una tarjeta y un pósit.'));
    });
  }
  function paintDial(i) { R.dials[i].material.map = ER.T.digits[S.dials[i]]; R.dials[i].material.needsUpdate = true; }
  function dial(i, d) {
    if (S.solved.lockerMireia) return; S.dials[i] = (S.dials[i] + (d || 1) + 10) % 10; paintDial(i); sfx.tick(); save(); renderZPanel();
    if (S.dials.join('') === ER.V.dial) later(450, () => {
      if (S.solved.lockerMireia || S.dials.join('') !== ER.V.dial) return; solve('lockerMireia'); sfx.open(); R.items.uv.visible = !S.got.uv;
      tw(1.1, t => R.lockerDoors[3].rotation.y = -1.95 * t, () => say(ER.V.N + ' clientes: el punto de equilibrio. La taquilla de Mireia se abre.'));
    });
  }
  const LNAMES = ['María', 'Mabel', 'Carol', 'Mireia', 'Raquel', 'Ramón'];
  function locker(i) {
    if (i === 3) return enterZone('lockerMireia');
    if (i === 1 && S.solved.lockerMabel) return;
    if (!has('key')) { sfx.err(); return say(i === 1 ? 'La taquilla de Mabel está cerrada con una cerradura de llave pequeña.' : 'La taquilla de ' + LNAMES[i] + ' está cerrada. No parece que te haga falta.'); }
    if (i !== 1) { sfx.err(); fail('lockerMabel'); return say('La llave no entra en la cerradura de la taquilla de ' + LNAMES[i] + '. Su etiqueta dice «Taller 4».'); }
    drop('key'); solve('lockerMabel'); sfx.open(); R.items.brick.visible = !S.got.brick; R.items.pi_met.visible = !S.got.pi_met;
    tw(1.1, t => R.lockerDoors[1].rotation.y = -1.95 * t, () => say('La llave gira. Dentro hay una pieza azul y un pósit rosa.'));
  }
  function placePostit(k, id) {
    if (S.solved.canvas || !ER.BOARD.blocks[k] || !ER.POSTITS[id]) return;
    const prevK = Object.keys(S.placed).find(b => S.placed[b] === id);
    if (prevK === k) return renderCanvasView();
    const occ = S.placed[k];
    if (prevK) delete S.placed[prevK];
    if (occ) { delete S.placed[k]; R.postits[occ].visible = false; give(occ, true); }   // el que ocupaba el bloque vuelve al inventario
    const m = R.postits[id]; S.placed[k] = id; drop(id); m.position.copy(R.slots[k]); m.rotation.z = (Math.random() - .5) * .16; m.visible = true; sfx.pick(); progress();
    tw(.3, t => m.scale.setScalar(.5 + .5 * t), null, eout);
    say('«' + ER.POSTITS[id].text + '» en ' + ER.BOARD.blocks[k].t.toLowerCase() + (occ ? '. El pósit que había vuelve a tu inventario.' : '.'));
    checkCanvas(); save(); renderCanvasView(); renderZPanel();
  }
  function checkCanvas() {
    const P = ER.POSTITS, ids = Object.keys(P), ok = ids.every(id => S.placed[P[id].block] === id);
    if (ok) { solve('canvas'); later(600, () => vicSay('¡Lienzo completo! Clientes, ingresos, costes y métricas, cada cosa en su bloque. Pero el código de la puerta sigue sin aparecer… y aquí hay algo que no se ve a simple vista.')); return; }
    const placedIds = Object.values(S.placed);
    if (ids.every(id => placedIds.includes(id))) {
      const right = ids.filter(id => S.placed[P[id].block] === id).length; fail('canvas');
      later(400, () => say(`Los cuatro pósits están pegados, pero solo ${right} de 4 encajan. Pregúntate de cada uno: ¿a quién vendo?, ¿cómo cobro?, ¿en qué gasto?, ¿qué mido? Puedes recolocarlos sin despegar los demás.`, 8000));
    }
  }
  function blockClick(k) {
    const name = ER.BOARD.blocks[k].t;
    const sel = S.sel && ER.POSTITS[S.sel] ? S.sel : null;
    if (!sel) return say(S.inv.some(i => ER.POSTITS[i]) ? 'Bloque «' + name + '». Selecciona primero un pósit.' : 'Bloque «' + name + '» del Lean Canvas.');
    placePostit(k, sel);
  }
  function unstick(id) {
    for (const k in S.placed) if (S.placed[k] === id) delete S.placed[k];
    R.postits[id].visible = false; give(id); renderCanvasView(); renderZPanel();
  }
  function postitClick(id) {
    if (S.solved.canvas) return say(S.uv ? 'La tinta ultravioleta marca una cifra en cada pósit.' : '«' + ER.POSTITS[id].text + '». Está en su sitio.');
    unstick(id);
  }
  function coffee() {
    S.coffee++; tone(180, 1.2, 'sawtooth', .04, 0, 140); tone(2400, .9, 'sine', .015, .2);
    say(['Te preparas un café. Con cafeína se piensa mejor… aunque la salida no está en la cafetera.', 'Segundo café. Mabel diría que esto no cuenta como descanso del pomodoro.', 'Tercer café. Quizá sea mejor pedirle una pista a Vicenta.'][Math.min(S.coffee - 1, 2)]);
  }

  /* ---------- panel accesible de cada reto (nombres de colores, flechas y botones) ---------- */
  function renderZPanel() {
    const p = $('zpanel'), z = S.zone, s = S.solved;
    const on = S.started && !S.over && !ov && !camBusy && S.endAt && ['lego', 'drawer', 'lockerMireia', 'board', 'clock'].includes(z) && !(z === 'lego' && s.lego) && !(z === 'drawer' && s.hats) && !(z === 'lockerMireia' && s.lockerMireia) && !(z === 'clock' && s.clock);
    p.classList.toggle('hidden', !on); if (!on) { p.innerHTML = ''; return; }
    let h = '';
    if (z === 'lego') {
      h = `<b>Torre</b><small>De abajo arriba. ${tapWord} una pieza de la mesa para apilarla.</small><ol class="zp-stack">` +
        S.stack.map((n, i) => `<li><span class="sw sw-${n}"></span>${i + 1}. ${BN[n]}<button data-a="up" data-i="${i}" aria-label="Subir la pieza ${BN[n]}" ${i === S.stack.length - 1 ? 'disabled' : ''}>▲</button><button data-a="dn" data-i="${i}" aria-label="Bajar la pieza ${BN[n]}" ${i ? '' : 'disabled'}>▼</button><button data-a="rm" data-i="${i}" aria-label="Retirar la pieza ${BN[n]}">✕</button></li>`).reverse().join('') + '</ol>';
      const loose = ORDER.filter(n => !S.stack.includes(n) && (n !== 'blue' || S.flags.blueOnTable));
      if (loose.length && S.stack.length < 5) h += '<div class="zp-loose">' + loose.map(n => `<button data-a="add" data-n="${n}"><span class="sw sw-${n}"></span>${BN[n]}</button>`).join('') + '</div>';
      if (!S.flags.blueOnTable) h += '<small>Falta una pieza en la caja.</small>';
    } else if (z === 'drawer') {
      h = `<b>Botones del cajón</b><small>De izquierda a derecha. Cada pulsación cambia el color.</small><div class="zp-row">` + S.colors.map((c, i) => `<button data-a="cb" data-i="${i}" aria-label="Botón ${i + 1}: ${COLN[c]}. Cambiar color"><span class="sw sw-c${c}"></span>${i + 1}. ${COLN[c]}</button>`).join('') + '</div>';
    } else if (z === 'lockerMireia') {
      h = `<b>Ruedas de la combinación</b><div class="zp-row">` + S.dials.map((d, i) => `<span class="zp-dial"><button data-a="d+" data-i="${i}" aria-label="Rueda ${i + 1}: subir">▲</button><b aria-label="Rueda ${i + 1}: ${d}">${d}</b><button data-a="d-" data-i="${i}" aria-label="Rueda ${i + 1}: bajar">▼</button></span>`).join('') + '</div>';
    } else if (z === 'board') {
      h = `<button data-a="cv" class="pri">Ver el lienzo a pantalla completa</button>` + (has('uv') ? `<button data-a="uv">${S.uv ? 'Apagar' : 'Encender'} la linterna</button>` : '');
    } else if (z === 'clock') {
      h = `<small>Arrastra la aguja larga (minutos) o la corta (horas), o usa los botones de abajo.</small>`;
    }
    p.innerHTML = h; p.dataset.z = z;
  }
  function zpanelClick(e) {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const a = b.dataset.a, i = +b.dataset.i;
    if (a === 'up') moveInStack(i, 1); else if (a === 'dn') moveInStack(i, -1); else if (a === 'rm') brickClick(S.stack[i]); else if (a === 'add') brickClick(b.dataset.n);
    else if (a === 'cb') cbtn(i); else if (a === 'd+') dial(i, 1); else if (a === 'd-') dial(i, -1);
    else if (a === 'cv') { sfx.click(); openCanvasView(); } else if (a === 'uv') toggleUV();
    const f = $('zpanel').querySelector(`[data-a="${a}"][data-i="${b.dataset.i}"]`); if (f && !f.disabled) f.focus();
  }

  /* ---------- acciones por objeto ---------- */
  const PRE = ['window', 'coffee', 'item:pen', 'tv'];   // antes de que empiece el reloj solo se practica
  function act(it) {
    const id = it.id, p = id.split(':');
    if (!S.endAt && !PRE.includes(id)) { sfx.err(); return say(S.tut === 1 ? 'Estás en el tutorial y el reloj aún no corre. Termínalo o sáltalo para empezar a jugar.' : 'Antes de empezar, habla con Vicenta en la pantalla de la pared del fondo.'); }
    switch (p[0]) {
      case 'tv': return enterZone('tv');
      case 'board': case 'lockers': case 'clock': case 'door': case 'shelf': case 'lego': return enterZone(id);
      case 'sideboard': return enterZone('drawer');
      case 'window': tutEvent('examine'); return say('Madrid de noche. Las cuatro torres al fondo… y tú aquí, encerrado con tu pitch.');
      case 'coffee': tutEvent('examine'); return coffee();
      case 'dtposter': return showDoc('dt');
      case 'program': return showDoc('program');
      case 'talks': return showDoc('talks');
      case 'note': return showDoc('mabel');
      case 'legocard': return showDoc('legocard');
      case 'book': return showDoc('b_' + p[1]);
      case 'hats': return say('Seis sombreros: amarillo, negro, azul, blanco, verde y rojo. María Calvo los usó en su taller de creatividad.');
      case 'laptop': sfx.click(); return openLaptop();
      case 'bin': if (S.flags.bin) return say('Solo quedan vasos de café y un borrador de pitch muy mejorable.'); S.flags.bin = 1; R.binPaper.visible = false; give('paper'); return showDoc('bin');
      case 'plant': if (S.flags.plant) return say('Una planta muy bien cuidada. Ya no esconde nada.'); S.flags.plant = 1; R.plantPostit.visible = false; give('pi_seg'); return say('Entre las hojas había un pósit amarillo: «Autónomos y micropymes».');
      case 'blk': return blockClick(p[1]);
      case 'postit': return postitClick(p[1]);
      case 'locker': return locker(+p[1]);
      case 'dial': return dial(+p[1]);
      case 'brick': return brickClick(p[1]);
      case 'cbtn': return cbtn(+p[1]);
      case 'keypad': sfx.click(); return openKeypad();
      case 'doorleaf': sfx.err(); return say('Cerrada. La cerradura la controla el teclado electrónico que hay junto al marco.');
      case 'item': {
        const k = p[1], m = R.items[k];
        if (k === 'pen') { collect(k, m, 'Un bolígrafo. ' + (TOUCH ? 'Tócalo' : 'Haz clic en él') + ' en el inventario para abrir tu cuaderno.'); return tutEvent('pick'); }
        if (k === 'noteMaria') { S.flags.maria = 1; collect(k, m); return showDoc('maria'); }
        const msg = { key: 'Una llave pequeña con una etiqueta: «Taller 4».', brick: 'Una pieza azul. A la caja de la mesa le faltaba una…', uv: 'Una linterna de luz ultravioleta. Enciéndela desde el inventario.', card: 'Una tarjeta de coworker del Coworking EOI. Justo lo que pide la puerta.' }[k];
        return collect(k, m, msg || 'Pósit: «' + ER.POSTITS[k].text + '».');
      }
    }
  }

  /* ---------- cámara y zonas ---------- */
  const ZONEMET = { clock: 'clock', lockers: 'lockerMabel', lockerMireia: 'lockerMireia', lego: 'lego', drawer: 'hats', board: 'canvas', door: 'door' };
  function zoneCam(z) {
    const Zd = ER.zones[z];
    if (Zd.pos) {   // vista fija (torre, cajón): con el móvil en vertical se abre el ángulo y se aleja un poco para que quepa la mesa
      const a = camera.aspect, k = a < 1 ? 1.2 : 1, fov = a < 1 ? Math.min(75, 55 / Math.sqrt(a)) : 55;
      return { pos: Zd.look.clone().lerp(Zd.pos, k), look: Zd.look.clone(), fov };
    }
    const vf = THREE.MathUtils.degToRad(55) / 2, dist = Math.min(6.5, Math.max(Zd.h / 2 / Math.tan(vf), Zd.w / 2 / (Math.tan(vf) * camera.aspect)) * 1.16);
    const pos = Zd.c.clone().addScaledVector(Zd.n, dist); pos.y += Zd.elev || 0; return { pos, look: Zd.c.clone(), fov: 55 };
  }
  const qTmp = new THREE.Object3D();
  function flyTo(pos, look, quat, done, fov = 55) {
    camBusy = true; hover(null); renderZPanel();
    const p0 = camera.position.clone(), q0 = camera.quaternion.clone(), f0 = camera.fov; let q1 = quat;
    if (!q1) { qTmp.position.copy(pos); qTmp.up.set(0, 1, 0); qTmp.lookAt(look); qTmp.rotateY(PI); q1 = qTmp.quaternion.clone(); }
    tw(.95, t => { camera.position.lerpVectors(p0, pos, t); camera.quaternion.slerpQuaternions(q0, q1, t); camera.fov = f0 + (fov - f0) * t; camera.updateProjectionMatrix(); }, () => { camBusy = false; mouseMoved = true; if (done) done(); renderZPanel(); });
  }
  function enterZone(z) {
    if (camBusy || S.over) return; sfx.click(); S.zone = z; zoneCamCur = null; const c = zoneCam(z); par.set(0, 0); vicHide(); vicSync();
    if (ZONEMET[z] && (z !== 'lockers' || has('key') || S.solved.clock)) S.met[ZONEMET[z]] = 1;
    $('back').classList.add('on'); $('clockctrl').classList.toggle('hidden', !(z === 'clock' && !S.solved.clock));
    flyTo(c.pos, c.look, null, () => {
      zoneCamCur = c;
      if (z === 'tv' && S.zone === 'tv') {
        if (!S.endAt) { if (tut) tutEnd(true); else hideTuto(); vicSay('¡Hola! Soy Vicenta, la Mentora Residente. El sistema ha bloqueado la puerta, pero tranquilidad: todo lo que necesitas lo vimos en los talleres. Si te atascas, vuelve a esta pantalla: la orientación es gratis; las pistas y las soluciones cuentan. Tu cuaderno guarda lo que vayas descubriendo. Cuando cierres este mensaje empezará la cuenta atrás de ' + Math.round(LIMIT / 60) + ' minutos.', [['¡Empezar!', () => { startClock(); vicBye(); }, 1]], true); }
        else vicMenu();
      }
      if (z === 'lego' && has('brick')) { drop('brick'); S.flags.blueOnTable = 1; R.bricks.blue.g.visible = true; sfx.pick(); say('Dejas la pieza azul sobre la mesa, con las demás.'); save(); renderZPanel(); }
      if (z === 'board' && S.solved.canvas && S.uv) S.flags.codeSeen = 1;
    }, c.fov);
  }
  function exitZone() {
    if (camBusy || S.zone === 'home') return; const Zd = ER.zones[S.zone];
    if (Zd.parent) return enterZone(Zd.parent);
    if (S.zone === 'tv' && !S.endAt && S.started && !S.over) startClock();   // saltar la bienvenida también arranca el reloj
    vicHide();
    const look = zoneCamCur ? zoneCamCur.look : new THREE.Vector3(0, 1.4, -4); sfx.click();
    const d = look.clone().sub(HOME); yaw = Math.atan2(-d.x, -d.z); pitch = THREE.MathUtils.clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -.45, .35);
    S.zone = 'home'; vicSync(); zoneCamCur = null; $('back').classList.remove('on'); $('clockctrl').classList.add('hidden');
    flyTo(HOME, null, new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')));
  }
  function startClock() {
    if (S.endAt || S.over) return;
    S.endAt = Date.now() + LIMIT * 1000; S.lastProg = Date.now(); S.tut = 2; S.flags.hello = 1; tut = null; hideTuto(); save(); vicSync();
    say('¡Empieza la cuenta atrás! Tienes ' + Math.round(LIMIT / 60) + ' minutos.');
  }

  /* ---------- tutorial interactivo (unos 30 segundos): un paso cada vez, con guía en pantalla ---------- */
  let tut = null;
  const ICO = {
    look: '<svg viewBox="0 0 48 48"><path d="M8 24h32M8 24l6-6M8 24l6 6M40 24l-6-6M40 24l-6 6" stroke="#1f6f5c" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    walk: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="none" stroke="#1f6f5c" stroke-width="3"/><path d="M24 12l-5 7h10zM24 36l-5-7h10z" fill="#1f6f5c"/></svg>',
    examine: '<svg viewBox="0 0 48 48"><circle cx="21" cy="21" r="11" fill="none" stroke="#1f6f5c" stroke-width="3.5"/><path d="M29 29l10 10" stroke="#1f6f5c" stroke-width="4" stroke-linecap="round"/></svg>',
    pick: '<svg viewBox="0 0 48 48"><path d="M12 38l4-10L33 11l6 6-19 19z" fill="#1d2a44"/><path d="M33 11l6 6 3-3-6-6z" fill="#f0564a"/></svg>'
  };
  const TSTEPS = [
    ['look', 'Mira a tu alrededor', TOUCH ? 'Arrastra el dedo por la pantalla, hacia los lados.' : 'Mantén pulsado el ratón y arrástralo hacia los lados.'],
    ['walk', 'Camina', TOUCH ? 'Empuja el joystick de abajo a la izquierda.' : 'Pulsa las flechas o W, A, S, D.'],
    ['examine', 'Examina la ventana', tapWord + ' la ventana que señala el círculo.', 'window', 'Ventana'],
    ['pick', 'Recoge el bolígrafo', tapWord + ' el bolígrafo de la mesa. Irá a tu inventario.', 'item:pen', 'Bolígrafo']
  ];
  function showTuto(html, btns, cls) {
    const t = $('tuto'); t.innerHTML = html; t.className = cls || ''; const row = document.createElement('div'); row.className = 'row';
    (btns || []).forEach(b => { const e = document.createElement('button'); e.textContent = b[0]; if (b[2]) e.className = 'pri'; e.onclick = ev => { ev.stopPropagation(); sfx.click(); b[1](); }; row.appendChild(e); });
    t.appendChild(row); t.classList.remove('hidden'); placeCaption();
  }
  function hideTuto() { $('tuto').classList.add('hidden'); $('joy').classList.remove('tutpulse'); $('tutmark').classList.add('hidden'); placeCaption(); }
  function tutOffer() {
    showTuto(`<b class="tt-title">¿Un tutorial de 30 segundos?</b><span>Aprenderás a mirar, caminar, examinar y recoger, paso a paso. El reloj no corre hasta que termines o lo saltes.</span>`, [['Sí, enséñame', tutStart, 1], ['Saltar', () => tutEnd()]]);
  }
  function tutStart() { S.tut = 1; tut = { done: {}, acc: 0, pos: HOME.clone(), wait: 0 }; if (has('pen')) tut.done.pick = 1; tutShow(); save(); }
  const tutCur = () => tut && !tut.wait ? TSTEPS.find(s => !tut.done[s[0]]) : null;
  function tutShow() {
    const cur = tutCur(); if (!cur) return;
    const i = TSTEPS.indexOf(cur), dots = TSTEPS.map((s, j) => `<i class="${tut.done[s[0]] ? 'ok' : j === i ? 'cur' : ''}"></i>`).join('');
    const bar = cur[0] === 'look' || cur[0] === 'walk' ? '<div class="tt-bar"><i></i></div>' : '';
    showTuto(`<div class="tt-head"><b class="tt-title">Tutorial</b><span class="tt-dots" aria-hidden="true">${dots}</span><span class="tt-n">Paso ${i + 1} de ${TSTEPS.length}</span></div>` +
      `<div class="tt-step"><span class="tt-ico tt-${cur[0]}">${ICO[cur[0]]}</span><div><b>${cur[1]}</b><span>${cur[2]}</span></div></div>${bar}`, [['Saltar tutorial', () => tutEnd()]]);
    $('joy').classList.toggle('tutpulse', cur[0] === 'walk' && TOUCH); tutBar(cur[0] === 'look' ? tut.acc / .8 : 0);
  }
  function tutBar(f) { const b = $('tuto').querySelector('.tt-bar i'); if (b) b.style.width = Math.min(100, f * 100) + '%'; }
  function tutEvent(k, amount) {
    if (!tut || tut.done[k]) return;
    const cur = tutCur();
    if (k === 'look') { tut.acc += amount; if (cur && cur[0] === 'look') tutBar(tut.acc / .8); if (tut.acc < .8) return; }
    tut.done[k] = 1; sfx.ok();
    if (TSTEPS.every(s => tut.done[s[0]])) {
      tut = null; S.tut = 2; save(); $('joy').classList.remove('tutpulse'); $('tutmark').classList.add('hidden');
      return showTuto('<b class="tt-title">¡Tutorial completado!</b><span>El bolígrafo de tu inventario abre tu cuaderno. Ahora habla con Vicenta: cuando cierres su saludo, empieza la cuenta atrás.</span>', [['Ir con Vicenta', () => { hideTuto(); enterZone('tv'); }, 1]], 'good');
    }
    if (!cur || cur[0] !== k) return tutShow();   // hecho antes de tiempo: se marca y se sigue con el paso actual
    tut.wait = 1; $('joy').classList.remove('tutpulse'); $('tutmark').classList.add('hidden');
    const t = $('tuto'); t.classList.add('good'); const st = t.querySelector('.tt-step'); if (st) st.innerHTML = '<span class="tt-ico tt-ok"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#1f6f5c"/><path d="M15 24l6 6 12-12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div><b>¡Bien hecho!</b><span>Vamos con el siguiente paso.</span></div>';
    tutBar(1); later(1100, () => { if (tut) { tut.wait = 0; tutShow(); } });
  }
  function tutEnd(quiet) { tut = null; S.tut = 2; hideTuto(); save(); if (!quiet) later(250, () => enterZone('tv')); }
  // círculo que señala el objeto del paso actual; si no está a la vista, una flecha en el borde indica hacia dónde girar
  const tmV = new THREE.Vector3();
  function updateTutMark() {
    const m = $('tutmark'), cur = tutCur();
    if (cur && cur[0] === 'walk') tutBar(HOME.distanceTo(tut.pos) / .8);
    if (!cur || !cur[3] || ov || camBusy || S.zone !== 'home') { m.classList.add('hidden'); return; }
    const o = ER.clickables.find(c => c.userData.it && c.userData.it.id === cur[3]); if (!o) { m.classList.add('hidden'); return; }
    if (!o.userData.mc) { box3.setFromObject(o); o.userData.mc = o.worldToLocal(box3.getCenter(new THREE.Vector3())); }
    tmV.copy(o.userData.mc); o.localToWorld(tmV); tmV.project(camera);
    let x = tmV.x, y = tmV.y; const behind = tmV.z > 1; if (behind) { x = -x; y = -y; }
    const out = behind || Math.abs(x) > .9 || Math.abs(y) > .85;
    if (behind) { x = x < 0 ? -.86 : .86; y = 0; }   // detrás: la flecha va al lado y apunta a girar, no a mirar abajo
    else if (out) { const k = Math.max(Math.abs(x) / .86, Math.abs(y) / .7, 1e-6); x /= k; y /= k; }
    const px = (x + 1) / 2 * innerWidth, py = (1 - y) / 2 * innerHeight;
    m.classList.remove('hidden'); m.classList.toggle('out', out); m.classList.toggle('left', px < innerWidth / 2);
    m.style.transform = `translate(${px}px,${py}px)`;
    m.querySelector('b').textContent = out ? 'Gira hacia aquí' : cur[4];
    m.querySelector('i').style.transform = out ? `rotate(${Math.atan2(-y, x)}rad)` : '';
  }

  /* ---------- señales en los objetos cercanos (sin revelar su contenido) ---------- */
  let marksOn = true; try { marksOn = localStorage.getItem('er_marks') !== '0'; } catch (e) { }
  const markEls = [], box3 = new THREE.Box3(), mV = new THREE.Vector3();
  function updateMarks() {
    let n = 0;
    if (marksOn && S.started && !S.over && !ov && !camBusy && S.zone !== 'tv') {
      for (const o of ER.clickables) {
        const it = o.userData.it; if (it.zone !== S.zone || it.id.startsWith('blk:') || !visibleChain(o)) continue;
        if (!o.userData.mc) { box3.setFromObject(o); o.userData.mc = o.worldToLocal(box3.getCenter(new THREE.Vector3())); }
        mV.copy(o.userData.mc); o.localToWorld(mV);
        if (S.zone === 'home' && mV.distanceTo(camera.position) > 3.6) continue;
        mV.project(camera); if (mV.z > 1 || Math.abs(mV.x) > .94 || Math.abs(mV.y) > .9) continue;
        const e = markEls[n] || (markEls[n] = $('marks').appendChild(document.createElement('i')));
        e.style.transform = `translate(${(mV.x + 1) / 2 * innerWidth}px,${(1 - mV.y) / 2 * innerHeight}px)`; e.style.display = ''; e.classList.toggle('hot', hoverIt === it); n++;
      }
    }
    for (let i = n; i < markEls.length; i++) markEls[i].style.display = 'none';
  }

  /* ---------- selección con el ratón o el dedo ---------- */
  function pick() {
    if (ov || camBusy || !S.started || S.over) return null;
    ray.setFromCamera(mouse, camera);
    for (const h of ray.intersectObjects(ER.clickables, true)) {
      if (!visibleChain(h.object)) continue; let o = h.object;
      while (o) { const it = o.userData.it; if (it && it.zone === S.zone) return it; o = o.parent; }
    }
    return null;
  }
  function hover(it) {
    if (it === hoverIt) return; hoverIt = it; const cv = $('gl'), tt = $('tooltip');
    cv.classList.toggle('hot', !!it); outline.selectedObjects = it ? [it.obj] : [];
    if (it) { tt.textContent = it.label; tt.style.opacity = 1; } else tt.style.opacity = 0;
  }
  // arrastrar las agujas del reloj
  const cV = new THREE.Vector3(), eV = new THREE.Vector3();
  function clockGeom(e) {
    R.clockCK.getWorldPosition(cV).project(camera); R.clockCK.localToWorld(eV.set(.297, 0, 0)).project(camera);
    const cx = (cV.x + 1) / 2 * innerWidth, cy = (1 - cV.y) / 2 * innerHeight, rpx = Math.hypot((eV.x + 1) / 2 * innerWidth - cx, (1 - eV.y) / 2 * innerHeight - cy);
    const dx = e.clientX - cx, dy = e.clientY - cy; return { a: (Math.atan2(dx, -dy) + 2 * PI) % (2 * PI), r: Math.hypot(dx, dy) / rpx };
  }
  function clockDragTo(e, mode) {
    const g = clockGeom(e), cur = S.clock, cm = cur % 60;
    if (mode === 'min') {
      const m = Math.round(g.a / (2 * PI) * 12) % 12 * 5; let h = Math.floor(cur / 60);
      if (cm >= 45 && m <= 10) h++; else if (cm <= 10 && m >= 45) h--; clockSet(h * 60 + m);
    } else { const h = ((Math.round(g.a / (2 * PI) * 12 - cm / 60) % 12) + 12) % 12; clockSet(h * 60 + cm); }
  }
  function bindInput() {
    const cv = $('gl'); let down = null, moved = 0, pinch = 0, cdrag = null; const pts = new Map();
    const pdist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    const setM = e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight) * 2 + 1; mouseMoved = true; const tt = $('tooltip'); tt.style.left = Math.min(e.clientX + 16, innerWidth - 240) + 'px'; tt.style.top = e.clientY + 18 + 'px'; };
    cv.addEventListener('pointerdown', e => {
      if (e.button !== 0) return; lastPT = e.pointerType; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (x) { }
      if (pts.size === 1 && S.zone === 'clock' && !S.solved.clock && !camBusy && !ov && S.endAt && !S.over) {
        setM(e); ray.setFromCamera(mouse, camera);
        if (ray.intersectObject(R.clockFace, false).length) { cdrag = { id: e.pointerId, mode: clockGeom(e).r < .6 ? 'hour' : 'min' }; clockDragTo(e, cdrag.mode); return; }
      }
      if (pts.size === 1) { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = 0; if (e.pointerType !== 'mouse') setM(e); }
      else { moved = 999; pinch = pdist(); }   // dos dedos: pellizco, nunca un toque
    });
    cv.addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (cdrag && e.pointerId === cdrag.id) return clockDragTo(e, cdrag.mode);
      if (pts.size >= 2) {
        const d = pdist();
        if (pinch && S.zone === 'home' && !camBusy) { camera.fov = THREE.MathUtils.clamp(camera.fov * pinch / d, 32, 60); camera.updateProjectionMatrix(); }
        pinch = d; return;
      }
      setM(e);
      if (down && e.pointerId === down.id) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y, k = e.pointerType === 'mouse' ? .0034 : .0052; moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
        if (moved > (e.pointerType === 'mouse' ? 6 : 10) && S.zone === 'home' && !camBusy && S.started) { cv.classList.add('drag'); yaw += dx * k; pitch = THREE.MathUtils.clamp(pitch + dy * k, -1.0, .75); hover(null); tutEvent('look', Math.abs(dx * k) + Math.abs(dy * k)); }
      }
    });
    const up = (e, cancel) => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
      if (cdrag && e.pointerId === cdrag.id) { cdrag = null; save(); return; }
      if (!down || e.pointerId !== down.id) return;
      cv.classList.remove('drag'); down = null; if (cancel) return; setM(e);
      if (moved <= (e.pointerType === 'mouse' ? 6 : 10)) { const it = pick(); if (it) act(it); }
    };
    cv.addEventListener('pointerup', e => up(e));
    cv.addEventListener('pointercancel', e => up(e, true));
    // clic derecho = Volver; en táctil la pulsación larga también lanza este evento y no debe salir del reto
    cv.addEventListener('contextmenu', e => { e.preventDefault(); if (lastPT === 'mouse' && !TOUCH) exitZone(); });
    // joystick táctil: arriba y abajo avanzan y retroceden, a los lados giras
    const jz = $('joy'), jk = $('joyknob'); let jid = null;
    const jset = e => {
      const r = jz.getBoundingClientRect(), M = r.width * .3; let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      const l = Math.hypot(dx, dy); if (l > M) { dx *= M / l; dy *= M / l; }
      jk.style.transform = `translate(${dx}px,${dy}px)`; joy.x = dx / M; joy.y = -dy / M;
    };
    const jend = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; jk.style.transform = ''; jz.classList.remove('act'); };
    jz.addEventListener('pointerdown', e => { e.preventDefault(); jid = e.pointerId; try { jz.setPointerCapture(e.pointerId); } catch (x) { } jz.classList.add('act'); jset(e); });
    jz.addEventListener('pointermove', e => { if (e.pointerId === jid) jset(e); });
    jz.addEventListener('pointerup', jend); jz.addEventListener('pointercancel', jend);
    cv.addEventListener('wheel', e => { if (S.zone !== 'home' || camBusy) return; camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * .03, 32, 60); camera.updateProjectionMatrix(); }, { passive: true });
    addEventListener('keydown', e => {
      const typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      if (MOVE.includes(e.code) && !ov && S.started && !S.over && !typing) { keys[e.code] = true; e.preventDefault(); return; }
      if (e.key === 'Escape') { if (ov) closeOv(); else exitZone(); return; }
      if (typing) return;
      const calc = ov && document.querySelector('#ovbox .calc');
      if (calc && calc.offsetParent) { const m = { '*': '×', '/': '÷', '-': '−', 'Enter': '=', '=': '=', 'Backspace': '⌫', ',': '.', 'Delete': 'C' }[e.key] || (/^[0-9.+()]$/.test(e.key) ? e.key : null); if (m) { e.preventDefault(); calc._press(m); } return; }
      if (ov === 'laptop' && !S.solved.laptop) { const k = e.key.toUpperCase(); if (/^[A-ZÑ]$/.test(k)) ltKey(k); else if (e.key === 'Backspace') ltKey('⌫'); }
      if (ov === 'keypad') { if (/^[0-9]$/.test(e.key)) kpKey(e.key); else if (e.key === 'Enter') kpKey('✓'); else if (e.key === 'Backspace') kpKey('C'); }
    });
    addEventListener('keyup', e => { delete keys[e.code]; });
    addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
    $('back').onclick = exitZone;
    $('vicbtn').onclick = () => { sfx.click(); vicMenu(); };
    $('zpanel').addEventListener('click', zpanelClick);
    $('overlay').addEventListener('click', e => {
      // en táctil, tocar el documento lo amplía (y se desplaza con el dedo); se cierra con la X o tocando fuera
      if (ov === 'doc' && TOUCH && e.target.tagName === 'CANVAS') { $('ovbox').classList.toggle('zoom'); return; }
      if (e.target === $('overlay') || e.target === $('ovclose') || (ov === 'doc' && !TOUCH)) closeOv();
    });
    document.querySelectorAll('#clockctrl button').forEach(b => b.onclick = () => clockStep(+b.dataset.d));
    $('btn-sound').onclick = () => { muted = !muted; if (master) master.gain.value = muted ? 0 : .5; $('btn-sound').classList.toggle('off', muted); };
    if (!document.fullscreenEnabled) $('btn-full').classList.add('hidden');   // p. ej. Safari en iPhone
    $('btn-full').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { }); };
    $('btn-notes').onclick = () => { if (S.started && !S.over) openNotebook(); };
    $('btn-help').onclick = openHelp;
    $('again').onclick = () => { S.name = ''; clearSave(); location.reload(); };   // sin nombre, el guardado al salir no la recrea
    addEventListener('resize', resize); addEventListener('resize', placeCaption);
    addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  }
  function openHelp() {
    const h = el(`<div class="help"><h3>Cómo se juega</h3><ul>
      ${TOUCH ? `<li><b>Arrastra el dedo</b> para mirar la sala. <b>Pellizca</b> con dos dedos para acercar la vista.</li><li>Con el <b>joystick</b> de abajo a la izquierda caminas: arriba y abajo avanzan y retroceden, a los lados giras.</li><li><b>Toca</b> un objeto para acercarte o usarlo. <b>Volver</b> te devuelve a donde estabas.</li><li>Se juega mejor con el móvil en <b>horizontal</b>.</li>`
      : `<li><b>Arrastra</b> para mirar la sala. La <b>rueda</b> acerca la vista.</li><li>Con las <b>flechas</b> (o W, A, S, D) caminas: ↑ y ↓ avanzan y retroceden, ← y → giran.</li><li><b>Clic</b> en un objeto resaltado para acercarte o usarlo. <b>Volver</b> (o clic derecho, o Escape) te devuelve a donde estabas.</li>`}
      <li>Tienes <b>${Math.round(LIMIT / 60)} minutos</b>. La partida se guarda sola; el reloj sigue corriendo aunque cierres la pestaña.</li>
      <li>Los objetos que recoges van al <b>inventario</b>. El <b>cuaderno</b> guarda documentos, pistas, avances, tus apuntes y una calculadora.</li>
      <li><b>Vicenta</b> está en la pantalla de la pared. La <b>orientación</b> es gratis; cada <b>pista</b> suma 1 ayuda y cada <b>solución</b>, 2. Repasar lo ya visto no cuenta. Menos ayudas y menos tiempo, más estrellas.</li>
      <li>En los retos con colores, el panel de la izquierda dice el nombre de cada color.</li></ul>
      <label class="hl-opt"><input type="checkbox" ${marksOn ? 'checked' : ''}> Señalar los objetos con los que se puede interactuar</label></div>`);
    h.querySelector('input').onchange = e => { marksOn = e.target.checked; try { localStorage.setItem('er_marks', marksOn ? '1' : '0'); } catch (x) { } };
    openOv('help', h);
  }
  function resize() {
    const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); composer.setSize(w, h);
    if (S.zone !== 'home' && zoneCamCur && !camBusy) { zoneCamCur = zoneCam(S.zone); camera.position.copy(zoneCamCur.pos); camera.fov = zoneCamCur.fov; camera.updateProjectionMatrix(); }
  }

  /* ---------- final ---------- */
  const canWin = () => CH7.every(k => S.solved[k]) && S.cardIn && !!S.flags.codeOk && !!S.flags.investOk && !!S.endAt && Date.now() < S.endAt;
  const elapsed = () => Math.max(1, Math.min(LIMIT, Math.round((Date.now() - (S.endAt - LIMIT * 1000)) / 1000)));
  let recording = null;
  function finish(won) {   // registra el resultado una sola vez por partida
    if (S.over) return false; S.over = true;
    const secs = won ? elapsed() : null, c = cost(), stars = won ? (c <= 1 && secs < 1800 ? 3 : c <= 5 ? 2 : 1) : 0;
    S.result = { won, secs, stars, cost: c, hints: S.hints, sols: S.sols, posted: false, at: Date.now() };
    if (won) S.solved.door = true;
    save(); recording = record(); return true;
  }
  function win() {
    if (S.over || !canWin()) return;
    finish(true); closeOv(); vicSync(); vicHide(); hover(null); sfx.win(); $('progress').textContent = '8/8';
    if (S.uv) toggleUV();
    R.corridor.visible = true;
    tw(2.6, t => { R.doorPivot.rotation.y = 1.4 * t; R.corrLight.intensity = 90 * t; });
    later(1500, () => $('fade').classList.add('on'));
    later(3400, () => { showEnd(); $('fade').classList.remove('on'); });
  }
  function timeout() {
    if (!finish(false)) return; closeOv(); vicSync(); vicHide(); hover(null); sfx.err(); if (S.uv) toggleUV();
    later(700, showEnd);
  }
  function showEnd() {
    const r = S.result; if (!r) return;
    $('intro').classList.add('hidden'); $('hud').classList.add('hidden'); $('end').classList.remove('hidden'); hideTuto();
    $('endhints').textContent = r.cost + (r.cost ? ` (${r.hints} ${r.hints === 1 ? 'pista' : 'pistas'}, ${r.sols} ${r.sols === 1 ? 'solución' : 'soluciones'})` : '');
    ER.drawVicenta($('endavatar').getContext('2d'), 0, 0, 160, {});
    if (r.won) {
      $('endkicker').textContent = '¡Has salido!'; $('endtitle').innerHTML = 'Listo para el <em>Demo Day</em>';
      $('endtime').textContent = fmt(r.secs); $('endrank').textContent = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
      $('endmsg').textContent = '«' + ['Has salido, que no es poco. Mañana, en el Demo Day, confía en lo que has aprendido: sabes más de lo que crees.', 'Muy bien resuelto. Gestionas el tiempo, ordenas las ideas y haces números: tu proyecto está en buenas manos.', '¡Impecable! Ni Mabel habría gestionado mejor el tiempo. Mañana el Demo Day es tuyo.'][r.stars - 1] + '» — Vicenta';
    } else {
      $('endkicker').textContent = 'Se acabó el tiempo'; $('endtitle').innerHTML = 'La sala sigue <em>cerrada</em>';
      $('endtime').textContent = fmt(LIMIT); $('endrank').textContent = '☆☆☆';
      $('endmsg').textContent = '«Se acabó el tiempo y la puerta no se ha abierto. No pasa nada: ya conoces la sala. Vuelve a intentarlo: seguro que la próxima vez sales a tiempo.» — Vicenta';
    }
    lbRender({ id: S.id, sent: recording || record() });
  }

  /* ---------- clasificación (compartida vía Supabase si está configurada en config.js; si no, la de este navegador) ---------- */
  const LB = window.ER_LEADERBOARD || {}, lbUrl = String(LB.url || '').replace(/\/+$/, '') + '/rest/v1/scores';
  let dbgUsed = false;
  const remoteOn = () => !!(LB.url && LB.key) && !TEST && !S.debug && !dbgUsed;   // las partidas de prueba nunca van a la clasificación común
  const lbHead = { apikey: LB.key, Authorization: 'Bearer ' + LB.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
  const lbValid = a => Array.isArray(a) ? a.filter(e => e && typeof e.name === 'string' && (e.secs === null || Number.isFinite(e.secs))) : [];   // secs null = no superado
  const lbKey = () => TEST || S.debug || dbgUsed ? 'er_leaderboard_prueba' : LBKEY;   // las partidas depuradas tampoco entran en la tabla local real
  function lbLoad() { try { return lbValid(JSON.parse(localStorage.getItem(lbKey()))); } catch (e) { return []; } }
  const lbFetch = (opts) => fetch(lbUrl + (opts ? '' : '?select=id,name,secs&order=secs.asc&limit=5000'), Object.assign({ headers: lbHead, cache: 'no-store' }, opts));
  // guarda el resultado en este navegador y, si hay clasificación compartida, también en ella; el id de la partida evita duplicados
  function record() {
    const r = S.result; if (!r) return Promise.resolve(false);
    const row = { id: S.id, name: S.name, secs: r.secs }, a = lbLoad();
    if (!a.some(x => x.id === row.id)) { a.push(row); try { localStorage.setItem(lbKey(), JSON.stringify(a)); } catch (e) { } }
    if (!remoteOn() || r.posted) return Promise.resolve(true);
    return lbFetch({ method: 'POST', body: JSON.stringify(row), keepalive: true }).then(res => { if (res.ok || res.status === 409) { r.posted = true; save(); return true; } throw new Error('HTTP ' + res.status); })
      .catch(e => { console.warn('Clasificación: no se pudo enviar el tiempo', e); return false; });
  }
  async function lbRender(mine) {
    const body = $('lbbody'), note = $('lbnote'), msg = t => body.innerHTML = '<tr><td colspan="3" class="empty">' + t + '</td></tr>';
    let rows = null; note.textContent = TEST || S.debug || dbgUsed ? 'Partida de prueba: el resultado solo se guarda en una clasificación simulada de este navegador.' : '';
    if (remoteOn()) {
      msg('Cargando la clasificación…');
      try { if (mine) await mine.sent; const res = await lbFetch(); if (!res.ok) throw new Error('HTTP ' + res.status); rows = lbValid(await res.json()); if (mine && !rows.some(r => r.id === mine.id)) throw new Error('sin fila propia'); }
      catch (e) { console.warn('Clasificación: no se pudo cargar', e); rows = null; note.textContent = 'No se ha podido conectar con la clasificación común. Se muestran solo las partidas de este navegador.'; }
    }
    const T = r => r.secs === null ? Infinity : r.secs;   // los no superados van al final
    rows = (rows || lbLoad()).sort((a, b) => T(a) - T(b) || a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })); body.innerHTML = '';
    if (!rows.length) return msg('Todavía no ha jugado nadie.');
    let pos = 0, me = null;
    rows.forEach((r, i) => {
      if (!i || T(r) !== T(rows[i - 1])) pos = i + 1;   // mismo tiempo = misma posición
      const tr = document.createElement('tr'); [r.secs === null ? '–' : pos + '.º', r.name, r.secs === null ? 'No superado' : fmt(r.secs)].forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
      if (mine && r.id === mine.id) { tr.className = 'me'; me = tr; } body.appendChild(tr);
    });
    if (me) me.scrollIntoView({ block: 'center' });
  }

  /* ---------- guardado automático en el navegador ---------- */
  function save() {
    if (!S.name) return;
    try {   // otra pestaña ya terminó esta misma partida: no se reabre
      const prev = JSON.parse(localStorage.getItem(SAVEKEY));
      if (prev && prev.id === S.id && prev.over && !S.over) { S.name = ''; location.reload(); return; }
    } catch (e) { }
    try { const o = { savedAt: Date.now() }; for (const k in S) if (!NOSAVE.has(k)) o[k] = S[k]; localStorage.setItem(SAVEKEY, JSON.stringify(o)); } catch (e) { }
  }
  function loadSave() {
    try {
      const o = JSON.parse(localStorage.getItem(SAVEKEY)), base = fresh();
      if (!o || o.v !== 1 || typeof o.name !== 'string' || !o.name || typeof o.id !== 'string') return null;
      for (const k in base) if (k in o && typeof o[k] !== typeof base[k] && base[k] !== null && o[k] !== null) return null;   // tipos inesperados: se ignora
      for (const k in base) if (Array.isArray(base[k]) && k in o && !Array.isArray(o[k])) return null;
      if (o.stack) o.stack = o.stack.filter(n => n in BN);
      if (o.dials) o.dials = o.dials.map(d => (+d | 0) % 10);
      if (o.helpLog) o.helpLog = o.helpLog.filter(h => Array.isArray(h) && h[0] in TNAME && [0, 1, 2].includes(h[1]));
      return o;
    } catch (e) { return null; }
  }
  function clearSave() { try { localStorage.removeItem(SAVEKEY); } catch (e) { } }
  const REVEAL = { key: 'clock', brick: 'lockerMabel', pi_met: 'lockerMabel', uv: 'lockerMireia', pi_cost: 'lego', noteMaria: 'lego', card: 'hats', pi_ing: 'hats' };
  // deja la sala exactamente como dice el estado, sin animaciones (al cargar, continuar o empezar de nuevo)
  function applyState() {
    tweens.length = 0; clearTimeout(clockT); clearTimeout(legoT);
    S.zone = 'home'; S.sel = null; S.uv = false; S.uvK = 0; applyDim(); $('uvvig').classList.remove('on');
    const s = S.solved;
    setClock(); R.clockHinge.rotation.y = s.clock ? PI - 1.75 : PI;
    for (const k in R.items) R.items[k].visible = (k === 'pen' || s[REVEAL[k]]) && !S.got[k];
    R.lockerDoors[1].rotation.y = s.lockerMabel ? -1.95 : 0; R.lockerDoors[3].rotation.y = s.lockerMireia ? -1.95 : 0;
    R.legoDrawer.position.z = s.lego ? .141 + .21 : .141; R.drawer.position.z = s.hats ? .455 + .34 : .455;
    ER.drawLaptop(!!s.laptop);
    R.bricks.blue.g.visible = !!S.flags.blueOnTable; restack(true);
    paintBtns(); R.dials.forEach((d, i) => paintDial(i));
    R.plantPostit.visible = !S.flags.plant; R.binPaper.visible = !S.flags.bin;
    for (const k in R.postits) { R.postits[k].visible = false; R.postits[k].scale.setScalar(1); R.postits[k].userData.it.label = ER.POSTITS[k].name + ': «' + ER.POSTITS[k].text + '»'; }
    for (const b in S.placed) { const m = R.postits[S.placed[b]]; if (m && R.slots[b]) { m.position.copy(R.slots[b]); m.visible = true; } }
    R.doorPivot.rotation.y = 0; R.corridor.visible = false; R.corrLight.intensity = 0;
    $('progress').textContent = Object.keys(s).length + '/8'; updHelp(); renderInv();
    $('timer').textContent = fmt(S.endAt ? Math.max(0, Math.ceil((S.endAt - Date.now()) / 1000)) : LIMIT);
  }
  function newGame() {   // estado limpio con una variante nueva
    Object.assign(S, fresh()); S.seed = newSeed(); ER.setVariant(ER.makeVariant(S.seed)); applyState();
  }

  /* ---------- caminar por la sala ---------- */
  const MOVE = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
  // muebles que no se pueden atravesar: [x0, x1, z0, z1], ya con el margen del jugador
  const BLOCKS = [[-2, 2, -1.9, .1], [-5.5, -4.7, -3.95, -1.75], [-5.5, -4.6, 0, 2.7], [-5.35, -2.45, 3.2, 4.5], [4.8, 5.5, 1.2, 3.8], [4.7, 5.5, -2.95, -.25], [4.1, 5.5, -4.5, -3.1]];
  const free = (x, z) => Math.abs(x) <= 5.1 && Math.abs(z) <= 4.1 && !BLOCKS.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3]);
  function walk(dt) {
    const jx = Math.abs(joy.x) > .18 ? joy.x : 0, jy = Math.abs(joy.y) > .18 ? joy.y : 0;
    const f = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0) + jy, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), r = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0) - jx * .85;
    if (!f && !s && !r) return; yaw += r * 1.7 * dt; mouseMoved = true; if (r) tutEvent('look', Math.abs(r * 1.7 * dt));
    if (!f && !s) return;
    const n = Math.hypot(f, s), sn = Math.sin(yaw), cs = Math.cos(yaw), k = 2.3 * dt * Math.min(1, n) / n, dx = (-sn * f + cs * s) * k, dz = (-cs * f - sn * s) * k;
    if (free(HOME.x + dx, HOME.z)) HOME.x += dx; if (free(HOME.x, HOME.z + dz)) HOME.z += dz;
    if (tut && !tut.done.walk && HOME.distanceTo(tut.pos) > .8) tutEvent('walk');
  }
  const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');

  /* ---------- bucle ---------- */
  const tmpV = new THREE.Vector3(), tmpD = new THREE.Vector3(), tmpR = new THREE.Vector3(), clock = new THREE.Clock();
  let blinkAt = 3, tvState = '', lastLeft = -1, joyOn = false, lastSave = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .05), now = performance.now();
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t += dt; const k = Math.min(1, w.t / w.dur); w.fn(w.ease(k)); if (k >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } }
    if (!camBusy) {
      if (S.zone === 'home') { if (!S.started) yaw += dt * .06; else if (!ov && !S.over) walk(dt); camera.position.copy(HOME); camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
      else if (zoneCamCur) {
        par.x += (mouse.x - par.x) * .06; par.y += (mouse.y - par.y) * .06;
        const d = zoneCamCur.pos.distanceTo(zoneCamCur.look) * .05; tmpD.copy(zoneCamCur.look).sub(zoneCamCur.pos).normalize(); tmpR.crossVectors(tmpD, camera.up).normalize();
        camera.position.copy(zoneCamCur.pos); tmpV.copy(zoneCamCur.look).addScaledVector(tmpR, par.x * d); tmpV.y += par.y * d * .6; camera.lookAt(tmpV);
      }
    }
    if (mouseMoved && !camBusy) { mouseMoved = false; hover(pick()); }
    if (TOUCH) { const jv = S.started && !S.over && S.zone === 'home' && !ov && !camBusy; if (jv !== joyOn) { joyOn = jv; $('joy').classList.toggle('on', jv); if (!jv) { joy.x = joy.y = 0; $('joyknob').style.transform = ''; } } }
    camera.updateMatrixWorld(); updateMarks(); updateTutMark();
    // luz ultravioleta
    if (S.uvK > .01) {
      ray.setFromCamera(mouse, camera); tmpD.copy(ray.ray.direction); uvSpot.position.copy(camera.position); uvSpot.target.position.copy(camera.position).addScaledVector(tmpD, 4);
      for (const m of ER.uvMeshes) {
        m.visible = true; m.getWorldPosition(tmpV).sub(camera.position).normalize(); const ang = Math.acos(THREE.MathUtils.clamp(tmpV.dot(tmpD), -1, 1)), c = m.userData.cone;
        m.material.opacity = S.uvK * (1 - THREE.MathUtils.smoothstep(ang, c * .55, c));
      }
      if (S.zone === 'board' && S.solved.canvas) S.flags.codeSeen = 1;
    } else for (const m of ER.uvMeshes) m.visible = false;
    // Vicenta en la pantalla
    const t = now / 1000; let st = now < talkUntil ? (Math.floor(now / 160) % 2 ? 'talk' : '') : '';
    if (t > blinkAt) { st += 'blink'; if (t > blinkAt + .14) blinkAt = t + 2.5 + Math.random() * 3; }
    if (st !== tvState) { tvState = st; ER.drawTV({ blink: st.includes('blink'), talk: st.includes('talk') }); }
    // cuenta atrás con hora absoluta: cerrar la pestaña no la detiene
    if (S.started && !S.over) {
      const left = S.endAt ? Math.max(0, Math.ceil((S.endAt - Date.now()) / 1000)) : LIMIT;
      if (left !== lastLeft) {
        lastLeft = left; $('timer').textContent = fmt(left); $('timerbox').classList.toggle('low', !!S.endAt && left <= 300);
        if (S.endAt) {
          if (left <= 300 && left > 60 && !S.flags.warn5 && LIMIT > 300) { S.flags.warn5 = 1; say('Quedan cinco minutos.'); vicSay('Quedan cinco minutos. Si estás atascado, pídeme ayuda: ahora no es momento de orgullos.', [['Pedir ayuda', vicMenu, 1], ['Sigo yo', vicHide]], true); }
          if (left <= 60 && left > 0 && !S.flags.warn1) { S.flags.warn1 = 1; say('Vicenta, desde la pantalla: «¡Último minuto! Tarjeta, código y a la puerta.»'); }
          if (!left) timeout(); else if (left % 5 === 0) nudge();
        }
      }
      if (now - lastSave > 3000) { lastSave = now; save(); }
    }
    composer.render();
  }

  /* ---------- arranque ---------- */
  ER.boot = async function () {
    try { await Promise.race([Promise.all(['700 20px Outfit', '800 20px Outfit', '400 20px Outfit', '500 20px Caveat', '700 20px Caveat'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 3500))]); } catch (e) { }
    // la variante sale de la partida guardada (si la hay) para que las cifras coincidan al continuar
    const saved = loadSave(); S.seed = saved ? saved.seed : newSeed(); ER.setVariant(ER.makeVariant(S.seed));
    const cv = $('gl');
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    const DPR = Math.min(devicePixelRatio, TOUCH ? 1.5 : 2);   // en móvil, menos píxeles: más fluido y menos batería
    renderer.setPixelRatio(DPR); renderer.setSize(innerWidth, innerHeight, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x07090f);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new ADDONS.RoomEnvironment(), .04).texture; scene.environmentIntensity = envBase;
    camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .05, 60); camera.position.copy(HOME); scene.add(camera);
    ER.makeTextures(); ER.buildWorld(scene); R = ER.refs;
    uvSpot = new THREE.SpotLight(0x8a4dff, 0, 14, .24, .85, 1.0); scene.add(uvSpot); scene.add(uvSpot.target);
    const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: TOUCH ? 2 : 4 });
    composer = new ADDONS.EffectComposer(renderer, rt); composer.setPixelRatio(DPR); composer.setSize(innerWidth, innerHeight);
    composer.addPass(new ADDONS.RenderPass(scene, camera));
    outline = new ADDONS.OutlinePass(new THREE.Vector2(innerWidth, innerHeight), scene, camera); outline.edgeStrength = 3.2; outline.edgeGlow = .5; outline.edgeThickness = 1.6;
    outline.visibleEdgeColor.set(0xffffff); outline.hiddenEdgeColor.set(0x19c3b1); composer.addPass(outline);
    composer.addPass(new ADDONS.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .28, .6, 1.0));
    composer.addPass(new ADDONS.OutputPass());
    applyState(); bindInput();
    ER.drawVicenta($('vicavatar').getContext('2d'), 0, 0, 160, {});
    // herramientas de depuración: usarlas marca la partida como de prueba (nunca entra en la clasificación común)
    const dbg = { scene, camera, renderer, act, win, finish, HOME, enterZone, exitZone, give, S, look: (y, p) => { yaw = y; pitch = p; }, flush: () => { let n = 0; while (tweens.length && n++ < 50) { const w = tweens.shift(); w.fn(1); if (w.done) w.done(); } } };
    Object.defineProperty(ER, 'dbg', { configurable: true, get() { dbgUsed = S.debug = true; save(); return dbg; } });
    // sonda de solo lectura para las pruebas automáticas: dónde está un objeto en pantalla y una copia del estado
    ER.probe = {
      screen(id) { const o = ER.clickables.find(c => c.userData.it.id === id); if (!o || !visibleChain(o)) return null; if (!o.userData.mc) { box3.setFromObject(o); o.userData.mc = o.worldToLocal(box3.getCenter(new THREE.Vector3())); } const v = o.localToWorld(o.userData.mc.clone()).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, front: v.z < 1 }; },
      clockScreen(h, m) { R.clockCK.getWorldPosition(cV).project(camera); R.clockCK.localToWorld(eV.set(.297, 0, 0)).project(camera); const cx = (cV.x + 1) / 2 * innerWidth, cy = (1 - cV.y) / 2 * innerHeight, r = Math.hypot((eV.x + 1) / 2 * innerWidth - cx, (1 - eV.y) / 2 * innerHeight - cy); const a = h === null ? m / 60 * 2 * PI : ((h % 12) + (m || 0) / 60) / 12 * 2 * PI, k = h === null ? .85 : .3; return { cx, cy, x: cx + Math.sin(a) * r * k, y: cy - Math.cos(a) * r * k }; },
      pos: () => ({ x: HOME.x, z: HOME.z, yaw, pitch }), state: () => JSON.parse(JSON.stringify(S)), busy: () => camBusy || tweens.length > 0, zone: () => S.zone, ov: () => ov, V: () => JSON.parse(JSON.stringify(ER.V)), test: TEST, limit: LIMIT
    };
    frame();
    setupIntro(saved);
  };

  /* ---------- portada: nueva partida o continuar la guardada ---------- */
  function setupIntro(saved) {
    const sb = $('start'), pn = $('playername'), pbox = $('player'), rs = $('resume'), rt = $('resumetext'), rb = $('resumebtns');
    sb.textContent = 'Entrar en la sala';
    try { pn.value = localStorage.getItem('er_player') || ''; } catch (e) { }
    pn.addEventListener('input', () => { $('playermsg').textContent = ''; pbox.classList.remove('err'); });
    pn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') sb.click(); });
    const form = on => { pbox.classList.toggle('hidden', !on); sb.classList.toggle('hidden', !on); };
    const btn = (t, fn, pri, gate) => { const b = document.createElement('button'); b.textContent = t; if (pri) b.className = 'pri'; if (gate) b.setAttribute('data-gate', ''); b.onclick = fn; return b; };
    const showResume = () => {
      rs.classList.remove('hidden'); form(false); rb.innerHTML = '';
      const n = esc(S.name), done = Object.keys(S.solved).length;
      if (S.over && S.result) {
        rt.innerHTML = `La partida de <b>${n}</b> ya terminó: ${S.result.won ? 'salió en <b>' + fmt(S.result.secs) + '</b>' : 'se acabó el tiempo'}.`;
        rb.append(btn('Ver el resultado', () => showEnd(), 1), btn('Nueva partida', () => { clearSave(); newGame(); rs.classList.add('hidden'); form(true); pn.focus(); }));
      } else {
        const left = S.endAt ? fmt(Math.max(0, Math.ceil((S.endAt - Date.now()) / 1000))) : null;
        rt.innerHTML = `Hay una partida guardada de <b>${n}</b>: ${done} de 8 retos${left ? ', quedan <b>' + left + '</b>. El reloj sigue corriendo.' : '. El reloj aún no ha empezado.'}`;
        rb.append(btn('Continuar como ' + S.name, () => enter(true), 1, 1), btn('Empezar una nueva', () => {
          rt.innerHTML = `¿Seguro? Se borrará la partida de <b>${n}</b> y no se podrá recuperar.`; rb.innerHTML = '';
          rb.append(btn('Sí, empezar de nuevo', () => { clearSave(); newGame(); rs.classList.add('hidden'); form(true); pn.focus(); }, 1), btn('Cancelar', showResume));
        }));
      }
    };
    if (saved) {
      Object.assign(S, fresh(), saved); delete S.savedAt; S.started = false;
      try { applyState(); } catch (e) { console.warn('Partida guardada no válida', e); clearSave(); newGame(); saved = null; }
      if (saved && !S.over && S.endAt && Date.now() >= S.endAt) finish(false);   // volvió fuera de plazo: la partida terminó
    }
    if (saved) showResume();
    sb.disabled = false;
    sb.onclick = () => {
      const name = pn.value.replace(/\s+/g, ' ').trim();
      if (!name) { $('playermsg').textContent = 'Escribe tu nombre o nick para entrar.'; pbox.classList.remove('err'); void pbox.offsetWidth; pbox.classList.add('err'); pn.focus(); return; }
      S.name = name; try { localStorage.setItem('er_player', name); } catch (e) { }
      if (dbgUsed) S.debug = true; save(); enter(false);
    };
    function enter(resume) {
      if (S.over) return showEnd();
      if (S.endAt && Date.now() >= S.endAt) { finish(false); return showEnd(); }
      pn.blur(); audioInit(); S.started = true; HOME.copy(HOME0); yaw = 0; pitch = -.05;
      $('brandname').textContent = 'Jugando: ' + S.name;
      $('intro').style.opacity = 0; later(900, () => $('intro').classList.add('hidden')); $('hud').classList.remove('hidden'); vicSync();
      if (S.endAt) { lastLeft = -1; later(900, () => say('Continúas donde lo dejaste. El reloj ha seguido corriendo.')); }
      else if (S.tut === 2) later(1000, () => enterZone('tv'));
      else later(900, tutOffer);
      save();
    }
  }
})();
