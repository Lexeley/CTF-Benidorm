import type { Challenge } from '../../core/types';
import { h } from '../../ui/dom';
import { toKit, win } from '../../ui/sim';

// Router con la clave de fábrica: la de la pegatina. No es la respuesta, solo la puerta.
const USER = 'admin';
const PASS = '4K9-PQ2X';

interface Dev { name: string; ip: string; mac: string; ports: [string, string][] }
export const DEVICES: Dev[] = [
  { name: 'router', ip: '192.168.1.1', mac: '18:E8:29:40:2B:01', ports: [['80/tcp', 'http     (panel del router)'], ['53/tcp', 'domain']] },
  { name: 'PORTATIL-LAURA', ip: '192.168.1.23', mac: 'F0:9F:C2:7A:11:3E', ports: [] },
  { name: 'Movil-Laura', ip: '192.168.1.24', mac: 'D4:3A:2C:19:88:07', ports: [] },
  { name: 'TV-Salon', ip: '192.168.1.31', mac: '5C:AF:06:E2:41:9D', ports: [['8008/tcp', 'http     (enviar vídeo a la tele)'], ['9080/tcp', 'glrpc']] },
  { name: 'Altavoz-Salon', ip: '192.168.1.33', mac: '5C:AF:06:7B:03:C2', ports: [['8009/tcp', 'ajp13    (control de música)']] },
  { name: 'Enchufe-Cocina', ip: '192.168.1.35', mac: '68:57:2D:A1:6E:40', ports: [['6668/tcp', 'irc?     (protocolo del enchufe)']] },
  { name: 'SmokeDetector-X1', ip: '192.168.1.37', mac: '7C:DB:52:0E:93:A8', ports: [['80/tcp', 'http     (título de la página: «IPCam Web Viewer»)'], ['554/tcp', 'rtsp     (vídeo en directo)'], ['8000/tcp', 'http-alt']] },
];

export function scan(d: Dev): string {
  const rows = d.ports.length
    ? `PORT      STATE SERVICE\n${d.ports.map(([p, s]) => `${p.padEnd(9)} open  ${s}`).join('\n')}`
    : 'Todos los puertos cerrados o filtrados (normal en un portátil o un móvil).';
  return `$ nmap ${d.ip}\nNmap scan report for ${d.name} (${d.ip})\nHost is up (0.0041s latency).\nMAC Address: ${d.mac}\n${rows}`;
}

function routerPanel(): HTMLElement {
  const user = h('input', { id: 'e8-user', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }) as HTMLInputElement;
  const pass = h('input', { id: 'e8-pass', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }) as HTMLInputElement;
  const msg = h('p', { class: 'feedback err', role: 'status' });
  const out = h('pre', { class: 'card', 'aria-live': 'polite', style: 'display:none' });
  const body = h('div', { class: 'stack' });
  const login = h('form', { class: 'stack', onsubmit: (e: Event) => {
    e.preventDefault();
    if (user.value.trim().toLowerCase() !== USER || pass.value.trim().toUpperCase() !== PASS) { msg.textContent = 'Usuario o contraseña incorrectos.'; return; }
    body.replaceChildren(
      h('p', { class: 'feedback err' }, '[!] Sigues usando la contraseña de fábrica. Cámbiala en Sistema > Administración.'),
      h('h3', {}, 'Dispositivos conectados (7)'),
      h('div', { class: 'table-wrap' }, h('table', {},
        h('thead', {}, h('tr', {}, ...['Nombre', 'IP', 'MAC', ''].map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, ...DEVICES.map((d) => h('tr', {},
          h('td', {}, d.name), h('td', { class: 'mono' }, d.ip), h('td', { class: 'mono' }, d.mac),
          h('td', {}, h('div', { class: 'row', style: 'gap:.35rem' },
            toKit('oui', d.mac, 'fabricante'),
            h('button', { type: 'button', class: 'mini', onclick: () => { out.style.display = ''; out.textContent = scan(d); } }, 'escanear puertos')))))))),
      out);
  } },
  h('label', { for: 'e8-user' }, 'Usuario'), user,
  h('label', { for: 'e8-pass' }, 'Contraseña'), pass,
  h('button', { class: 'primary', type: 'submit' }, 'Entrar'), msg);
  body.append(login);
  return win('http://192.168.1.1 — Panel del router', '', body);
}

export const e8: Challenge = {
  id: 'e8',
  title: 'Cámara oculta',
  difficulty: 'dificil',
  category: 'Redes / IoT',
  story: [
    'Puente de diciembre: la familia de Laura alquila un apartamento turístico. En el salón hay un «detector de humo» con una lucecita que parpadea y Laura está mosqueada.',
    'Está conectada a la wifi del apartamento. Debajo del router hay una pegatina. ¿Hay una cámara espiando? Si la hay, ¿qué IP tiene?',
  ],
  render(el) {
    el.append(
      h('div', { class: 'card mono', style: 'background:#eee;color:#111;max-width:420px;font-size:.85rem' },
        h('b', {}, 'NR-2400AX  Router Wi-Fi 6'), h('br'),
        'S/N: NR24A0931177', h('br'),
        'Wi-Fi: Apto_Turistico_2B', h('br'),
        'Clave Wi-Fi: 7rQ4-mB2k-9XwZ', h('br'),
        'Acceso web: http://192.168.1.1', h('br'),
        `Usuario: ${USER}   Contraseña: ${PASS}`),
      routerPanel());
  },
  hints: [
    'La pegatina trae la contraseña de fábrica del panel del router, y casi nadie la cambia. Dentro verás todos los aparatos conectados a la wifi.',
    'Los nombres se pueden poner a mano y mienten; el fabricante (las 3 primeras parejas de la MAC) y los puertos abiertos no. El puerto 554 (RTSP) es vídeo en directo.',
  ],
  answerHelp: 'La IP del aparato (ej.: 192.168.1.50).',
  lesson: 'El «detector de humo» era una cámara IP: su MAC es de un fabricante de cámaras de vigilancia y tiene abierto el 554 (RTSP, vídeo en directo) y una web «IPCam». El nombre de un aparato lo pone quien lo instala; la MAC y los puertos dicen lo que es de verdad. Y el router seguía con la contraseña de fábrica: cualquiera de la wifi podía entrar.',
  tip: 'En un alojamiento, mira qué aparatos hay conectados a la wifi (hay apps que lo hacen). Una cámara no declarada en una zona privada es ilegal: denúncialo. Y en tu casa, cambia la contraseña de fábrica del router.',
};
