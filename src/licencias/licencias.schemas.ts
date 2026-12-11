import { z } from 'zod';

const clave = z.string().trim().toLowerCase().min(1, 'Indica el sistema (ej: farmacia)').max(40);

export const crearLicenciaSchema = z.object({
  /** Clave del sistema (ej: "farmacia"). */
  sistema: clave,
  empresa: z.string().trim().min(2, 'Escribe el nombre de la empresa').max(120),
  contacto: z.string().trim().max(120).default(''),
  telefono: z.string().trim().max(40).default(''),
  notas: z.string().trim().max(1000).default(''),
  maxActivaciones: z.number().int().min(1).max(50).default(1),
});
export type CrearLicenciaDto = z.infer<typeof crearLicenciaSchema>;

export const editarLicenciaSchema = z.object({
  empresa: z.string().trim().min(2).max(120).optional(),
  contacto: z.string().trim().max(120).optional(),
  telefono: z.string().trim().max(40).optional(),
  notas: z.string().trim().max(1000).optional(),
  maxActivaciones: z.number().int().min(1).max(50).optional(),
  estado: z.enum(['activa', 'revocada']).optional(),
});
export type EditarLicenciaDto = z.infer<typeof editarLicenciaSchema>;

export const listarLicenciasSchema = z.object({
  /** Clave del sistema; vacío = todos. */
  sistema: clave.optional(),
  buscar: z.string().trim().max(100).optional(),
  estado: z.enum(['activa', 'revocada']).optional(),
});
export type ListarLicenciasDto = z.infer<typeof listarLicenciasSchema>;
