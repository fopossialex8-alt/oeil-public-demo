import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startTestServer } from './helpers.js';

const article = (overrides = {}) => ({
  type: 'article',
  title: 'Titre de test',
  status: 'published',
  details: { body: 'Contenu.' },
  ...overrides,
});

describe('authentification', () => {
  let ctx;
  before(async () => (ctx = await startTestServer()));
  after(() => ctx.close());

  it('refuse un mauvais mot de passe', async () => {
    const res = await ctx.api('POST', '/api/auth/login', { body: { password: 'nope' } });
    assert.equal(res.status, 401);
  });

  it('protège toutes les routes /api/admin', async () => {
    for (const [method, url] of [['GET', '/api/admin/content'], ['POST', '/api/admin/content'], ['POST', '/api/admin/media'], ['GET', '/api/admin/stats']]) {
      assert.equal((await ctx.api(method, url)).status, 401, `${method} ${url}`);
    }
    assert.equal((await ctx.api('GET', '/api/admin/content', { token: 'faux.jeton' })).status, 401);
  });

  it('accepte un jeton valide', async () => {
    const token = await ctx.login();
    assert.equal((await ctx.api('GET', '/api/admin/content', { token })).status, 200);
  });
});

describe('contenus', () => {
  let ctx;
  let token;
  before(async () => {
    ctx = await startTestServer({ seed: true });
    token = await ctx.login();
  });
  after(() => ctx.close());

  it('n\'expose au public que les contenus publiés', async () => {
    const { body } = await ctx.api('GET', '/api/content');
    assert.ok(body.total > 0);
    assert.ok(body.items.every((item) => item.status === 'published'));
    assert.equal((await ctx.api('GET', '/api/content/c-seed-07')).status, 404);
    assert.equal((await ctx.api('GET', '/api/admin/content/c-seed-07', { token })).status, 200);
  });

  it('trie par date de publication décroissante et pagine', async () => {
    const { body } = await ctx.api('GET', '/api/content?pageSize=2&page=1');
    assert.equal(body.items.length, 2);
    assert.ok(body.items[0].publishedAt >= body.items[1].publishedAt);
    const next = await ctx.api('GET', '/api/content?pageSize=2&page=2');
    assert.notEqual(next.body.items[0].id, body.items[0].id);
  });

  it('filtre par type, genre et recherche (sans accents ni casse)', async () => {
    const videos = (await ctx.api('GET', '/api/content?type=video')).body;
    assert.ok(videos.items.length >= 2 && videos.items.every((i) => i.type === 'video'));
    const genre = (await ctx.api('GET', '/api/content?genre=g-economie')).body;
    assert.ok(genre.items.every((i) => i.genreIds.includes('g-economie')));
    const search = (await ctx.api('GET', '/api/content?q=DECHETS')).body;
    assert.ok(search.items.some((i) => i.id === 'c-seed-02'));
  });

  it('crée, modifie, publie, dépublie et supprime un contenu', async () => {
    const created = await ctx.api('POST', '/api/admin/content', { token, body: article({ status: 'draft', tags: ['Écolé', 'ecole'] }) });
    assert.equal(created.status, 201);
    assert.equal(created.body.publishedAt, null);
    assert.deepEqual(created.body.tags, ['ecole'], 'mots-clés normalisés et dédoublonnés');
    const id = created.body.id;

    assert.equal((await ctx.api('GET', `/api/content/${id}`)).status, 404, 'brouillon invisible');
    const published = await ctx.api('POST', `/api/admin/content/${id}/publish`, { token });
    assert.equal(published.body.status, 'published');
    assert.ok(published.body.publishedAt);
    assert.equal((await ctx.api('GET', `/api/content/${id}`)).status, 200);

    const updated = await ctx.api('PUT', `/api/admin/content/${id}`, { token, body: article({ title: 'Nouveau titre' }) });
    assert.equal(updated.body.title, 'Nouveau titre');
    assert.equal(updated.body.publishedAt, published.body.publishedAt, 'la date de publication est conservée');

    assert.equal((await ctx.api('POST', `/api/admin/content/${id}/unpublish`, { token })).body.status, 'draft');
    assert.equal((await ctx.api('DELETE', `/api/admin/content/${id}`, { token })).status, 204);
    assert.equal((await ctx.api('GET', `/api/admin/content/${id}`, { token })).status, 404);
  });

  it('valide chaque type de contenu', async () => {
    const bad = (body) => ctx.api('POST', '/api/admin/content', { token, body });
    assert.equal((await bad(article({ title: '  ' }))).status, 400);
    assert.equal((await bad({ ...article(), type: 'inconnu' })).status, 400);
    assert.equal((await bad(article({ details: {} }))).status, 400, 'article sans texte');
    assert.equal((await bad({ type: 'video', title: 'V', details: { videoUrl: 'ftp://x/y.mp4' } })).status, 400, 'protocole refusé');
    assert.equal((await bad({ type: 'video', title: 'V', details: { videoUrl: '/uploads/../secret' } })).status, 400, 'chemin relatif refusé');
    assert.equal((await bad({ type: 'event', title: 'E', details: { eventDate: 'pas-une-date', location: 'Ici' } })).status, 400);
    assert.equal((await bad(article({ genreIds: ['g-inexistant'] }))).status, 400);
    const ok = await bad({ type: 'video', title: 'V', details: { videoUrl: 'https://exemple.org/v.mp4', durationSeconds: '90' } });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.details.durationSeconds, 90);
  });

  it('gère les genres et les retire des contenus à la suppression', async () => {
    const created = await ctx.api('POST', '/api/admin/genres', { token, body: { name: 'Sport & Loisirs' } });
    assert.equal(created.status, 201);
    assert.equal(created.body.slug, 'sport-loisirs');
    assert.equal((await ctx.api('POST', '/api/admin/genres', { token, body: { name: 'sport loisirs' } })).status, 400, 'doublon');

    const item = await ctx.api('POST', '/api/admin/content', { token, body: article({ genreIds: [created.body.id] }) });
    assert.equal((await ctx.api('DELETE', `/api/admin/genres/${created.body.id}`, { token })).status, 204);
    assert.deepEqual((await ctx.api('GET', `/api/content/${item.body.id}`)).body.genreIds, []);
  });

  it('renvoie des statistiques', async () => {
    const { body } = await ctx.api('GET', '/api/admin/stats', { token });
    assert.equal(body.total, body.published + body.drafts);
    assert.ok(body.byType.video >= 2);
  });

  it('répond 404 JSON aux routes inconnues et 400 au JSON invalide', async () => {
    assert.equal((await ctx.api('GET', '/api/nimporte')).status, 404);
    const res = await fetch(`${ctx.base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{pas du json' });
    assert.equal(res.status, 400);
  });
});

describe('liens vidéo', () => {
  let ctx;
  before(async () => (ctx = await startTestServer()));
  after(() => ctx.close());

  const video = (videoUrl) => ({ type: 'video', title: 'Vidéo par lien', status: 'published', details: { videoUrl } });

  it('complète en https un lien collé sans schéma', async () => {
    const token = await ctx.login();
    const res = await ctx.api('POST', '/api/admin/content', { token, body: video('www.youtube.com/watch?v=dQw4w9WgXcQ') });
    assert.equal(res.status, 201);
    assert.equal(res.body.details.videoUrl, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  });

  it('refuse toujours un texte qui n\'est pas une adresse', async () => {
    const token = await ctx.login();
    const res = await ctx.api('POST', '/api/admin/content', { token, body: video('pas une adresse') });
    assert.equal(res.status, 400);
  });
});

describe('reels', () => {
  let ctx;
  before(async () => (ctx = await startTestServer({ seed: true })));
  after(() => ctx.close());

  it('les reels d\'exemple sont publiés et filtrables par type', async () => {
    const res = await ctx.api('GET', '/api/content?type=reel');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 4);
    assert.ok(res.body.items.every((item) => item.type === 'reel' && item.details.videoUrl.startsWith('/uploads/')));
  });

  it('valide un reel : vidéo obligatoire, légende limitée', async () => {
    const token = await ctx.login();
    const bad = await ctx.api('POST', '/api/admin/content', { token, body: { type: 'reel', title: 'Sans vidéo', details: {} } });
    assert.equal(bad.status, 400);
    const ok = await ctx.api('POST', '/api/admin/content', {
      token,
      body: { type: 'reel', title: 'Mon reel', status: 'published', details: { videoUrl: 'https://youtube.com/shorts/dQw4w9WgXcQ', caption: 'Légende' } },
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.details.caption, 'Légende');
  });
});
