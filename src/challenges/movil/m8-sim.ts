import type { Challenge } from '../../core/types';
import { terminal } from '../../ui/sim';

// Logs de la cuenta de Laura (hora UTC) y de su operadora (hora peninsular, UTC+1 en diciembre).
const HOME = '198.51.100.24', SCHOOL = '192.0.2.80', DATA = '198.51.100.131', BAD = '203.0.113.91';
const DEV = {
  phone: 'Android 14 · Samsung Galaxy A54 · app', laptop: 'Windows 10 · Chrome 131', tablet: 'Android 13 · Lenovo Tab M10 · app',
};

const line = (t: string, ev: string, res: string, ip: string, dev: string, extra = '') =>
  `{"time":"${t}Z","event":"${ev}","result":"${res}","ip":"${ip}","device":"${dev}"${extra}}`;

function authLog(): string[] {
  const out: string[] = [];
  // Rutina de 4 días: casa por la tarde/noche, instituto por la mañana, datos móviles de camino.
  for (const d of ['12', '13', '14']) {
    out.push(
      line(`2026-12-${d}T06:55:${d}`, 'token_refresh', 'success', HOME, DEV.phone),
      line(`2026-12-${d}T07:31:0${d[1]}`, 'token_refresh', 'success', DATA, DEV.phone),
      line(`2026-12-${d}T08:12:4${d[1]}`, 'token_refresh', 'success', SCHOOL, DEV.phone),
      line(`2026-12-${d}T11:05:1${d[1]}`, 'token_refresh', 'success', SCHOOL, DEV.phone),
      line(`2026-12-${d}T14:22:3${d[1]}`, 'token_refresh', 'success', DATA, DEV.phone),
      line(`2026-12-${d}T16:40:0${d[1]}`, 'token_refresh', 'success', HOME, DEV.tablet),
      line(`2026-12-${d}T19:58:2${d[1]}`, 'token_refresh', 'success', HOME, DEV.phone),
    );
  }
  out.push(
    line('2026-12-12T18:30:12', 'login', 'success', HOME, DEV.laptop, ',"method":"password+app_prompt"'),
    line('2026-12-13T03:12:40', 'login', 'failure', '203.0.113.12', 'Linux · python-requests/2.32', ',"reason":"wrong_password"'),
    line('2026-12-13T03:12:44', 'login', 'failure', '203.0.113.12', 'Linux · python-requests/2.32', ',"reason":"wrong_password"'),
    line('2026-12-13T03:12:49', 'login', 'blocked', '203.0.113.12', 'Linux · python-requests/2.32', ',"reason":"too_many_attempts"'),
    line('2026-12-14T21:47:05', 'login', 'success', HOME, DEV.laptop, ',"method":"password+app_prompt"'),
    // Duplicado de SIM a las 02:41 hora local = 01:41 UTC
    line('2026-12-15T01:44:18', 'password_reset', 'success', BAD, 'Windows 10 · Chrome 131', ',"method":"sms_code"'),
    line('2026-12-15T01:45:02', 'login', 'success', BAD, 'Windows 10 · Chrome 131', ',"method":"password+sms_code"'),
    line('2026-12-15T01:46:30', 'recovery_email_changed', 'success', BAD, 'Windows 10 · Chrome 131'),
    line('2026-12-15T01:47:11', 'sessions_revoked', 'success', BAD, 'Windows 10 · Chrome 131', ',"detail":"all_other_sessions"'),
    line('2026-12-15T02:41:56', 'token_refresh', 'failure', HOME, DEV.tablet, ',"reason":"session_revoked"'),
    line('2026-12-15T06:56:40', 'token_refresh', 'failure', HOME, DEV.phone, ',"reason":"session_revoked"'),
    line('2026-12-15T06:58:12', 'login', 'failure', HOME, DEV.phone, ',"reason":"wrong_password"'),
    line('2026-12-15T07:02:35', 'account_recovery', 'started', HOME, DEV.phone),
  );
  return out.sort();
}

const FILES: Record<string, string[]> = {
  'auth.log': authLog(),
  'operadora.csv': [
    'fecha;hora_peninsular;evento;detalle',
    '10/12/2026;17:02;Recarga;10,00 € (Bizum)',
    '12/12/2026;09:15;Consulta de saldo;App',
    '14/12/2026;22:10;Cambio de tarifa solicitado;Rechazado (permanencia)',
    '15/12/2026;02:39;Llamada a atención al cliente;Verificación por DNI y fecha de nacimiento: OK',
    '15/12/2026;02:41;Duplicado de SIM (eSIM);Activada en dispositivo nuevo',
    '15/12/2026;02:41;SIM anterior;Desactivada',
    '15/12/2026;08:20;Incidencia abierta por la titular;Sin servicio desde la madrugada',
  ],
};

