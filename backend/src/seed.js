import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadConfig } from './config.js';
import { JsonStore } from './store/jsonStore.js';

const assetsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'seed-assets');

const GENRES = [
  { id: 'g-societe', name: 'Société', slug: 'societe' },
  { id: 'g-environnement', name: 'Environnement', slug: 'environnement' },
  { id: 'g-economie', name: 'Économie', slug: 'economie' },
  { id: 'g-culture', name: 'Culture', slug: 'culture' },
  { id: 'g-enquete', name: 'Enquête', slug: 'enquete' },
];

const PALETTES = [
  ['#0b3d91', '#f59e0b'],
  ['#0f766e', '#e11d48'],
  ['#4338ca', '#06b6d4'],
  ['#9a3412', '#facc15'],
  ['#1e293b', '#22c55e'],
  ['#7e22ce', '#f97316'],
];

/** Image de couverture SVG générée (aucune image externe nécessaire). */
const coverSvg = ([a, b], label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-label="${label}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="640" height="360" fill="url(#g)"/>
  <circle cx="520" cy="80" r="120" fill="#fff" fill-opacity=".08"/>
  <circle cx="90" cy="320" r="150" fill="#000" fill-opacity=".12"/>
</svg>`;

const daysAgo = (days) => new Date(Date.now() - days * 86_400_000).toISOString();

const LOREM = (topic) =>
  `${topic} est au cœur des préoccupations des habitants. Cette contribution de démonstration illustre la mise en page d'un article long : paragraphes séparés, ton éditorial et lecture confortable.\n\nPour ajouter vos propres articles, ouvrez l'interface d'administration, choisissez « Nouveau contenu » puis le type « Article ». Le texte accepte plusieurs paragraphes séparés par une ligne vide.\n\nTout ce contenu est fictif et peut être modifié ou supprimé depuis l'administration.`;

/** Insère un jeu de contenus fictifs (avec vidéos et audio réels) si le stockage est vide. */
export async function seedIfEmpty(store, config, { force = false } = {}) {
  if (!force && !store.isEmpty) return false;
  await mkdir(config.uploadsDir, { recursive: true });

  for (const file of ['demo-video-1.mp4', 'demo-video-2.mp4', 'demo-podcast.mp3']) {
    await copyFile(path.join(assetsDir, file), path.join(config.uploadsDir, `seed-${file}`));
  }
  const covers = [];
  for (const [index, palette] of PALETTES.entries()) {
    const name = `seed-cover-${index + 1}.svg`;
    await writeFile(path.join(config.uploadsDir, name), coverSvg(palette, `Illustration ${index + 1}`));
    covers.push(`/uploads/${name}`);
  }

  const base = { status: 'published', tags: [], featured: false, authorName: 'Rédaction' };
  const content = [
    { ...base, id: 'c-seed-01', type: 'video', title: 'Dans les coulisses de la rédaction', subtitle: 'Une journée avec l\'équipe d\'Œil Public (vidéo de démonstration).', genreIds: ['g-culture'], tags: ['rédaction', 'reportage'].map((t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')), featured: true, coverUrl: covers[0], details: { videoUrl: '/uploads/seed-demo-video-1.mp4', durationSeconds: 6, description: 'Vidéo de démonstration générée localement, lisible sans connexion.' }, publishedAt: daysAgo(1) },
    { ...base, id: 'c-seed-02', type: 'article', title: 'Gestion des déchets : un système sous pression', subtitle: 'Entre collecte informelle et promesses non tenues.', genreIds: ['g-enquete', 'g-environnement'], tags: ['dechets', 'environnement'], featured: true, coverUrl: covers[1], details: { body: LOREM('La gestion des déchets') }, publishedAt: daysAgo(2) },
    { ...base, id: 'c-seed-03', type: 'podcast', title: 'Le Grand Entretien : économie locale', subtitle: 'Un épisode de démonstration (tonalité de test).', genreIds: ['g-economie'], tags: ['economie', 'entretien'], coverUrl: covers[2], details: { audioUrl: '/uploads/seed-demo-podcast.mp3', durationSeconds: 10, description: 'Fichier audio de démonstration généré localement.' }, publishedAt: daysAgo(3) },
    { ...base, id: 'c-seed-04', type: 'event', title: 'Conférence : l\'information à l\'ère du numérique', subtitle: 'Rencontre-débat ouverte au public.', genreIds: ['g-societe'], tags: ['conference', 'numerique'], coverUrl: covers[3], details: { eventDate: new Date(Date.now() + 21 * 86_400_000).toISOString(), location: 'Yaoundé — Palais des Congrès', capacity: 250, description: 'Événement fictif pour illustrer le type « Événement ».' }, publishedAt: daysAgo(4) },
    { ...base, id: 'c-seed-05', type: 'video', title: 'Reportage : le marché de quartier', subtitle: 'Portrait d\'un lieu de vie (vidéo de démonstration).', genreIds: ['g-societe', 'g-economie'], tags: ['marche', 'reportage'], coverUrl: covers[4], details: { videoUrl: '/uploads/seed-demo-video-2.mp4', durationSeconds: 6, description: '' }, publishedAt: daysAgo(5) },
    { ...base, id: 'c-seed-06', type: 'article', title: 'Chronique : lire la presse autrement', subtitle: 'Cinq habitudes pour vérifier une information.', genreIds: ['g-culture', 'g-societe'], tags: ['mediatique'], coverUrl: covers[5], details: { body: LOREM('La lecture critique de la presse') }, publishedAt: daysAgo(6) },
    { ...base, id: 'c-seed-07', type: 'article', title: 'Brouillon : prochain dossier', subtitle: 'Non publié — visible uniquement dans l\'administration.', status: 'draft', genreIds: ['g-enquete'], tags: [], coverUrl: '', details: { body: LOREM('Le prochain dossier') }, publishedAt: null },
  ].map((item) => ({ createdAt: item.publishedAt ?? daysAgo(0), updatedAt: item.publishedAt ?? daysAgo(0), ...item }));

  await store.update((data) => {
    data.genres = GENRES;
    data.content = content;
  });
  return true;
}

// `npm run seed` : réinitialise les données de démonstration.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig();
  await seedIfEmpty(new JsonStore(config.dataFile), config, { force: true });
  console.log('Données de démonstration réinitialisées.');
}
