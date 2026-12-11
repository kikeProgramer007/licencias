import { z } from 'zod';
import { FORMATO_VERSION } from '../firma/formatos.js';

const siNo = z.enum(['true', 'false']).transform((v) => v === 'true');
const sistema = z.string().trim().toLowerCase().min(1, 'Indica el sistema (ej: farmacia)').max(40);

/** Campos de texto que acompañan al archivo (multipart/form-data). */
export const subirVersionSchema = z.object({
  sistema,
  version: z.string().trim().regex(FORMATO_VERSION, 'La versión debe tener el formato 2.3.0'),
  notas: z.string().trim().max(5000).default(''),
  publicar: siNo.default(false),
  obligatoria: siNo.default(false),
});
export type SubirVersionDto = z.infer<typeof subirVersionSchema>;

export const editarVersionSchema = z.object({
  notas: z.string().trim().max(5000).optional(),
  publicada: z.boolean().optional(),
  obligatoria: z.boolean().optional(),
});
export type EditarVersionDto = z.infer<typeof editarVersionSchema>;

export const listarVersionesSchema = z.object({ sistema: sistema.optional() });
export type ListarVersionesDto = z.infer<typeof listarVersionesSchema>;

export const ultimaVersionSchema = z.object({
  sistema,
  /** Versión instalada (para responder si hay una más nueva). */
  actual: z.string().trim().regex(FORMATO_VERSION).optional(),
});
export type UltimaVersionDto = z.infer<typeof ultimaVersionSchema>;
