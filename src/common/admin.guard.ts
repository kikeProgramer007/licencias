import { createHash, timingSafeEqual } from 'node:crypto';
import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { config } from '../config.js';

const huella = (texto: string) => createHash('sha256').update(texto).digest();

/** Rutas /api/admin/*: piden  Authorization: Bearer <ADMIN_TOKEN>. */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const cabecera = req.headers.authorization ?? '';
    const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7).trim() : '';
    if (!token || !timingSafeEqual(huella(token), huella(config().adminToken))) {
      throw new UnauthorizedException('Token de administrador no válido');
    }
    return true;
  }
}
