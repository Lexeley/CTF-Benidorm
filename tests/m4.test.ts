import { expect, test } from 'vitest';
import { run } from '../src/challenges/movil/m4-wifi';

test('m4: escanear exige modo monitor y conectar da la huella de cada AP', () => {
  const st = { mon: false };
  expect(run('airodump-ng wlan0', st)).toMatch(/modo monitor/);
  run('airmon-ng start wlan0', st);
  expect(run('airodump-ng wlan0mon', st)).toMatch('3C:84:6A:11:20:0F');
  expect(run('conectar 3c846a11200f', st)).toMatch('hash=89947547fc6d');
  expect(run('conectar 3C:84:6A:11:20:05', st)).toMatch('hash=8994754723b9');
  expect(run('conectar 7A:10:EE:32:9B:40', st)).toMatch(/no hay certificado/);
});
