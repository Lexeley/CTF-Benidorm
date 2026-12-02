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

// Conexiones de red (netstat -tne): con el uid de la app que las abrió.
const NETSTAT = [
  'Proto  Local                 Remoto               Estado       Uid',
  'tcp    192.168.0.10:41458    198.51.100.23:443    ESTABLISHED  10180',
  'tcp    192.168.0.10:47108    192.0.2.18:5228      ESTABLISHED  10094',
  'tcp    192.168.0.10:40506    192.0.2.140:9339     ESTABLISHED  10201',
  'tcp    192.168.0.10:50450    203.0.113.57:8443    ESTABLISHED  10247',
  'tcp    192.168.0.10:36128    198.51.100.77:443    TIME_WAIT    10192',
  'tcp    127.0.0.1:5037        0.0.0.0:*            LISTEN       10247',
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

export function shell(input: string): string {
  // Se acepta también con «adb shell» delante, por costumbre.
  const c = input.trim().replace(/\s+/g, ' ').replace(/^adb shell /, '');
  if (c === 'help') return `Comandos:
  pm list packages [-3]          (-3: solo las instaladas por el usuario)
  dumpsys package <paquete>
  dumpsys device_policy          (apps con permisos de administrador)
  dumpsys accessibility
  netstat                        conexiones de red abiertas (y el uid de la app de cada una)
  ls <carpeta>                   (ej.: ls /)
  cat <fichero>
  clear`;
  if (c === 'clear') return '\f';
  if (c.startsWith('sudo') || c === 'su') return 'su: permiso denegado (el móvil no está rooteado; no hace falta para este reto).';
  const s = c.replace(/package:/g, ''); // por si copian la línea de pm list packages
  if (s === 'pm list packages -3') return PKGS.map((p) => `package:${p.name}`).join('\n');
  if (s === 'pm list packages') return [...SYSTEM, ...PKGS.map((p) => p.name)].sort().map((n) => `package:${n}`).join('\n');
  if (s.startsWith('dumpsys package ')) return dumpsys(s.slice(16));
  if (s === 'dumpsys device_policy') return 'Device Policy Manager:\n  Enabled Device Admins (User 0):\n    com.android.systemsync.service/.r.AdminReceiver:\n      uid=10247\n      policies: force-lock wipe-data disable-camera';
  if (s === 'dumpsys accessibility') return 'ACCESSIBILITY MANAGER:\n  Enabled services: {com.x8bit.bitwarden/com.x8bit.bitwarden.Accessibility.AccessibilityService}';
  if (/^netstat( -[a-z]+)?$/.test(s)) return NETSTAT.join('\n');
  if (s === 'ls' || s === 'ls /') return 'acct  data  proc  sdcard  system  vendor';
  if (s === 'ls /proc') return '1  412  1288  cpuinfo  meminfo  net  self  uptime  version';
  if (s.startsWith('ls ')) return /^ls [a-z]+\.[a-z.]+$/.test(s)
    ? `ls: ${s.slice(3)}: No such file or directory (para ver una app usa dumpsys package <paquete>)`
    : `ls: ${s.slice(3)}: Permission denied`;
  if (s.startsWith('cat ')) return `cat: ${s.slice(4)}: Permission denied`;
  return `/system/bin/sh: ${s.split(' ')[0]}: inaccessible or not found (escribe help)`;
}

export const m9: Challenge = {
  id: 'm9',
  title: 'El espía en el bolsillo',
  difficulty: 'dificil',
  category: 'Forense',
  story: [
    'El móvil de Laura va lento, se calienta y la batería le dura la mitad. Alguien de su entorno le ha comentado cosas que solo podría saber leyendo sus mensajes. Sospecha que le han instalado una app espía (stalkerware).',
    'Con su permiso, abres una terminal en su móvil (simulada). Encuentra la app espía y averigua a qué IP y puerto está enviando los datos.',
  ],
  render(el) {
    el.append(terminal('a54x:/ $', shell));
  },
  hints: [
    'Lista solo las apps instaladas por el usuario y busca la que se hace pasar por una app del sistema y no viene de la tienda (installerPackageName). Apunta su userId. La de la linterna es un cebo.',
    'En netstat, busca la conexión ESTABLISHED cuyo Uid es el userId de la app espía. La dirección remota es la respuesta (la LISTEN de 127.0.0.1 es local, no sale del móvil).',
  ],
  answerHelp: 'IP:puerto (ej.: 192.0.2.1:443).',
  lesson: 'El stalkerware se disfraza con nombres de sistema, se instala fuera de la tienda y se hace administrador del dispositivo para que no lo puedas desinstalar. Se detecta igual que lo has hecho: apps de usuario con nombre de sistema, instaladas sin tienda, con permisos de SMS, micrófono y ubicación, y conexiones a servidores raros. Si te pasa, antes de borrarla pide ayuda (quien la instaló se dará cuenta) y guarda las pruebas para denunciar.',
  tip: 'Pon un PIN que nadie más sepa, revisa en Ajustes > Seguridad qué apps son administradoras del dispositivo y deja activado Google Play Protect.',
};
