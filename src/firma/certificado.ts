import { createPrivateKey, createPublicKey, sign, verify, type KeyObject } from 'node:crypto';

/**
 * Certificado de activación: lo que cada sistema guarda y verifica SIN internet.
 *
 *   base64url(JSON del contenido) + "." + base64url(firma Ed25519)
 *
 * Cada sistema lleva solo la CLAVE PÚBLICA: puede comprobar la firma, pero no crear
 * certificados. La clave privada vive únicamente en este servicio (y en tu PC para el plan B).
 * Mismo formato que scripts/activacion-manual.mjs: si cambias uno, cambia el otro.
 */
export interface ContenidoCertificado {
  /** Versión del formato */
  v: 1;
  /** Clave del sistema (ej: "farmacia"): el certificado de un sistema no sirve en otro. */
  sistema: string;
  serial: string;
  /** Nombre de la empresa cliente: el sistema lo muestra fijo. */
  empresa: string;
  /** Código de equipo de la PC */
  equipo: string;
  /** Fecha de emisión (ISO) */
  emitido: string;
}

export function leerClavePrivada(texto: string): KeyObject {
  // Acepta el PEM tal cual (con saltos de línea o con \n escritos) o el PEM en base64 (una sola línea, ideal para .env).
  const pem = texto.includes('-----BEGIN') ? texto.replace(/\\n/g, '\n') : Buffer.from(texto, 'base64').toString('utf8');
  const clave = createPrivateKey(pem);
  if (clave.asymmetricKeyType !== 'ed25519') throw new Error('LICENCIAS_CLAVE_PRIVADA debe ser una clave Ed25519');
  return clave;
}

export function clavePublicaPem(privada: KeyObject): string {
  return createPublicKey(privada).export({ type: 'spki', format: 'pem' }).toString();
}

export function firmarCertificado(contenido: ContenidoCertificado, privada: KeyObject): string {
  const datos = Buffer.from(JSON.stringify(contenido), 'utf8');
  const firma = sign(null, datos, privada);
  return `${datos.toString('base64url')}.${firma.toString('base64url')}`;
}

/** Devuelve el contenido si la firma es válida; null si no. (Cada sistema hace lo mismo.) */
export function verificarCertificado(certificado: string, publica: KeyObject | string): ContenidoCertificado | null {
  const [datos, firma] = certificado.trim().split('.');
  if (!datos || !firma) return null;
  try {
    const bytes = Buffer.from(datos, 'base64url');
    if (!verify(null, bytes, publica, Buffer.from(firma, 'base64url'))) return null;
    return JSON.parse(bytes.toString('utf8')) as ContenidoCertificado;
  } catch {
    return null;
  }
}
