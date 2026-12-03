import type { Challenge } from '../../core/types';
import { e1 } from './e1-hashes';
import { e2 } from './e2-osint';
import { e3 } from './e3-phishing';
import { e4 } from './e4-metadatos';
import { e5 } from './e5-cifrado';
import { e6 } from './e6-paquetes';
import { e7 } from './e7-auditoria';
import { e8 } from './e8-camara';

export const escritorio: Challenge[] = [e1, e4, e2, e3, e5, e6, e8, e7];
