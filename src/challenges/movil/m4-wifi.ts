import type { Challenge } from '../../core/types';
import { h } from '../../ui/dom';

// Huellas SHA-256 (formato de wpa_supplicant: minúsculas, sin dos puntos).
// La falsa comparte los 8 primeros y los 8 últimos caracteres con la buena: quien compara a medias, cae.
const GOOD = '8994754723b9e056682a4c622ecfaeff1d8d6c0d931e98e4458d5ab300f621cd';
const FAKE = '89947547fc6d6b4674c2fdcc48ce01b43a3b7c03763c0c3355de009900f621cd';
const CA = '5f2b5603c25c28c58b57571a20026a9b655d07ffdff4ffd4a456395d8a0f0d16';
const FAKE_CA = '2fe1ac4010bca8782b1b871f3296a43dbc0b177d438f3ff8093559444a33a7f0';
const ALU = 'IES_Rio_Claro_Alumnos';

interface Ap { bssid: string; pwr: number; ch: number; enc: string; cipher: string; auth: string; essid: string; cert?: [string, string] }
const APS: Ap[] = [
  { bssid: '3C:84:6A:11:20:0F', pwr: -41, ch: 11, enc: 'WPA2', cipher: 'CCMP', auth: 'MGT', essid: ALU, cert: [FAKE_CA, FAKE] },
  { bssid: '3C:84:6A:11:20:05', pwr: -58, ch: 36, enc: 'WPA2', cipher: 'CCMP', auth: 'MGT', essid: ALU, cert: [CA, GOOD] },
  { bssid: '3C:84:6A:11:20:09', pwr: -66, ch: 1, enc: 'OPN', cipher: '', auth: '', essid: 'IES_Rio_Claro_Invitados' },
  { bssid: 'F4:6B:8C:21:8A:21', pwr: -70, ch: 44, enc: 'WPA3', cipher: 'CCMP', auth: 'SAE', essid: 'MOVISTAR_8A21' },
  { bssid: '3C:84:6A:11:20:01', pwr: -71, ch: 6, enc: 'WPA2', cipher: 'CCMP', auth: 'MGT', essid: ALU, cert: [CA, GOOD] },
  { bssid: '3C:84:6A:11:20:0D', pwr: -77, ch: 44, enc: 'WPA2', cipher: 'CCMP', auth: 'MGT', essid: ALU, cert: [CA, GOOD] },
  { bssid: '3C:84:6A:11:20:11', pwr: -80, ch: 1, enc: 'WPA2', cipher: 'CCMP', auth: 'MGT', essid: ALU, cert: [CA, GOOD] },
  { bssid: '7A:10:EE:32:9B:40', pwr: -83, ch: 6, enc: 'WPA2', cipher: 'CCMP', auth: 'PSK', essid: ALU },
];

const freq = (ch: number) => (ch > 14 ? 5000 + ch * 5 : 2407 + ch * 5);
const pad = (s: string | number, n: number) => String(s).padEnd(n);
const padL = (s: string | number, n: number) => String(s).padStart(n);

