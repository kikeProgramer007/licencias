-- CreateEnum
CREATE TYPE "estado_licencia" AS ENUM ('activa', 'revocada');

-- CreateEnum
CREATE TYPE "origen_activacion" AS ENUM ('en_linea', 'manual');

-- CreateTable
CREATE TABLE "sistema" (
    "id" SERIAL NOT NULL,
    "clave" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "prefijo_serial" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL DEFAULT '',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sistema_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "licencia" (
    "id" SERIAL NOT NULL,
    "sistema_id" INTEGER NOT NULL,
    "serial" TEXT NOT NULL,
    "empresa" TEXT NOT NULL,
    "contacto" TEXT NOT NULL DEFAULT '',
    "telefono" TEXT NOT NULL DEFAULT '',
    "notas" TEXT NOT NULL DEFAULT '',
    "max_activaciones" INTEGER NOT NULL DEFAULT 1,
    "estado" "estado_licencia" NOT NULL DEFAULT 'activa',
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizada_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "licencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activacion" (
    "id" SERIAL NOT NULL,
    "licencia_id" INTEGER NOT NULL,
    "equipo" TEXT NOT NULL,
    "nombre_pc" TEXT NOT NULL DEFAULT '',
    "instalacion" TEXT NOT NULL DEFAULT '',
    "version" TEXT NOT NULL DEFAULT '',
    "ip" TEXT NOT NULL DEFAULT '',
    "origen" "origen_activacion" NOT NULL DEFAULT 'en_linea',
    "activada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultima_vez_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "liberada_en" TIMESTAMP(3),

    CONSTRAINT "activacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "version" (
    "id" SERIAL NOT NULL,
    "sistema_id" INTEGER NOT NULL,
    "version" TEXT NOT NULL,
    "notas" TEXT NOT NULL DEFAULT '',
    "archivo" TEXT NOT NULL,
    "nombre_descarga" TEXT NOT NULL,
    "tamano" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "publicada" BOOLEAN NOT NULL DEFAULT false,
    "obligatoria" BOOLEAN NOT NULL DEFAULT false,
    "descargas" INTEGER NOT NULL DEFAULT 0,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publicada_en" TIMESTAMP(3),

    CONSTRAINT "version_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sistema_clave_key" ON "sistema"("clave");

-- CreateIndex
CREATE UNIQUE INDEX "sistema_prefijo_serial_key" ON "sistema"("prefijo_serial");

-- CreateIndex
CREATE UNIQUE INDEX "licencia_serial_key" ON "licencia"("serial");

-- CreateIndex
CREATE INDEX "licencia_sistema_id_idx" ON "licencia"("sistema_id");

-- CreateIndex
CREATE INDEX "activacion_licencia_id_liberada_en_idx" ON "activacion"("licencia_id", "liberada_en");

-- CreateIndex
CREATE INDEX "activacion_equipo_idx" ON "activacion"("equipo");

-- CreateIndex
CREATE UNIQUE INDEX "version_sistema_id_version_key" ON "version"("sistema_id", "version");

-- AddForeignKey
ALTER TABLE "licencia" ADD CONSTRAINT "licencia_sistema_id_fkey" FOREIGN KEY ("sistema_id") REFERENCES "sistema"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activacion" ADD CONSTRAINT "activacion_licencia_id_fkey" FOREIGN KEY ("licencia_id") REFERENCES "licencia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "version" ADD CONSTRAINT "version_sistema_id_fkey" FOREIGN KEY ("sistema_id") REFERENCES "sistema"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Primer sistema registrado
INSERT INTO "sistema" ("clave", "nombre", "prefijo_serial", "descripcion")
VALUES ('farmacia', 'Sistema de Farmacia', 'FARM', 'Ventas, inventario y caja para farmacias');
