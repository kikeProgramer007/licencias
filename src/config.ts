import { resolve } from 'node:path';
import { z } from 'zod';

// Configuración leída de las variables de entorno (.env o docker-compose). Se valida al arrancar.
const esquema = z.object({
  DATABASE_URL: z.string().min(1, 'Falta DATABASE_URL'),
  PORT: z.coerce.number().int().positive().default(4000),
  ADMIN_TOKEN: z.string().min(32, 'ADMIN_TOKEN debe tener al menos 32 caracteres (usa: openssl rand -hex 32)'),
  LICENCIAS_CLAVE_PRIVADA: z.string().min(1, 'Falta LICENCIAS_CLAVE_PRIVADA (genérala con: npm run generar-claves)'),
  URL_PUBLICA: z.string().default(''),
  TRUST_PROXY: z.enum(['true', 'false']).default('false'),
  SWAGGER: z.enum(['true', 'false']).default('true'),
  DIR_VERSIONES: z.string().default('./datos/versiones'),
  MAX_INSTALADOR_MB: z.coerce.number().int().positive().default(500),
});

export interface Config {
  databaseUrl: string;
  puerto: number;
  adminToken: string;
  clavePrivada: string;
  /** Ej: https://licencias.midominio.com (sin / al final). Vacío = se arma con la dirección de la petición. */
  urlPublica: string;
  trustProxy: boolean;
  swagger: boolean;
  dirVersiones: string;
  maxInstaladorBytes: number;
}

let cache: Config | null = null;

export function config(): Config {
  if (cache) return cache;
  const r = esquema.safeParse(process.env);
  if (!r.success) {
    const errores = r.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Configuración incompleta:\n${errores}`);
  }
  const e = r.data;
  cache = {
    databaseUrl: e.DATABASE_URL,
    puerto: e.PORT,
    adminToken: e.ADMIN_TOKEN,
    clavePrivada: e.LICENCIAS_CLAVE_PRIVADA,
    urlPublica: e.URL_PUBLICA.replace(/\/+$/, ''),
    trustProxy: e.TRUST_PROXY === 'true',
    swagger: e.SWAGGER === 'true',
    dirVersiones: resolve(e.DIR_VERSIONES),
    maxInstaladorBytes: e.MAX_INSTALADOR_MB * 1024 * 1024,
  };
  return cache;
}
