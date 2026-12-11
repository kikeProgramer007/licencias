import { z } from 'zod';
import { FORMATO_CLAVE_SISTEMA, FORMATO_PREFIJO } from '../firma/formatos.js';

export const crearSistemaSchema = z.object({
  clave: z.string().trim().toLowerCase().regex(FORMATO_CLAVE_SISTEMA, 'Solo minúsculas, números y guiones (ej: farmacia)').max(40),
  nombre: z.string().trim().min(2, 'Escribe el nombre del sistema').max(120),
  prefijoSerial: z.string().trim().toUpperCase().regex(FORMATO_PREFIJO, 'De 2 a 6 letras (ej: FARM)'),
  descripcion: z.string().trim().max(500).default(''),
});
export type CrearSistemaDto = z.infer<typeof crearSistemaSchema>;

/** La clave y el prefijo no se cambian: ya están dentro de los seriales y certificados entregados. */
export const editarSistemaSchema = z.object({
  nombre: z.string().trim().min(2).max(120).optional(),
  descripcion: z.string().trim().max(500).optional(),
  activo: z.boolean().optional(),
});
export type EditarSistemaDto = z.infer<typeof editarSistemaSchema>;
