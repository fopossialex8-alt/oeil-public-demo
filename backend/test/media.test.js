import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { startTestServer } from './helpers.js';

const upload = (name, type, bytes) => {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type }), name);
  return form;
};

describe('médias', () => {
  let ctx;
  let token;
  before(async () => {
    ctx = await startTestServer({ seed: true });
    token = await ctx.login();
  });
  after(() => ctx.close());

  it('envoie une vidéo, la sert avec prise en charge des plages (Range) puis la supprime avec le contenu', async () => {
    const bytes = readFileSync(new URL('../seed-assets/demo-video-1.mp4', import.meta.url));
    const sent = await ctx.api('POST', '/api/admin/media', { token, form: upload('ma video.mp4', 'video/mp4', bytes) });
    assert.equal(sent.status, 201);
    assert.equal(sent.body.kind, 'video');
    assert.match(sent.body.url, /^\/uploads\/[\w-]+\.mp4$/);

    const item = await ctx.api('POST', '/api/admin/content', {
      token,
      body: { type: 'video', title: 'Ma vidéo', status: 'published', details: { videoUrl: sent.body.url } },
    });
    assert.equal(item.status, 201);

    const whole = await ctx.api('GET', sent.body.url);
    assert.equal(whole.status, 200);
    assert.equal(whole.headers.get('accept-ranges'), 'bytes');
    const partial = await fetch(ctx.base + sent.body.url, { headers: { Range: 'bytes=0-99' } });
    assert.equal(partial.status, 206);
    assert.equal((await partial.arrayBuffer()).byteLength, 100);

    const file = path.join(ctx.config.uploadsDir, path.basename(sent.body.url));
    assert.ok(existsSync(file));
    await ctx.api('DELETE', `/api/admin/content/${item.body.id}`, { token });
    assert.equal(existsSync(file), false, 'le fichier orphelin est supprimé');
  });

  it('refuse les formats non pris en charge et les fichiers trop gros', async () => {
    const exe = await ctx.api('POST', '/api/admin/media', { token, form: upload('virus.exe', 'application/x-msdownload', 'MZ') });
    assert.equal(exe.status, 400);
    const big = await ctx.api('POST', '/api/admin/media', { token, form: upload('gros.mp4', 'video/mp4', Buffer.alloc(2 * 1024 * 1024)) });
    assert.equal(big.status, 413);
    const none = await ctx.api('POST', '/api/admin/media', { token, form: new FormData() });
    assert.equal(none.status, 400);
  });

  it('ne supprime pas un média encore utilisé par un autre contenu', async () => {
    const sent = await ctx.api('POST', '/api/admin/media', { token, form: upload('a.png', 'image/png', Buffer.from([137, 80, 78, 71])) });
    const create = () => ctx.api('POST', '/api/admin/content', { token, body: { type: 'article', title: 'A', coverUrl: sent.body.url, details: { body: 'x' } } });
    const [a, b] = [await create(), await create()];
    await ctx.api('DELETE', `/api/admin/content/${a.body.id}`, { token });
    assert.ok(existsSync(path.join(ctx.config.uploadsDir, path.basename(sent.body.url))));
    await ctx.api('DELETE', `/api/admin/content/${b.body.id}`, { token });
    assert.equal(existsSync(path.join(ctx.config.uploadsDir, path.basename(sent.body.url))), false);
  });
});
