import { z } from 'zod';
import { FORMATO_EQUIPO, normalizarEquipo, normalizarSerial } from '../firma/formatos.js';

const sistema = z.string().trim().toLowerCase().min(1, 'Indica el sistema (ej: farmacia)').max(40);
const serial = z.string().trim().min(1, 'Escribe el serial').max(40).transform(normalizarSerial);
const equipo = z
  .string()
  .trim()
  .transform(normalizarEquipo)
  .refine((e) => FORMATO_EQUIPO.test(e), 'Código de equipo no válido (formato XXXX-XXXX-XXXX-XXXX)');

/** Lo que manda cada sistema al activarse. */
export const activarSchema = z.object({
  /** Clave del sistema que se activa (ej: "farmacia"). */
  sistema,
  serial,
  equipo,
  nombrePc: z.string().trim().max(100).default(''),
  instalacion: z.string().trim().max(100).default(''),
  version: z.string().trim().max(20).default(''),
});
export type ActivarDto = z.infer<typeof activarSchema>;

/** Plan B: el administrador genera la activación con el código de equipo que le mandó el cliente. */
export const activacionManualSchema = z.object({
  serial,
  equipo,
  nombrePc: z.string().trim().max(100).default(''),
});
export type ActivacionManualDto = z.infer<typeof activacionManualSchema>;
