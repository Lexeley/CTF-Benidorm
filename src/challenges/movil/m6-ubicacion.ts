import type { Challenge } from '../../core/types';
import { h } from '../../ui/dom';

// Barrio inventado, en metros (x → este, y → sur). 1 px = 5 m.
const MW = 3000, MH = 2400, K = 0.2;
const POIS: [string, number, number][] = [
  ['IES Rio Claro', 720, 560], ['Academia Speak Up', 1150, 700], ['Parque del Canal', 600, 1700],
  ['Metro Acacias', 1950, 1200], ['Biblioteca Las Acacias', 1900, 1500], ['Polideportivo Norte', 2350, 1250],
  ['Pizzería Da Marco', 2200, 1750], ['C. C. Los Arcos', 1500, 1900],
];
const STREETS: [number, number, number, number, string][] = [
  [0, 900, 3000, 900, 'Av. del Canal'], [1300, 0, 1300, 2400, 'C/ Mayor'], [0, 1600, 3000, 1600, 'C/ Las Acacias'],
  [2100, 0, 2100, 2400, 'Ronda Este'], [400, 0, 400, 2400, 'C/ del Río'],
];
const LAURA = [1885, 1490]; // dentro de la biblioteca
const MAX_MOVES = 5;        // como las apps de verdad: si cambias de ubicación muy rápido, te frena
const WAIT_S = 20;

/** Lo que enseña la app: distancia redondeada a 100 m, y «a menos de 1 km» si estás cerca. */
export function shownDistance(x: number, y: number): string {
  const km = Math.hypot(x - LAURA[0], y - LAURA[1]) / 1000;
  return km < 1 ? 'a menos de 1 km' : `a ${km.toFixed(1).replace('.', ',')} km`;
}

const NS = 'http://www.w3.org/2000/svg';
const s = (tag: string, a: Record<string, string | number>, text?: string) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(a)) el.setAttribute(k, String(v));
  if (text) el.textContent = text;
  return el;
};

function baseMap(): SVGSVGElement {
  const svg = s('svg', { viewBox: `-30 -10 ${MW * K + 40} ${MH * K + 30}`, style: 'width:100%;max-width:640px;cursor:crosshair', role: 'img',
    'aria-label': 'Mapa del barrio con cuadrícula en metros, calles y sitios: ' + POIS.map(([n, x, y]) => `${n} (${x}, ${y})`).join('; ') }) as SVGSVGElement;
  svg.append(s('rect', { x: 0, y: 0, width: MW * K, height: MH * K, fill: '#0d1620' }));
  for (let m = 0; m <= MW; m += 500) svg.append(s('line', { x1: m * K, x2: m * K, y1: 0, y2: MH * K, stroke: '#fff', 'stroke-opacity': 0.12 }),
    s('text', { x: m * K, y: MH * K + 14, fill: '#a9b7c6', 'font-size': 10, 'text-anchor': 'middle', 'font-family': 'monospace' }, String(m)));
  for (let m = 0; m <= MH; m += 500) svg.append(s('line', { y1: m * K, y2: m * K, x1: 0, x2: MW * K, stroke: '#fff', 'stroke-opacity': 0.12 }),
    s('text', { x: -4, y: m * K + 4, fill: '#a9b7c6', 'font-size': 10, 'text-anchor': 'end', 'font-family': 'monospace' }, String(m)));
  for (const [x1, y1, x2, y2, n] of STREETS) {
    svg.append(s('line', { x1: x1 * K, y1: y1 * K, x2: x2 * K, y2: y2 * K, stroke: '#3a4a5a', 'stroke-width': 6 }),
      s('text', { x: x1 === x2 ? x1 * K + 5 : 8, y: x1 === x2 ? 14 : y1 * K - 5, fill: '#7f93a8', 'font-size': 9, 'font-family': 'sans-serif' }, n));
  }
  for (const [n, x, y] of POIS) svg.append(s('rect', { x: x * K - 4, y: y * K - 4, width: 8, height: 8, fill: '#e8c46a' }),
    s('text', { x: x * K + 7, y: y * K + 4, fill: '#eef3f8', 'font-size': 10, 'font-family': 'sans-serif' }, n));
  return svg;
}

