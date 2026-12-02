import type { Challenge } from '../../core/types';
import { terminal } from '../../ui/sim';

interface Pkg { name: string; uid: number; ver: string; installer: string; perms: string[] }
const PKGS: Pkg[] = [
  { name: 'com.whatsapp', uid: 10180, ver: '2.24.25.78', installer: 'com.android.vending', perms: ['INTERNET', 'READ_CONTACTS', 'RECORD_AUDIO', 'CAMERA', 'ACCESS_FINE_LOCATION'] },
  { name: 'com.instagram.android', uid: 10192, ver: '358.0.0.51.97', installer: 'com.android.vending', perms: ['INTERNET', 'CAMERA', 'RECORD_AUDIO', 'ACCESS_COARSE_LOCATION'] },
  { name: 'com.supercell.brawlstars', uid: 10201, ver: '59.0', installer: 'com.android.vending', perms: ['INTERNET', 'VIBRATE'] },
  { name: 'com.x8bit.bitwarden', uid: 10215, ver: '2024.11.0', installer: 'com.android.vending', perms: ['INTERNET', 'BIND_ACCESSIBILITY_SERVICE', 'SYSTEM_ALERT_WINDOW'] },
  { name: 'com.spotify.music', uid: 10223, ver: '8.9.96.476', installer: 'com.android.vending', perms: ['INTERNET', 'FOREGROUND_SERVICE'] },
  { name: 'com.android.systemsync.service', uid: 10247, ver: '1.0.7', installer: 'null', perms: ['INTERNET', 'RECEIVE_BOOT_COMPLETED', 'READ_SMS', 'READ_CALL_LOG', 'RECORD_AUDIO', 'ACCESS_FINE_LOCATION', 'ACCESS_BACKGROUND_LOCATION', 'BIND_NOTIFICATION_LISTENER_SERVICE', 'BIND_DEVICE_ADMIN'] },
  { name: 'com.flashlight.led.free', uid: 10251, ver: '3.4', installer: 'com.android.vending', perms: ['CAMERA', 'INTERNET', 'ACCESS_COARSE_LOCATION'] },
];
const SYSTEM = ['android', 'com.android.settings', 'com.android.phone', 'com.android.systemui', 'com.google.android.gms', 'com.android.vending', 'com.google.android.inputmethod.latin', 'com.samsung.android.messaging'];

// /proc/net/tcp: IP en hex little-endian, puerto en hex. Local 192.168.0.10 = 0A00A8C0.
const TCP = [
  '  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode',
  '   0: 0A00A8C0:A1F2 176433C6:01BB 01 00000000:00000000 00:00000000 00000000 10180        0 88213',
  '   1: 0A00A8C0:B804 120200C0:146C 01 00000000:00000000 00:00000000 00000000 10094        0 73102',
  '   2: 0A00A8C0:9E3A 8C0200C0:247B 01 00000000:00000000 00:00000000 00000000 10201        0 91544',
  '   3: 0A00A8C0:C512 397100CB:20FB 01 00000000:00000000 00:00000000 00000000 10247        0 95021',
  '   4: 0A00A8C0:8D20 4D6433C6:01BB 06 00000000:00000000 03:00001A2B 00000000 10192        0 0',
  '   5: 0100007F:13AD 00000000:0000 0A 00000000:00000000 00:00000000 00000000 10247        0 95018',
];

function dumpsys(name: string): string {
  const p = PKGS.find((x) => x.name === name);
  if (!p) return SYSTEM.includes(name) ? `Package [${name}]:\n  userId=1000\n  flags=[ SYSTEM HAS_CODE ]` : `Unable to find package: ${name}`;
  return `Package [${p.name}]:
  userId=${p.uid}
  versionName=${p.ver}
  installerPackageName=${p.installer}
  firstInstallTime=${p.uid === 10247 ? '2026-11-28 23:14:02' : '2025-09-02 18:40:11'}
  flags=[ HAS_CODE ALLOW_BACKUP ]
  requested permissions:
${p.perms.map((x) => `    android.permission.${x}`).join('\n')}`;
}