export function run(line: string, st: { mon: boolean }): string {
  const [cmd = '', ...args] = line.trim().split(/\s+/);
  switch (cmd) {
    case '': return '';
    case 'help': return `Comandos:
  iwconfig                    interfaces wifi y su modo
  airmon-ng start <interfaz>  pone una interfaz en modo monitor
  airodump-ng <interfaz>      escanea los puntos de acceso cercanos (necesita modo monitor)
  conectar <BSSID>            intenta conectarse a ESE punto de acceso y muestra el log de
                              wpa_supplicant; se corta antes de enviar usuario y contraseña
  clear                       limpia la pantalla`;
    case 'clear': return '\f';
    case 'iwconfig': return st.mon
      ? `wlan0mon  IEEE 802.11  Mode:Monitor  Frequency:2.462 GHz  Tx-Power=20 dBm\n\nlo        no wireless extensions.`
      : `wlan0     IEEE 802.11  ESSID:off/any\n          Mode:Managed  Access Point: Not-Associated   Tx-Power=20 dBm\n\nlo        no wireless extensions.`;
    case 'airmon-ng':
      if (args[0] !== 'start' || !args[1]) return 'Uso: airmon-ng start <interfaz>';
      if (args[1] !== 'wlan0') return `${args[1]}: no existe esa interfaz (mira iwconfig)`;
      if (st.mon) return 'wlan0 ya está en modo monitor como wlan0mon';
      st.mon = true;
      return `PHY     Interface   Driver      Chipset
phy0    wlan0       rt2800usb   Ralink Technology, Corp. RT5370
                (mac80211 monitor mode vif enabled for [phy0]wlan0 on [phy0]wlan0mon)
                (mac80211 station mode vif disabled for [phy0]wlan0)`;
    case 'airodump-ng': {
      if (!args[0]) return 'Uso: airodump-ng <interfaz>';
      if (args[0] === 'wlan0' && !st.mon) return 'wlan0 está en modo Managed: para escanear tiene que estar en modo monitor (airmon-ng).';
      if (args[0] !== 'wlan0mon' || !st.mon) return `${args[0]}: no existe esa interfaz (mira iwconfig)`;
      return ` CH 11 ][ Elapsed: 18 s ][ 2026-12-16 10:47\n\n BSSID              PWR  Beacons  #Data  CH  ENC   CIPHER  AUTH  ESSID\n\n` +
        APS.map((a, i) => ` ${a.bssid}  ${padL(a.pwr, 3)}  ${padL(180 - i * 17, 7)}  ${padL([37, 12, 54, 3, 8, 2, 0, 1][i], 5)}  ${padL(a.ch, 2)}  ${pad(a.enc, 4)}  ${pad(a.cipher, 6)}  ${pad(a.auth, 4)}  ${a.essid}`).join('\n');
    }
    case 'conectar': {
      if (!args[0]) return 'Uso: conectar <BSSID>   (ej.: conectar AA:BB:CC:DD:EE:FF)';
      const want = args[0].toUpperCase().replace(/[^0-9A-F]/g, '');
      const a = APS.find((x) => x.bssid.replace(/:/g, '') === want);
      if (!a) return `No se ve ningún punto de acceso con BSSID ${args[0]} (mira airodump-ng)`;
      const b = a.bssid.toLowerCase();
      const head = `wlan0: SME: Trying to authenticate with ${b} (SSID='${a.essid}' freq=${freq(a.ch)} MHz)\nwlan0: Associated with ${b}`;
      if (!a.cert) return `${head}\n-- ${a.enc === 'OPN' ? 'red abierta: no hay certificado que comprobar' : `${a.auth === 'SAE' ? 'WPA3' : 'WPA2'}-Personal: pide una contraseña compartida, no hay certificado`}. Conexión cortada --`;
      return `${head}
wlan0: CTRL-EVENT-EAP-STARTED EAP authentication started
wlan0: CTRL-EVENT-EAP-METHOD EAP vendor 0 method 25 (PEAP) selected
wlan0: CTRL-EVENT-EAP-PEER-CERT depth=1 subject='/C=ES/O=FNMT-RCM/OU=AC FNMT-RCM' hash=${a.cert[0]}
wlan0: CTRL-EVENT-EAP-PEER-CERT depth=0 subject='/C=ES/O=IES Rio Claro/CN=radius.iesrioclaro.es' hash=${a.cert[1]}
-- conexión cortada antes de enviar usuario y contraseña --`;
    }
    default: return `${cmd}: orden no encontrada (escribe help)`;
  }
}

function terminal(): HTMLElement {
  const st = { mon: false };
  const out = h('pre', { class: 'term-out', role: 'log', 'aria-live': 'polite' }, 'Escribe help para ver los comandos.\n');
  const input = h('input', { type: 'text', class: 'term-in', 'aria-label': 'Comando', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }) as HTMLInputElement;
  const form = h('form', { class: 'term-line', onsubmit: (e: Event) => {
    e.preventDefault();
    const res = run(input.value, st);
    if (res === '\f') out.textContent = '';
    else out.textContent += `laura@kali:~$ ${input.value}\n${res ? `${res}\n` : ''}`;
    input.value = '';
    out.scrollTop = out.scrollHeight;
  } }, h('span', { 'aria-hidden': 'true' }, 'laura@kali:~$'), input);
  return h('div', { class: 'term' }, out, form);
}

export const m4: Challenge = {
  id: 'm4',
  title: 'La wifi gemela',
  difficulty: 'dificil',
  category: 'Redes',
  story: [
    'Alguien ha montado un punto de acceso falso que se hace pasar por la wifi del alumnado. Lo ha hecho bien: mismo nombre, mismo cifrado, mismo fabricante en el BSSID y un certificado con los mismos nombres que el de verdad.',
    'Tienes un portátil con Kali Linux y una antena USB (terminal simulada). ¿Cuál es el BSSID del punto de acceso falso?',
  ],
  render(el) {
    el.append(
      h('div', { class: 'card' },
        h('b', {}, 'Tablón del instituto'),
        h('p', {}, `Wifi del alumnado: ${ALU} (WPA2-Enterprise, PEAP, entra con tu usuario del aula virtual). Hay varias antenas por el edificio. Antes de aceptar el certificado del servidor, comprueba que su huella SHA-256 es:`),
        h('p', { class: 'mono', style: 'word-break:break-all;font-size:.85rem' }, GOOD.toUpperCase().match(/../g)!.join(':'))),
      terminal());
  },
  hints: [
    'Empieza por iwconfig. Para escanear, la tarjeta tiene que estar en modo monitor; después prueba a conectarte a cada antena de la wifi del alumnado y mira su certificado.',
    'Los nombres del certificado se pueden copiar; la huella (hash) no. Compárala ENTERA con la del tablón: el log la da en minúsculas y sin dos puntos, y la falsa empieza y acaba igual que la buena.',
  ],
  answerHelp: 'El BSSID, con o sin los dos puntos.',
  lesson: 'Un evil twin bien montado copia el nombre, el cifrado, el fabricante (las 3 primeras parejas del BSSID) y hasta los nombres del certificado, y además se pone cerca para tener la mejor señal. Lo único que no puede copiar es la huella del certificado, porque no tiene su clave privada. Por eso hay que configurar el certificado (o su huella) y comprobarlo entero, no solo el principio y el final.',
  tip: 'Al conectarte a una wifi del trabajo o del instituto, configura el certificado del servidor y no aceptes nunca uno «no verificado».',
};
