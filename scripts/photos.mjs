// Genera las fotos de los retos con EXIF GPS (e4: foto real sin su EXIF).
import { readFileSync, writeFileSync } from 'node:fs';
import piexif from 'piexifjs';
import { loadSecrets, root } from './secrets.mjs';

const { e4 } = loadSecrets().params;
// Foto real (recortada, sin metadatos originales): la base del reto e4.
const sunset = readFileSync(`${root}scripts/assets/atardecer.jpg`);

function withExif(img, p) {
  const gps = piexif.GPSHelper;
  const exif = piexif.dump({
    '0th': {
      [piexif.ImageIFD.Make]: 'samsung', [piexif.ImageIFD.Model]: 'Galaxy A54 5G',
      [piexif.ImageIFD.Software]: 'A546BXXS9CXK1', [piexif.ImageIFD.ImageDescription]: p.description,
      [piexif.ImageIFD.DateTime]: p.date,
    },
    Exif: { [piexif.ExifIFD.DateTimeOriginal]: p.date },
    GPS: p.lat == null ? {} : {
      [piexif.GPSIFD.GPSLatitudeRef]: (p.lat ?? 0) >= 0 ? 'N' : 'S', [piexif.GPSIFD.GPSLatitude]: gps.degToDmsRational(Math.abs(p.lat ?? 0)),
      [piexif.GPSIFD.GPSLongitudeRef]: (p.lon ?? 0) >= 0 ? 'E' : 'W', [piexif.GPSIFD.GPSLongitude]: gps.degToDmsRational(Math.abs(p.lon ?? 0)),
    },
  });
  return Buffer.from(piexif.insert(exif, img.toString('binary')), 'binary');
}

writeFileSync(`${root}src/generated/foto-portatil.jpg`, withExif(sunset, e4));
console.log('fotos: OK');
