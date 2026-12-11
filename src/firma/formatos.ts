import { randomInt } from 'node:crypto';

// Base32 de Crockford: sin I, L, O ni U (no se confunden al dictarlos o escribirlos).
const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Serial nuevo: PREFIJO-XXXXX-XXXXX-XXXXX (75 bits aleatorios). El prefijo es del sistema (ej: FARM). */
export function nuevoSerial(prefijo: string): string {
  const bloque = () => Array.from({ length: 5 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
  return `${prefijo}-${bloque()}-${bloque()}-${bloque()}`;
}

/** Corrige lo que el cliente pudo escribir distinto: minúsculas, espacios, O por 0, I/L por 1 (solo después del prefijo). */
export function normalizarSerial(texto: string): string {
  const t = texto.toUpperCase().replace(/[\s_]/g, '');
  const m = /^([A-Z]{2,6})-(.+)$/.exec(t);
  if (!m) return t;
  const cuerpo = m[2].replace(/-/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (cuerpo.length !== 15) return t;
  return `${m[1]}-${cuerpo.slice(0, 5)}-${cuerpo.slice(5, 10)}-${cuerpo.slice(10)}`;
}

export const FORMATO_SERIAL = /^[A-Z]{2,6}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/;
/** Prefijo de serial de un sistema: 2 a 6 letras. */
export const FORMATO_PREFIJO = /^[A-Z]{2,6}$/;
/** Clave de un sistema: minúsculas, números y guiones (ej: "farmacia", "restaurante-pos"). */
export const FORMATO_CLAVE_SISTEMA = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Código de equipo: 16 caracteres hexadecimales en 4 grupos (XXXX-XXXX-XXXX-XXXX). */
export function normalizarEquipo(texto: string): string {
  const hex = texto.toUpperCase().replace(/[^0-9A-F]/g, '');
  return hex.length === 16 ? hex.match(/.{4}/g)!.join('-') : texto.trim().toUpperCase();
}

export const FORMATO_EQUIPO = /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/;

/** Compara versiones x.y.z: >0 si a es más nueva que b. */
export function compararVersiones(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export const FORMATO_VERSION = /^\d+\.\d+\.\d+$/;
