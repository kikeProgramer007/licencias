// Genera el par de claves Ed25519 de las licencias. Se hace UNA sola vez.
//
//   node scripts/generar-claves.mjs
//
// - La clave PRIVADA va en el .env del servicio (LICENCIAS_CLAVE_PRIVADA). Nunca en el instalador.
// - La clave PÚBLICA se copia a cada sistema (farmacia y los demás) para verificar las activaciones.
// Si pierdes la privada, los clientes ya activados siguen funcionando, pero no podrás activar nuevas
// con la misma clave pública: guarda una copia en un lugar seguro.
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const carpeta = join(import.meta.dirname, '..', 'claves');
const archivoPrivada = join(carpeta, 'privada.pem');
if (existsSync(archivoPrivada) && !process.argv.includes('--reemplazar')) {
  console.error(`Ya existen claves en ${carpeta}.\nSi de verdad quieres otras (las activaciones nuevas dejarán de coincidir con la clave pública anterior), usa --reemplazar.`);
  process.exit(1);
}

const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const privada = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const publica = publicKey.export({ type: 'spki', format: 'pem' }).toString();

mkdirSync(carpeta, { recursive: true });
writeFileSync(archivoPrivada, privada, { mode: 0o600 });
writeFileSync(join(carpeta, 'publica.pem'), publica);

console.log('Claves creadas en', carpeta);
console.log('\n1) Pega esta línea en el .env del servicio de licencias:\n');
console.log(`LICENCIAS_CLAVE_PRIVADA=${Buffer.from(privada).toString('base64')}`);
console.log('\n2) Clave pública (va dentro de cada sistema):\n');
console.log(publica);
