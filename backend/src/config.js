import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Charge un fichier .env minimal (CLE=valeur) sans dépendance externe. */
function loadDotEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  }
}

loadDotEnv(path.join(rootDir, '.env'));

/**
 * Configuration de l'application.
 * @returns {{port:number, adminPassword:string, tokenSecret:string, maxUploadBytes:number,
 *   dataFile:string, uploadsDir:string, frontendDist:string}}
 */
export function loadConfig(overrides = {}) {
  // DATA_DIR : dossier persistant en production (disque monté chez l'hébergeur).
  const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : null;
  return {
    port: Number(process.env.PORT ?? 4000),
    adminPassword: process.env.ADMIN_PASSWORD ?? 'admin123',
    tokenSecret: process.env.TOKEN_SECRET ?? 'change-me-please',
    maxUploadBytes: Number(process.env.MAX_UPLOAD_MB ?? 200) * 1024 * 1024,
    dataFile: dataDir ? path.join(dataDir, 'db.json') : path.join(rootDir, 'data', 'db.json'),
    uploadsDir: dataDir ? path.join(dataDir, 'uploads') : path.join(rootDir, 'uploads'),
    frontendDist: path.resolve(rootDir, '..', 'frontend', 'dist'),
    ...overrides,
  };
}
