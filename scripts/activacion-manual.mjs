// Plan B sin el servicio en línea: genera la activación de una empresa con tu clave privada.
// El cliente te manda por WhatsApp el "código de equipo" que le muestra el sistema; tú le devuelves
// el código de activación que imprime este script y él lo pega en "Activar sistema".
//
//   node scripts/activacion-manual.mjs --sistema farmacia --serial FARM-XXXXX-XXXXX-XXXXX --empresa "Farmacia San José" --equipo A1B2-C3D4-E5F6-0718
//
// Usa la clave de claves/privada.pem o, si no existe, LICENCIAS_CLAVE_PRIVADA del .env.
// Ojo: esto NO registra nada en la base del servicio (sirve aunque el VPS ya no exista).
// Mismo formato que src/firma/certificado.ts: si cambias uno, cambia el otro.
import { createPrivateKey, sign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { sistema: { type: 'string' }, serial: { type: 'string' }, empresa: { type: 'string' }, equipo: { type: 'string' } } });
const sistema = (values.sistema ?? '').trim().toLowerCase();
const serial = (values.serial ?? '').trim().toUpperCase();
const empresa = (values.empresa ?? '').trim();
const hex = (values.equipo ?? '').toUpperCase().replace(/[^0-9A-F]/g, '');

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(sistema) || !/^[A-Z]{2,6}-[0-9A-Z]{5}-[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(serial) || empresa.length < 2 || hex.length !== 16) {
  console.error('Uso: npm run activacion-manual -- --sistema farmacia --serial FARM-XXXXX-XXXXX-XXXXX --empresa "Nombre de la empresa" --equipo XXXX-XXXX-XXXX-XXXX');
  console.error('Ojo: sistema, serial y empresa deben ser EXACTOS a los de la licencia (la empresa es lo que verá el cliente).');
  process.exit(1);
}
const equipo = hex.match(/.{4}/g).join('-');

function clavePrivada() {
  const archivo = join(import.meta.dirname, '..', 'claves', 'privada.pem');
  if (existsSync(archivo)) return readFileSync(archivo, 'utf8');
  const env = join(import.meta.dirname, '..', '.env');
  const linea = existsSync(env) ? readFileSync(env, 'utf8').split(/\r?\n/).find((l) => l.startsWith('LICENCIAS_CLAVE_PRIVADA=')) : null;
  if (!linea) throw new Error('No se encontró la clave privada (claves/privada.pem o LICENCIAS_CLAVE_PRIVADA en .env)');
  const valor = linea.slice('LICENCIAS_CLAVE_PRIVADA='.length).replace(/^"|"$/g, '');
  return valor.includes('-----BEGIN') ? valor.replace(/\\n/g, '\n') : Buffer.from(valor, 'base64').toString('utf8');
}

const contenido = { v: 1, sistema, serial, empresa, equipo, emitido: new Date().toISOString() };
const datos = Buffer.from(JSON.stringify(contenido), 'utf8');
const firma = sign(null, datos, createPrivateKey(clavePrivada()));
const certificado = `${datos.toString('base64url')}.${firma.toString('base64url')}`;

console.log(`\nActivación de ${sistema} para "${empresa}" (${serial}) en el equipo ${equipo}.\nEnvía al cliente este código completo:\n`);
console.log(certificado);
console.log('');
