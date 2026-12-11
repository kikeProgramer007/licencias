import { Global, Module } from '@nestjs/common';
import { FirmaService } from './firma.service.js';

@Global()
@Module({ providers: [FirmaService], exports: [FirmaService] })
export class FirmaModule {}
