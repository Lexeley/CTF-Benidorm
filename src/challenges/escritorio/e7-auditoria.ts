import type { Challenge } from '../../core/types';
import { h } from '../../ui/dom';
import { pickList } from '../widgets';
import { win } from '../../ui/sim';

// Pantallas de Configuración de Windows, sin iconos de aviso: hay que leer y pensar.
const panel = (title: string, rows: [string, string][]) => win(title, 'light',
  h('dl', { class: 'settings' }, ...rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])));

export const e7: Challenge = {
  id: 'e7',
  title: 'Revisión del portátil',
  difficulty: 'medio',
  category: 'Sistemas',
  bonus: true,
  story: [
    'Laura te deja su portátil para que le eches un vistazo. Hoy es sábado 3 de octubre de 2026 y está conectada al wifi abierto de la cafetería.',
    'Has hecho capturas de su Configuración. Marca qué está mal configurado. No te decimos cuántas.',
  ],
  render(el, ctx) {
    el.append(
      h('div', { class: 'grid' },
        panel('Seguridad de Windows › Antivirus', [
          ['Protección en tiempo real', 'Desactivada'],
          ['Definiciones de virus', 'Actualizadas hoy, 3/10/2026'],
        ]),
        panel('Seguridad de Windows › Firewall', [
          ['Red privada (casa)', 'Activado'],
          ['Red pública (wifi de la cafetería)', 'Desactivado'],
        ]),
        panel('Windows Update', [
          ['Estado', 'Actualizaciones en pausa hasta el 30/12/2026'],
          ['Última actualización instalada', '14/07/2026'],
        ]),
        panel('Cuentas', [
          ['laura', 'Usuario estándar, con contraseña'],
          ['Invitado', 'Activada, sin contraseña'],
        ]),
        panel('Inicio de sesión', [
          ['Bloquear la pantalla tras', 'Nunca'],
          ['Pedir contraseña al volver', 'No'],
        ]),
      ),
      pickList(ctx, 'Qué está mal configurado', [
        { key: 'A', node: h('span', {}, 'Definiciones del antivirus') },
        { key: 'B', node: h('span', {}, 'Protección en tiempo real') },
        { key: 'C', node: h('span', {}, 'Firewall en red privada') },
        { key: 'D', node: h('span', {}, 'Firewall en red pública') },
        { key: 'E', node: h('span', {}, 'Windows Update') },
        { key: 'F', node: h('span', {}, 'Cuenta Invitado') },
        { key: 'G', node: h('span', {}, 'Bloqueo de pantalla') },
        { key: 'H', node: h('span', {}, 'Tipo de cuenta de Laura') },
      ]));
  },
  hints: [
    'Compara las fechas con la de hoy: ¿cuánto lleva el portátil sin parches? Y piensa en qué red está conectada ahora mismo.',
    'Son 5. Que Laura sea usuario estándar es lo correcto, y unas definiciones de hoy también.',
  ],
  answerHelp: 'Las letras en orden alfabético (ej.: ACF).',
  lesson: 'Fallaban la protección en tiempo real, el firewall justo en la red pública (la de la cafetería), las actualizaciones (casi 3 meses sin parches y pausadas), la cuenta Invitado sin contraseña y el bloqueo de pantalla. Que Laura use una cuenta estándar, no de administrador, es correcto.',
  tip: 'Revisa hoy Seguridad de Windows: antivirus activo, firewall encendido, actualizaciones sin pausar, Invitado desactivada y bloqueo automático de pantalla.',
};