/** Mini shell con lo justo: ls, cat, grep (-i, -v), head/tail (-n), wc -l y tuberías con |. */
export function sh(input: string): string {
  if (input.trim() === 'help') return 'Comandos: ls, cat <fichero>, grep [-i] [-v] <texto> <fichero>, head|tail [-n N] <fichero>, wc -l <fichero>, clear\nSe pueden encadenar con | (ej.: cat auth.log | grep login | head -n 5)';
  if (input.trim() === 'clear') return '\f';
  let data: string[] | null = null;
  for (const stage of input.split('|').map((s) => s.trim()).filter(Boolean)) {
    const words = stage.match(/"[^"]*"|'[^']*'|\S+/g)?.map((w) => w.replace(/^["']|["']$/g, '')) ?? [];
    const [cmd, ...args] = words;
    const flags = args.filter((a) => /^-[a-z]$/.test(a));
    const rest = args.filter((a) => !/^-[a-z]$/.test(a));
    const file = (name?: string) => {
      if (name === undefined) return data;
      if (!(name in FILES)) throw new Error(`${cmd}: ${name}: No existe el fichero`);
      return FILES[name];
    };
    try {
      switch (cmd) {
        case 'ls': data = Object.keys(FILES); break;
        case 'cat': data = file(rest[0]); break;
        case 'grep': {
          const [pat, f] = rest;
          if (!pat) return 'Uso: grep [-i] [-v] <texto> <fichero>';
          const src = file(f) ?? [];
          const ci = flags.includes('-i'), inv = flags.includes('-v');
          const p = ci ? pat.toLowerCase() : pat;
          data = src.filter((l) => (ci ? l.toLowerCase() : l).includes(p) !== inv);
          break;
        }
        case 'head': case 'tail': {
          const ni = args.indexOf('-n'), n = ni >= 0 ? Number(args[ni + 1]) : 10;
          const f = args.filter((a, i) => a !== '-n' && i !== ni + 1)[0];
          const src = file(f) ?? [];
          data = cmd === 'head' ? src.slice(0, n) : src.slice(-n);
          break;
        }
        case 'wc': data = [String((file(rest[0]) ?? []).length)]; break;
        default: return `${cmd}: orden no encontrada (escribe help)`;
      }
    } catch (e) { return (e as Error).message; }
  }
  return (data ?? []).join('\n');
}

export const m8: Challenge = {
  id: 'm8',
  title: 'Sesión fantasma',
  difficulty: 'dificil',
  category: 'Forense',
  story: [
    'El 15 de diciembre por la mañana Laura se queda sin cobertura y no puede entrar en su cuenta de Google: alguien ha cambiado la contraseña. Ha pedido sus registros a Google y a su operadora para recuperarla y denunciarlo.',
    'Tienes los dos ficheros en una terminal (simulada). ¿Desde qué IP se hizo el atacante con la cuenta? Es lo que hay que dar en la denuncia.',
  ],
  render(el) {
    el.append(terminal('analista@forense:~/caso-laura$', sh));
  },
  hints: [
    'Primero entiende qué pasó en la operadora y a qué hora. Ojo: auth.log va en UTC (la «Z» del final) y la operadora en hora peninsular, que en diciembre es UTC+1.',
    'Busca qué pasó en la cuenta justo después del duplicado de SIM: un cambio de contraseña con código por SMS (grep sms_code). Los intentos fallidos de días antes son otra cosa.',
  ],
  answerHelp: 'La dirección IP (ej.: 192.0.2.1).',
  lesson: 'Es un SIM swapping: el atacante convence a la operadora con datos personales (DNI y fecha de nacimiento), recibe tus SMS y con ellos resetea tus contraseñas. Los SMS no son un buen segundo factor. Además, para reconstruir lo que pasó hay que cruzar registros y tener cuidado con las zonas horarias: una hora de diferencia te hace culpar a otra IP.',
  tip: 'Usa como segundo factor una app de autenticación o una llave, no el SMS, y pide a tu operadora un PIN o contraseña para hacer duplicados de SIM.',
};
