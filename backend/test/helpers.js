import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { seedIfEmpty } from '../src/seed.js';
import { JsonStore } from '../src/store/jsonStore.js';

/** Démarre l'API sur un port libre avec un stockage temporaire (jamais les vraies données). */
export async function startTestServer({ seed = false } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'oeil-demo-'));
  const config = loadConfig({
    adminPassword: 'test-pass',
    tokenSecret: 'test-secret',
    maxUploadBytes: 1024 * 1024,
    dataFile: path.join(dir, 'db.json'),
    uploadsDir: path.join(dir, 'uploads'),
    frontendDist: path.join(dir, 'no-dist'),
  });
  const store = new JsonStore(config.dataFile);
  if (seed) await seedIfEmpty(store, config);
  const server = createApp(config, store).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const api = async (method, url, { body, token, form } = {}) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + url, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined) });
    const text = await response.text();
    return { status: response.status, body: text && response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text, headers: response.headers };
  };

  const login = async () => (await api('POST', '/api/auth/login', { body: { password: 'test-pass' } })).body.token;
  const close = async () => {
    await new Promise((resolve) => server.close(resolve));
    rmSync(dir, { recursive: true, force: true });
  };
  return { api, login, close, config, base };
}
