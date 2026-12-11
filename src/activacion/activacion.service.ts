import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { FirmaService } from '../firma/firma.service.js';
import { FORMATO_SERIAL } from '../firma/formatos.js';

export interface DatosActivacion {
  /** Clave del sistema que pide la activación. null = activación manual (vale la del serial). */
  sistema: string | null;
  serial: string;
  equipo: string;
  nombrePc: string;
  instalacion: string;
  version: string;
  ip: string;
  origen: 'en_linea' | 'manual';
}

export interface ResultadoActivacion {
  /** Lo que el sistema guarda y verifica sin internet. */
  certificado: string;
  serial: string;
  sistema: string;
  empresa: string;
  /** true = esta PC ya estaba activada (reinstalación o actualización): no ocupa otro lugar. */
  yaEstabaActivada: boolean;
}

@Injectable()
export class ActivacionService {
  private readonly log = new Logger('Activacion');

  constructor(
    private readonly prisma: PrismaService,
    private readonly firma: FirmaService,
  ) {}

  /**
   * Activa un serial en una PC.
   * - La misma PC puede activarse las veces que quiera (reinstalar, actualizar): recibe su certificado de nuevo.
   * - Una PC nueva solo entra si quedan lugares (maxActivaciones). Si no, hay que liberar la anterior.
   */
  async activar(d: DatosActivacion): Promise<ResultadoActivacion> {
    const noValido = 'El serial no es válido. Revísalo o comunícate con el proveedor del sistema.';
    if (!FORMATO_SERIAL.test(d.serial)) throw new NotFoundException(noValido);

    const licencia = await this.prisma.licencia.findUnique({ where: { serial: d.serial }, include: { sistema: true } });
    if (!licencia) throw new NotFoundException(noValido);
    // Un serial de otro sistema no sirve (ej: un serial de farmacia en el sistema de restaurante).
    if (d.sistema !== null && licencia.sistema.clave !== d.sistema) throw new NotFoundException(noValido);
    if (!licencia.sistema.activo) throw new ForbiddenException('Este sistema ya no admite activaciones nuevas. Comunícate con el proveedor del sistema.');
    if (licencia.estado === 'revocada') throw new ForbiddenException('Este serial fue desactivado. Comunícate con el proveedor del sistema.');

    const resultado = await this.prisma.$transaction(async (tx) => {
      // Bloquea la licencia mientras se decide: dos activaciones a la vez no pueden pasarse del límite.
      await tx.$queryRaw`SELECT id FROM licencia WHERE id = ${licencia.id} FOR UPDATE`;

      const vigentes = await tx.activacion.findMany({ where: { licenciaId: licencia.id, liberadaEn: null } });
      const misma = vigentes.find((a) => a.equipo === d.equipo);
      if (misma) {
        await tx.activacion.update({
          where: { id: misma.id },
          data: { ultimaVezEn: new Date(), nombrePc: d.nombrePc || misma.nombrePc, instalacion: d.instalacion || misma.instalacion, version: d.version || misma.version, ip: d.ip },
        });
        return { yaEstabaActivada: true };
      }
      if (vigentes.length >= licencia.maxActivaciones) {
        throw new ConflictException(
          'Este serial ya está activado en otra PC. Si cambiaste de computadora, comunícate con el proveedor del sistema para liberarlo.',
        );
      }
      await tx.activacion.create({
        data: { licenciaId: licencia.id, equipo: d.equipo, nombrePc: d.nombrePc, instalacion: d.instalacion, version: d.version, ip: d.ip, origen: d.origen },
      });
      return { yaEstabaActivada: false };
    });

    this.log.log(`${resultado.yaEstabaActivada ? 'Reactivada' : 'Activada'} ${d.serial} (${licencia.sistema.clave} · ${licencia.empresa}) en ${d.equipo} ${d.nombrePc} [${d.origen}]`);
    return {
      certificado: this.firma.emitir({ sistema: licencia.sistema.clave, serial: licencia.serial, empresa: licencia.empresa, equipo: d.equipo }),
      serial: licencia.serial,
      sistema: licencia.sistema.clave,
      empresa: licencia.empresa,
      yaEstabaActivada: resultado.yaEstabaActivada,
    };
  }

  /** Libera una activación (la PC ya no se usa): deja el lugar libre para otra PC. */
  async liberar(id: number) {
    const a = await this.prisma.activacion.findUnique({ where: { id } });
    if (!a) throw new NotFoundException('No existe esa activación');
    if (a.liberadaEn) return a;
    return this.prisma.activacion.update({ where: { id }, data: { liberadaEn: new Date() } });
  }
}
