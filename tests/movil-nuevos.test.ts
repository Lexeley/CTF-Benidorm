import { expect, test } from 'vitest';
import { shownDistance } from '../src/challenges/movil/m6-ubicacion';
import { sh } from '../src/challenges/movil/m8-sim';
import { adb } from '../src/challenges/movil/m9-adb';

test('m6: distancia redondeada y «a menos de 1 km» de cerca', () => {
  expect(shownDistance(0, 0)).toBe('a 2,4 km');
  expect(shownDistance(3000, 2400)).toBe('a 1,4 km');
  expect(shownDistance(1500, 1200)).toBe('a menos de 1 km');
});

test('m8: grep y tuberías encuentran el reset por SMS', () => {
  expect(sh('grep sms_code auth.log | head -n 1')).toMatch('"ip":"203.0.113.91"');
  expect(sh('cat operadora.csv | grep -i duplicado')).toMatch('02:41');
  expect(sh('wc -l nada.txt')).toMatch(/No existe/);
});

test('m9: la app espía y su conexión en /proc/net/tcp', () => {
  expect(adb('adb shell pm list packages -3')).toMatch('com.android.systemsync.service');
  expect(adb('adb shell dumpsys package com.android.systemsync.service')).toMatch('userId=10247');
  expect(adb('adb   shell cat /proc/net/tcp')).toMatch('397100CB:20FB 01 00000000:00000000 00:00000000 00000000 10247');
});

test('m9: ayudas para no perderse', () => {
  expect(adb('adb shell ls')).toMatch('proc');
  expect(adb('adb shell ls /proc')).toMatch('net');
  expect(adb('adb shell ls package:com.android.systemsync.service')).toMatch('dumpsys package');
  expect(adb('adb shell dumpsys package package:com.android.systemsync.service')).toMatch('userId=10247');
  expect(adb('sudo adb shell ls')).toMatch('No hace falta sudo');
});
