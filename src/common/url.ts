import type { Request } from 'express';
import { config } from '../config.js';

/** Dirección pública del servicio (para armar los enlaces de descarga). */
export function urlBase(req: Request): string {
  return config().urlPublica || `${req.protocol}://${req.get('host')}`;
}

export function ipDe(req: Request): string {
  return (req.ip ?? '').replace(/^::ffff:/, '');
}
