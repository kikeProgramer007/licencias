import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Límite simple de intentos fallidos por IP (en memoria).
 * Evita que alguien pruebe seriales al azar contra el servicio.
 */
export class LimiteIntentos {
  private readonly fallos = new Map<string, { cantidad: number; desde: number }>();

  constructor(
    private readonly maximo = 10,
    private readonly ventanaMs = 15 * 60_000,
  ) {}

  verificar(clave: string) {
    const r = this.fallos.get(clave);
    if (!r) return;
    if (Date.now() - r.desde > this.ventanaMs) {
      this.fallos.delete(clave);
      return;
    }
    if (r.cantidad >= this.maximo) {
      throw new HttpException('Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  registrarFallo(clave: string) {
    const r = this.fallos.get(clave);
    if (!r || Date.now() - r.desde > this.ventanaMs) this.fallos.set(clave, { cantidad: 1, desde: Date.now() });
    else r.cantidad++;
    if (this.fallos.size > 10_000) this.fallos.clear(); // por si acaso: no crecer sin límite
  }

  registrarExito(clave: string) {
    this.fallos.delete(clave);
  }
}
