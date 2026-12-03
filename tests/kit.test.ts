import { describe, expect, it, test } from 'vitest';
import { b64decode, b64encode, caesar, vigenere, hashType, hexDecode, hexEncode, inspectUrl, toDms, urlDecode } from '../src/kit/codec';

describe('Kit', () => {
  it('base64 / hex con UTF-8', () => {
    expect(b64decode(b64encode('Ñandú ✓'))).toBe('Ñandú ✓');
    expect(hexDecode(hexEncode('hola'))).toBe('hola');
    expect(hexEncode('A')).toBe('41');
    expect(hexDecode('0x68 0x69')).toBe('hi');
  });
  it('url y césar', () => {
    expect(urlDecode('Kira%2A2025+x')).toBe('Kira*2025 x');
    expect(caesar('Hola, Zz', 3)).toBe('Krod, Cc');
    expect(caesar(caesar('secreto', 7), -7)).toBe('secreto');
  });
  it('vigenère', () => {
    expect(vigenere('attack at dawn', 'lemon')).toBe('lxfopv ef rnhr');
    expect(vigenere(vigenere('Hola Mundo', 'kira'), 'kira', true)).toBe('Hola Mundo');
  });
  it('tipo de hash', () => {
    expect(hashType('e10adc3949ba59abbe56e057f20f883e')).toBe('MD5');
    expect(hashType('xyz')).toBeNull();
  });
  it('inspector de URL', () => {
    const i = inspectUrl('https://banconorte.es.verificacion-cuentas.net/login?x=1');
    expect(i.registrable).toBe('verificacion-cuentas.net');
    expect(i.subdomain).toBe('banconorte.es');
    expect(i.warnings.length).toBeGreaterThan(0);
    expect(inspectUrl('https://www.ejemplo.com.es/a').registrable).toBe('ejemplo.com.es');
    expect(inspectUrl('http://x.es').warnings.some((w) => w.includes('http'))).toBe(true);
  });
  it('coordenadas en GMS', () => {
    expect(toDms(40.424, 'N', 'S')).toBe(`40° 25' 26.4" N`);
  });
});

test('e8: la cámara se delata por fabricante y puertos', async () => {
  const { ouiVendor } = await import('../src/kit/index');
  const { DEVICES, scan } = await import('../src/challenges/escritorio/e8-camara');
  const cam = DEVICES.find((d) => d.ip === '192.168.1.37')!;
  expect(ouiVendor(cam.mac)).toMatch('cámaras');
  expect(scan(cam)).toMatch('554/tcp');
  expect(DEVICES.filter((d) => /cámara/.test(ouiVendor(d.mac) ?? '')).length).toBe(1);
});
