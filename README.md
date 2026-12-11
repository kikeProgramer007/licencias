# Servicio de licencias – Bitsys

Servicio para el VPS que administra **todos los sistemas** que se venden (farmacia y los que vengan):

- **Sistemas**: cada producto tiene una clave (`farmacia`) y un prefijo para sus seriales (`FARM`).
- **Licencias**: una por empresa cliente y sistema. La primera vez el sistema instalado se activa aquí y
  queda activado **para siempre, sin internet** (guarda un certificado firmado que verifica con la clave pública).
  Un serial de un sistema no sirve en otro.
- **Versiones**: subes el instalador de cada versión, lo publicas y los sistemas pueden preguntar si hay una nueva.
- **Descargas** del instalador de cada versión publicada.

Tecnología: **NestJS + Prisma + PostgreSQL**, con Docker. Proyecto independiente (su propio repositorio).

---

## 1. Primera vez (Docker Desktop o VPS)

Requisitos: Docker (Desktop en Windows) y Node 22 solo para generar las claves.

```powershell
cd licencias
copy .env.example .env          # en Linux: cp .env.example .env
npm install                     # solo para los scripts de claves (no hace falta para Docker)
npm run generar-claves
```

1. Pega en `.env` la línea `LICENCIAS_CLAVE_PRIVADA=...` que muestra el script.
2. Genera el token del panel y pégalo en `ADMIN_TOKEN`:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Cambia `POSTGRES_PASSWORD` (solo letras y números).
4. Guarda **en un lugar seguro** la carpeta `claves/` (no se sube al repositorio).
   La clave pública (`claves/publica.pem`) es la que va dentro de cada sistema.

```powershell
docker compose up -d --build
```

- Panel de administración: **http://localhost:4000/docs** → botón **Authorize** → pega el `ADMIN_TOKEN`.
- Salud: http://localhost:4000/api/salud

Al arrancar, el contenedor aplica solo las migraciones pendientes. La primera ya registra el sistema
**farmacia** (prefijo `FARM`).

> Usa la **misma** `LICENCIAS_CLAVE_PRIVADA` en Docker Desktop y en el VPS: si cambia, los sistemas
> (que llevan la clave pública) rechazarán las activaciones nuevas.

## 2. Uso diario (desde /docs)

| Qué quieres hacer | Ruta |
|---|---|
| Registrar otro sistema que vendes | `POST /api/admin/sistemas` `{ "clave": "restaurante", "nombre": "Sistema de Restaurante", "prefijoSerial": "REST" }` |
| Vender a una empresa (genera el serial) | `POST /api/admin/licencias` `{ "sistema": "farmacia", "empresa": "Farmacia San José", "contacto": "...", "telefono": "..." }` |
| Buscar licencias | `GET /api/admin/licencias?sistema=farmacia&buscar=san jose` |
| Ver una licencia y sus PCs | `GET /api/admin/licencias/{id}` |
| Revocar / cambiar datos / más PCs | `PATCH /api/admin/licencias/{id}` `{ "estado": "revocada" }` |
| El cliente cambió de PC (liberar la anterior) | `POST /api/admin/activaciones/{id}/liberar` |
| Activar a mano (código de equipo por WhatsApp) | `POST /api/admin/activaciones/manual` `{ "serial": "...", "equipo": "XXXX-XXXX-XXXX-XXXX" }` |
| Subir un instalador nuevo | `POST /api/admin/versiones` (archivo + sistema + versión + notas) |
| Publicar / ocultar / marcar obligatoria | `PATCH /api/admin/versiones/{id}` `{ "publicada": true }` |

**El nombre de la empresa va dentro del certificado**: escríbelo bien al crear la licencia. Si lo cambias
después, las PCs ya activadas siguen mostrando el nombre anterior hasta que se reactiven.
La clave y el prefijo de un sistema no se pueden cambiar (ya están en los seriales entregados).

## 3. Lo que usa cada sistema instalado (público)

| Ruta | Para qué |
|---|---|
| `POST /api/v1/activar` `{ sistema, serial, equipo, nombrePc, instalacion, version }` | Activación (una sola vez). Devuelve `certificado`. La misma PC puede volver a activarse sin ocupar otro lugar. |
| `GET /api/v1/versiones/ultima?sistema=farmacia&actual=2.2.0` | Última versión publicada y si hay una más nueva (`hayNueva`). |
| `GET /api/v1/descargas/{sistema}/{version}` | Descarga del instalador. |
| `GET /api/v1/clave-publica` | Clave pública (la misma de `claves/publica.pem`). |

Contenido del certificado (lo verifica cada sistema con la clave pública):
`{ v: 1, sistema, serial, empresa, equipo, emitido }` → `base64url(contenido).base64url(firma Ed25519)`.
Cada sistema debe comprobar que `sistema` sea el suyo y `equipo` el de su PC.

Errores de la activación (mensajes listos para mostrar al cliente):
`404` serial no válido (o de otro sistema) · `403` serial revocado · `409` ya activado en otra PC · `429` demasiados intentos.

## 4. Plan B: activar sin este servicio

Si el VPS no está disponible (o ya no existe), el sistema muestra un **código de equipo**.
El cliente te lo manda y tú generas la activación en tu PC, con la clave privada:

```powershell
npm run activacion-manual -- --sistema farmacia --serial FARM-XXXXX-XXXXX-XXXXX --empresa "Farmacia San José" --equipo A1B2-C3D4-E5F6-0718
```

Le envías el código que imprime y él lo pega en "Activar sistema". (Esto no queda registrado en la base.)

## 5. Desplegar en el VPS

Mismo `docker-compose.yml`; cambia solo el `.env`:

```ini
URL_PUBLICA=https://apilicencias.bitsys.com.bo
TRUST_PROXY=true
ESCUCHAR_EN=127.0.0.1
```

- Pon delante un proxy con HTTPS (Nginx, Caddy o Traefik) apuntando al puerto `PUERTO` (4000).
- La base no se expone fuera de Docker.
- Respaldos de la base:
  ```bash
  docker compose exec db pg_dump -U licencias licencias > respaldo-$(date +%F).sql
  ```
  Los instaladores subidos están en el volumen `versiones`.

## 6. Desarrollo sin Docker

```powershell
# Necesitas un PostgreSQL local y DATABASE_URL en .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

Cambios en la base: edita `prisma/schema.prisma` y crea una migración nueva con
`npx prisma migrate dev --name descripcion`. No edites migraciones ya desplegadas.
