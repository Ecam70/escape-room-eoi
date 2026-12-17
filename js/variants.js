/* Variantes de cada partida: fechas y contraseña del portátil, cifras de Mireia, cifras ocultas de los pósits
   (código de la puerta) y la decisión de inversión del último reto.
   Sin dependencias: se carga en el navegador antes que tex.js y también en Node para las pruebas. */
(function (root) {
  const ER = root.ER = root.ER || {};

  // Programa de talleres: [n.º, título, ponente, fecha]
  const WORKSHOPS = ER.WORKSHOPS = [
    [1, 'Creatividad y co-creación', 'María Calvo', '04 MAR'],
    [2, 'De la idea de negocio al plan de acción', 'Begoña Beviá', '12 MAR'],
    [3, 'Del Design Thinking al Lean Startup', 'Patricia R. Cimas', '19 MAR'],
    [4, 'Productividad y gestión del tiempo', 'Mabel Casares', '26 MAR'],
    [5, 'Marketing para la acción comercial: el plan de marketing', 'Ramón Arjona', '09 ABR'],
    [6, 'IA aplicada a la gestión del proyecto', 'Pedro Martín', '16 ABR'],
    [7, 'Social Media Marketing', 'Carol Sanz', '23 ABR'],
    [8, 'Compliance jurídico-fiscal', 'Wilma Conde', '29 ABR'],
    [9, 'Emprendimiento creativo con LEGO', 'Eva Seguido', '06 MAY'],
    [10, 'Finanzas esenciales y alternativas de financiación', 'Mireia Badía', '14 MAY'],
    [11, 'Ponencias de coworkers: Startup Wars · Branding · Agentes de IA', 'Gonzalo Oliveros · Javier García · Enrique Arias', '28 MAY'],
    [12, 'Copywriting estratégico', 'Raquel Barbadillo', '04 JUN'],
    [13, 'Aspectos básicos de los mecanismos de financiación', 'Francisco Inglés', '11 JUN'],
    [14, 'Presentaciones eficaces', 'María Calvo', '18 JUN'],
    [15, 'LinkedIn para ventas 360', 'Ramón Arjona', '02 JUL']
  ];
  // Talleres con un único ponente de apellido claro (el 3 lleva inicial intermedia y el 11 tiene tres ponentes)
  const SINGLE = WORKSHOPS.filter(w => w[0] !== 3 && w[0] !== 11);
  const initial = w => w[2].trim().split(/\s+/).pop().charAt(0).toUpperCase();
  const WORDS = ['CIMA', 'CASA', 'CAMA', 'MASA'];
  const POSTIT_ORDER = ['pi_seg', 'pi_ing', 'pi_cost', 'pi_met'];   // orden de relleno del lienzo: 2, 6, 7 y 8

  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const be = (F, P, V) => Math.ceil(F / (P - V));   // punto de equilibrio en clientes (se redondea hacia arriba)

  function investOptions(r, P, V, F) {
    // tres mejoras con el mismo presupuesto; solo una deja el punto de equilibrio claramente más bajo
    for (let tries = 0; tries < 200; tries++) {
      const a = 1 + Math.floor(r() * 3), b = 100 + 50 * Math.floor(r() * 7), c = 1 + Math.floor(r() * 3);
      if (a === c || a >= V) continue;   // el coste variable nunca baja de 1 €
      const opts = [
        { k: 'var', text: `Automatizar el soporte con IA: el coste variable baja ${a} € por cliente y mes.`, P, V: V - a, F },
        { k: 'fix', text: `Mudarse a un puesto más barato del coworking: los costes fijos bajan ${b} € al mes.`, P, V, F: F - b },
        { k: 'price', text: `Lanzar un plan prémium: el precio de la suscripción sube ${c} € al mes.`, P: P + c, V, F }
      ].map(o => Object.assign(o, { n: be(o.F, o.P, o.V) }));
      const sorted = opts.slice().sort((x, y) => x.n - y.n);
      if (sorted[1].n - sorted[0].n < 5) continue;   // diferencia clara: la respuesta es única
      for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
      return { opts, best: opts.findIndex(o => o === sorted[0]) };
    }
    return null;
  }

  // La semilla 0 es la versión clásica (CIMA, 19 €, 130 clientes, código 3816)
  function makeVariant(seed) {
    seed = Number(seed) >>> 0;
    const r = rng(seed * 2654435761 + 7);
    let word, picks, P, V, N, F, digits, inv;
    if (seed === 0) {
      word = 'CIMA'; picks = [8, 13, 6, 15].map(n => WORKSHOPS[n - 1]);
      P = 19; V = 5; N = 130; F = 1820; digits = { pi_seg: 3, pi_ing: 8, pi_cost: 1, pi_met: 6 };
      inv = investOptions(rng(99), P, V, F);
    } else {
      word = WORDS[Math.floor(r() * WORDS.length)];
      const used = new Set(); picks = [];
      for (const ch of word) {
        const c = SINGLE.filter(w => initial(w) === ch && !used.has(w[0]));
        const w = c[Math.floor(r() * c.length)]; used.add(w[0]); picks.push(w);
      }
      do {
        P = [17, 19, 21, 24][Math.floor(r() * 4)]; const m = 11 + Math.floor(r() * 5); V = P - m;
        N = 110 + Math.floor(r() * 81); F = N * m;
        inv = investOptions(r, P, V, F);
      } while (V < 2 || !inv);
      const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      digits = {}; POSTIT_ORDER.forEach((k, i) => digits[k] = pool[i]);
    }
    const code = POSTIT_ORDER.map(k => digits[k]).join('');
    return {
      seed, word, dates: picks.map(w => { const [d, m] = w[3].split(' '); return { d, m, n: w[0], who: w[2] }; }),
      P, V, F, N, dial: String(N).padStart(3, '0'), digits, code, invest: inv.opts, investBest: inv.best
    };
  }
  // Comprueba que una variante es coherente y tiene una única respuesta en cada reto
  function checkVariant(v) {
    const errs = [];
    const lookup = v.dates.map(d => WORKSHOPS.filter(w => w[3] === d.d + ' ' + d.m));
    if (lookup.some(l => l.length !== 1)) errs.push('fecha ambigua');
    else if (lookup.map(l => initial(l[0])).join('') !== v.word) errs.push('contraseña no coincide con las fechas');
    if (lookup.some(l => l.length && (l[0][0] === 3 || l[0][0] === 11))) errs.push('taller con varios ponentes');
    if (!/^[A-ZÑ]{4}$/.test(v.word)) errs.push('contraseña fuera del teclado');
    if (v.F % (v.P - v.V) || v.F / (v.P - v.V) !== v.N) errs.push('punto de equilibrio no entero');
    if (!/^\d{3}$/.test(v.dial) || v.N < 100 || v.N > 999) errs.push('no cabe en las tres ruedas');
    if (!/^[1-9]{4}$/.test(v.code) || new Set(v.code).size !== 4) errs.push('código no válido');
    const ns = v.invest.map(o => o.n), min = Math.min(...ns);
    if (ns.filter(n => n === min).length !== 1 || ns[v.investBest] !== min) errs.push('decisión sin respuesta única');
    if (v.invest.some(o => o.V < 1 || o.F < 1 || o.P <= o.V)) errs.push('opción de inversión sin sentido económico');
    return errs;
  }
  ER.makeVariant = makeVariant; ER.checkVariant = checkVariant; ER.breakEven = be;
  if (typeof module !== 'undefined' && module.exports) module.exports = { makeVariant, checkVariant, WORKSHOPS, breakEven: be };
})(typeof window !== 'undefined' ? window : globalThis);