function snoop(): HTMLElement {
  const svg = baseMap();
  const marks = s('g', {});
  svg.append(marks);
  let moves = 0, until = 0, n = 0;
  const xi = h('input', { type: 'number', min: 0, max: MW, step: 10, value: 2900, style: 'width:6rem' }) as HTMLInputElement;
  const yi = h('input', { type: 'number', min: 0, max: MH, step: 10, value: 100, style: 'width:6rem' }) as HTMLInputElement;
  const status = h('p', { role: 'status', class: 'muted' }, `Puedes cambiar de ubicación ${MAX_MOVES} veces seguidas.`);
  const log = h('ol', { class: 'mono', style: 'font-size:.85rem' });

  const spoof = () => {
    const x = Math.round(Number(xi.value)), y = Math.round(Number(yi.value));
    if (!(x >= 0 && x <= MW && y >= 0 && y <= MH)) { status.textContent = `Fuera del mapa: x entre 0 y ${MW}, y entre 0 y ${MH}.`; return; }
    const left = Math.ceil((until - Date.now()) / 1000);
    if (left > 0) { status.textContent = `«Has cambiado de ubicación demasiado rápido.» Espera ${left} s.`; return; }
    const d = shownDistance(x, y);
    const km = d.match(/[\d,]+/)?.[0];
    n++;
    marks.append(s('circle', { cx: x * K, cy: y * K, r: 4, fill: '#6cc4ff' }),
      s('text', { x: x * K + 6, y: y * K - 6, fill: '#6cc4ff', 'font-size': 11, 'font-weight': 'bold' }, String(n)));
    // Banda de ±50 m (la app redondea a 100 m)
    if (km) marks.append(s('circle', { cx: x * K, cy: y * K, r: Number(km.replace(',', '.')) * 1000 * K, fill: 'none', stroke: '#6cc4ff', 'stroke-opacity': 0.35, 'stroke-width': 100 * K }));
    log.append(h('li', {}, `GPS simulado en (${x}, ${y}) → Laura · ${d}`));
    if (++moves >= MAX_MOVES) { moves = 0; until = Date.now() + WAIT_S * 1000; status.textContent = `Límite alcanzado: la app te frena ${WAIT_S} s.`; }
    else status.textContent = `Te quedan ${MAX_MOVES - moves} cambios antes de que la app te frene.`;
  };

  svg.addEventListener('click', (e) => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM()!.inverse());
    xi.value = String(Math.round(q.x / K / 10) * 10); yi.value = String(Math.round(q.y / K / 10) * 10);
    spoof();
  });

  return h('div', { class: 'stack' },
    h('div', { class: 'phone', style: 'max-width:340px' },
      h('div', { class: 'appbar' }, 'SquadNear · jugadores cerca'),
      h('div', { class: 'phone-body' },
        h('div', { class: 'set-item' }, h('span', {}, h('b', {}, 'Laura'), h('br'), h('span', { class: 'sub' }, 'Fortnite · Brawl Stars · en línea')), h('span', {}, 'cerca de ti')),
        h('p', { class: 'muted', style: 'font-size:.8rem' }, 'Nunca mostramos tu ubicación exacta, solo la distancia.'))),
    h('div', { class: 'card stack' },
      h('h3', {}, 'Ubicación simulada (opciones de desarrollador)'),
      h('p', {}, 'Cómo se usa:'),
      h('ol', { style: 'margin-top:0' },
        h('li', {}, 'Toca un punto del mapa (o escribe x e y en metros y pulsa «Simular aquí»). Tu GPS falso se pone ahí: sale un punto azul numerado.'),
        h('li', {}, 'La app te dice a qué distancia está Laura desde ese punto (lista de abajo) y se dibuja un anillo azul con esa distancia: Laura está en algún sitio de ese anillo.'),
        h('li', {}, 'Si sale «a menos de 1 km» no se dibuja anillo: estás demasiado cerca para que sirva. Aléjate.'),
        h('li', {}, 'Repite desde otros sitios lejanos. Donde se cruzan los anillos, está Laura: escribe el nombre de ese sitio del mapa como respuesta.')),
      h('p', { class: 'muted' }, `Ojo: tras ${MAX_MOVES} cambios seguidos la app te frena ${WAIT_S} s. «Limpiar el mapa» borra los anillos, pero no quita la espera.`),
      svg,
      h('form', { class: 'row', onsubmit: (e: Event) => { e.preventDefault(); spoof(); } },
        h('label', {}, 'x ', xi), h('label', {}, 'y ', yi), h('button', { type: 'submit' }, 'Simular aquí'),
        h('button', { type: 'button', onclick: () => { marks.replaceChildren(); log.replaceChildren(); n = 0; } }, 'Limpiar el mapa')),
      status, log));
}

export const m6: Challenge = {
  id: 'm6',
  title: 'A 1,3 km de ti',
  difficulty: 'dificil',
  category: 'OSINT',
  story: [
    'Laura usa SquadNear, una app para encontrar gente cerca con quien jugar. La app presume de que nunca enseña tu ubicación, solo a qué distancia estás.',
    'Es sábado a mediodía. Con la «ubicación simulada» de Android puedes poner tu GPS donde quieras. ¿En qué sitio del mapa está Laura ahora mismo?',
  ],
  render(el) {
    el.append(snoop());
  },
  hints: [
    'Una distancia sola es un círculo: Laura está en algún punto de él. Con tres círculos desde sitios distintos solo hay un punto común (trilateración).',
    'Cerca de ella la app solo dice «a menos de 1 km», que no sirve. Mide desde lejos y desde direcciones distintas, por ejemplo desde tres esquinas del mapa.',
  ],
  answerHelp: 'El nombre del sitio, tal como aparece en el mapa.',
  lesson: 'Enseñar solo la distancia no protege: moviendo el GPS falso a tres sitios, los círculos se cruzan en un punto. Se ha hecho de verdad con apps de citas como Tinder o Grindr. Las apps serias redondean mucho la distancia, la calculan desde una cuadrícula fija y no dejan cambiar de ubicación sin parar.',
  tip: 'Desactiva la ubicación en las apps que no la necesitan y no uses apps que muestren tu distancia a desconocidos.',
};
