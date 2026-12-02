import type { Challenge, RenderCtx } from '../../core/types';
import { h } from '../../ui/dom';
import { avatar, phone } from '../../ui/sim';
import { fakeLink } from '../widgets';

interface Sms { key: string; from: string; time: string; text: string; link?: string }

const SMS: Sms[] = [
  { key: '1', from: 'Correos', time: 'lun 09:14', text: 'Tu envío PK43ES0028 llegará mañana entre 9:00 y 14:00. Síguelo en:', link: 'https://www.correos.es/es/es/herramientas/localizador' },
  { key: '2', from: 'Correos', time: 'lun 18:02', text: 'No hemos podido entregar tu envío PK43ES0028. Confirma tu dirección:', link: 'https://correos.es-entregas.info/PK43ES0028' },
  { key: '3', from: 'BBVA', time: 'mar 12:31', text: 'Tu código para confirmar el pago de 12,50 € en Amazon es 482913. No lo compartas con nadie, ni con BBVA.' },
  { key: '4', from: 'BBVA', time: 'mar 12:58', text: 'Hemos limitado tu tarjeta por un cargo sospechoso. Si no lo reconoces, actívala de nuevo en:', link: 'https://bbva.clientes-app.com/activar' },
  { key: '5', from: 'AEAT', time: 'mié 10:20', text: 'Tiene una devolución de 312,40 € pendiente. Para recibirla llame al 806 41 22 90 antes del viernes.' },
  { key: '6', from: '+34 711 20 48 93', time: 'mié 22:47', text: 'Hola Laura, soy papá, se me ha caído el móvil al váter y este es mi número nuevo. Escríbeme por WhatsApp que necesito una cosa urgente' },
  { key: '7', from: 'CitaSanitaria', time: 'jue 08:05', text: 'Recordatorio: cita el 12/12 a las 9:40 con su médico de familia. Para anularla use la app oficial de su comunidad.' },
  { key: '8', from: 'Carla', time: 'jue 17:36', text: 'Tiaaa te ha llegado un código de 6 cifras por WhatsApp? Lo puse en tu número sin querer, pásamelo porfa 🙏' },
];

/** App de Mensajes: lista de chats → dentro de cada chat se marcan los mensajes fraudulentos. */
function messagesApp(ctx: RenderCtx): HTMLElement {
  const flagged = new Set<string>();
  const chats = [...new Set(SMS.map((m) => m.from))]
    .map((from) => SMS.filter((m) => m.from === from))
    .sort((a, b) => Number(b.at(-1)!.key) - Number(a.at(-1)!.key)); // el más reciente arriba
  const body = h('div');
  const count = h('p', { class: 'muted', role: 'status' });
  const showCount = () => { count.textContent = `Marcados como fraude: ${flagged.size}`; };
  const update = () => { showCount(); ctx.fill(SMS.map((m) => (flagged.has(m.key) ? 'F' : 'L')).join('')); };

  const list = (focus?: string) => {
    body.replaceChildren(...chats.map((msgs) => {
      const last = msgs.at(-1)!;
      const n = msgs.filter((m) => flagged.has(m.key)).length;
      return h('button', { type: 'button', class: 'chat-row', 'data-from': last.from, onclick: () => chat(msgs) },
        avatar(last.from, 40),
        h('span', { class: 'chat-main' },
          h('span', { class: 'chat-top' }, h('b', {}, last.from), h('span', { class: 'muted' }, last.time)),
          h('span', { class: 'muted chat-preview' }, last.text)),
        n ? h('span', { class: 'chat-flag', 'aria-label': `${n} marcado${n > 1 ? 's' : ''} como fraude` }, `⚠ ${n}`) : '');
    }));
    (focus ? body.querySelector<HTMLElement>(`[data-from="${focus}"]`) : null)?.focus();
  };

  const chat = (msgs: Sms[]) => {
    const from = msgs[0].from;
    const back = h('button', { type: 'button', class: 'mini', 'aria-label': 'Volver a la lista de chats', onclick: () => list(from) }, '←');
    body.replaceChildren(
      h('div', { class: 'thread-name' }, back, avatar(from, 30), from),
      ...msgs.map((m) => {
        const btn = h('button', { type: 'button', class: 'mini', 'aria-pressed': String(flagged.has(m.key)) }) as HTMLButtonElement;
        const bubble = h('div', { class: 'bubble' }, m.text, m.link ? fakeLink(m.link) : '', h('span', { class: 't' }, m.time));
        const draw = () => {
          const on = flagged.has(m.key);
          btn.textContent = on ? '⚠ Marcado como fraude' : 'Marcar como fraude';
          btn.setAttribute('aria-pressed', String(on));
          bubble.classList.toggle('flag', on);
        };
        btn.onclick = () => { if (!flagged.delete(m.key)) flagged.add(m.key); draw(); update(); };
        draw();
        return h('div', { class: 'stack', style: 'gap:.3rem;margin:.6rem 0' }, bubble, btn);
      }));
    back.focus();
  };

  list();
  showCount();
  return h('div', { class: 'stack' }, phone('jue 17:40', 'Mensajes', body), count);
}

export const m3: Challenge = {
  id: 'm3',
  title: 'SMS trampa',
  difficulty: 'medio',
  category: 'Phishing',
  story: [
    'Este es el móvil de Laura (simulado). Entra en cada chat y marca los mensajes que sean un fraude. Carla es una amiga de clase que Laura tiene guardada en contactos.',
  ],
  render(el, ctx) {
    el.append(messagesApp(ctx));
  },
  hints: [
    'Fíjate en lo que te piden y adónde te mandan. Que sea un contacto guardado no basta: a Carla le pueden haber robado la cuenta.',
    'Hay 5 fraudes. En el chat de BBVA hay uno legítimo y otro no; en el de Correos, también.',
  ],
  answerHelp: 'Se rellena solo al marcar los mensajes: una letra por mensaje en orden de llegada (F fraude, L legítimo).',
  lesson: 'Lo que delata un fraude es lo que te pide y adónde te lleva, no quién parece que lo envía: las cuentas de tus amigos también se pueden robar. El código de verificación de WhatsApp es la llave de tu cuenta: quien lo tenga te la quita y repite el truco con tus contactos.',
  tip: 'Activa la verificación en dos pasos de WhatsApp y nunca reenvíes un código, te lo pida quien te lo pida.',
};