export function adb(input: string): string {
  const c = input.trim().replace(/\s+/g, ' ');
  if (c === 'help') return `Comandos:
  adb devices
  adb shell pm list packages [-3]          (-3: solo las instaladas por el usuario)
  adb shell dumpsys package <paquete>
  adb shell dumpsys device_policy          (apps con permisos de administrador)
  adb shell dumpsys accessibility
  adb shell ls <carpeta>                   (ej.: adb shell ls /)
  adb shell cat <fichero>
  clear

Android es Linux: lo que pasa en el sistema (procesos, red…) se puede leer como ficheros dentro de /proc.`;
  if (c === 'clear') return '\f';
  if (c === 'adb devices') return 'List of devices attached\nR58W21ABCDE\tdevice';
  if (c.startsWith('sudo')) return 'No hace falta sudo: escribe directamente adb shell <comando>.';
  if (!c.startsWith('adb shell ')) return c.startsWith('adb') ? 'Uso: adb shell <comando> (escribe help)' : `${c.split(' ')[0]}: orden no encontrada (escribe help)`;
  const s = c.slice(10).replace(/package:/g, ''); // por si copian la línea de pm list packages
  if (s === 'pm list packages -3') return PKGS.map((p) => `package:${p.name}`).join('\n');
  if (s === 'pm list packages') return [...SYSTEM, ...PKGS.map((p) => p.name)].sort().map((n) => `package:${n}`).join('\n');
  if (s.startsWith('dumpsys package ')) return dumpsys(s.slice(16));
  if (s === 'dumpsys device_policy') return 'Device Policy Manager:\n  Enabled Device Admins (User 0):\n    com.android.systemsync.service/.r.AdminReceiver:\n      uid=10247\n      policies: force-lock wipe-data disable-camera';
  if (s === 'dumpsys accessibility') return 'ACCESSIBILITY MANAGER:\n  Enabled services: {com.x8bit.bitwarden/com.x8bit.bitwarden.Accessibility.AccessibilityService}';
  if (s === 'ls /proc/net') return 'arp  dev  route  tcp  tcp6  udp  udp6  unix';
  if (s === 'cat /proc/net/tcp') return TCP.join('\n');
  if (s === 'cat /proc/net/tcp6') return TCP[0];
  if (s === 'cat /proc/net/udp' || s === 'cat /proc/net/udp6') return '  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode';
  if (s === 'ls' || s === 'ls /') return 'acct  data  proc  sdcard  system  vendor';
  if (s === 'ls /proc') return '1  412  1288  cpuinfo  meminfo  net  self  uptime  version';
  if (s.startsWith('ls ')) return /^ls [a-z]+\.[a-z.]+$/.test(s)
    ? `ls: ${s.slice(3)}: No such file or directory (para ver una app usa adb shell dumpsys package <paquete>)`
    : `ls: ${s.slice(3)}: Permission denied`;
  if (s.startsWith('cat ')) return `cat: ${s.slice(4)}: Permission denied`;
  return `/system/bin/sh: ${s.split(' ')[0]}: inaccessible or not found`;
}

export const m9: Challenge = {
  id: 'm9',
  title: 'El espía en el bolsillo',
  difficulty: 'dificil',
  category: 'Forense',
  story: [
    'El móvil de Laura va lento, se calienta y la batería le dura la mitad. Alguien de su entorno le ha comentado cosas que solo podría saber leyendo sus mensajes. Sospecha que le han instalado una app espía (stalkerware).',
    'Con su permiso, conectas su móvil por USB a tu portátil con la depuración activada (terminal simulada). Encuentra la app espía y averigua a qué IP y puerto está enviando los datos.',
  ],
  render(el) {
    el.append(terminal('tú@portátil:~$', adb));
  },
  hints: [
    'Lista solo las apps instaladas por el usuario. ¿Cuál se hace pasar por una app del sistema? Mira quién la instaló (installerPackageName) y su userId; la de la linterna es un cebo.',
    'Las conexiones abiertas están en /proc/net/tcp, con el uid de cada app. La IP va en hexadecimal y al revés (little-endian): 0A00A8C0 → 0A.00.A8.C0 → al revés C0.A8.00.0A → 192.168.0.10. El puerto va en hexadecimal normal. Busca la conexión establecida (st 01) de ese uid.',
  ],
  answerHelp: 'IP:puerto (ej.: 192.0.2.1:443).',
  lesson: 'El stalkerware se disfraza con nombres de sistema, se instala fuera de la tienda y se hace administrador del dispositivo para que no lo puedas desinstalar. Se detecta igual que lo has hecho: apps de usuario con nombre de sistema, instaladas sin tienda, con permisos de SMS, micrófono y ubicación, y conexiones a servidores raros. Si te pasa, antes de borrarla pide ayuda (quien la instaló se dará cuenta) y guarda las pruebas para denunciar.',
  tip: 'Pon un PIN que nadie más sepa, revisa en Ajustes > Seguridad qué apps son administradoras del dispositivo y deja activado Google Play Protect.',
};
