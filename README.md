# Ancrage — le reflet des migrants (site de démonstration)

Site **fictif** (contenus inventés) aux couleurs d'Ancrage. Il est indépendant du projet réel :
back-end Node/Express + front React/Vite, avec une **interface d'administration** pour ajouter vidéos,
articles, vidéos, **reels**, podcasts et événements, envoyer les fichiers, publier ou dépublier.

## Prérequis
- Node.js **20 ou plus** (`node --version`)

## Démarrage rapide (un seul serveur, http://localhost:4000)
```bash
npm run install:all      # installe back et front
npm run build            # construit le front (frontend/dist)
cp backend/.env.example backend/.env    # puis changez ADMIN_PASSWORD et TOKEN_SECRET
npm start
```
Windows PowerShell : `Copy-Item backend\.env.example backend\.env`

- Site public : http://localhost:4000
- Administration : http://localhost:4000/admin (mot de passe = `ADMIN_PASSWORD`, `admin123` par défaut en démo)

Au premier lancement, la base est vide : elle est remplie avec 7 contenus d'exemple (dont 2 vidéos et 1 podcast).
Pour repartir de zéro : supprimez `backend/data/` et `backend/uploads/*` (sauf `.gitkeep`), ou `npm run seed` pour réinitialiser les exemples.

## Mode développement (rechargement à chaud)
Deux terminaux :
```bash
npm run dev:back     # API sur :4000
npm run dev:front    # front sur http://localhost:5173 (proxy vers :4000)
```

## Utiliser l'administration
1. `/admin` → saisir le mot de passe.
2. **Nouveau contenu** → choisir le type (article, vidéo, **reel**, podcast, événement).
   Un **reel** est une vidéo courte verticale (9:16, 90 s conseillées) : elle apparaît dans le fil plein écran `/reels` et dans le rail de l'accueil.
3. Pour une vidéo : **Envoyer un fichier** (MP4/WebM, 200 Mo max par défaut) ou coller un lien direct, YouTube ou Vimeo.
4. **Enregistrer en brouillon** (invisible du public) ou **Publier**.
5. Le tableau de bord permet de filtrer, publier/dépublier, modifier et supprimer (les fichiers devenus inutiles sont effacés).
6. **Genres** : créer ou supprimer les rubriques.

## Configuration (`backend/.env`)
| Variable | Rôle | Défaut |
|---|---|---|
| `PORT` | port du serveur | `4000` |
| `ADMIN_PASSWORD` | mot de passe admin | `admin123` |
| `TOKEN_SECRET` | secret de signature des sessions (12 h) | `change-me-please` (à changer en production) |
| `DATA_DIR` | dossier persistant pour la base et les fichiers envoyés | `backend/data` et `backend/uploads` |
| `MAX_UPLOAD_MB` | taille max d'un fichier | `200` |

## Structure
```
backend/src
  routes/        publicRoutes, authRoutes, adminRoutes
  services/      règles métier (contenu, genres, médias)
  repositories/  accès aux données
  store/         jsonStore : fichier JSON, écritures atomiques et sérialisées
  contentTypes/  un module par type (validation des détails) + registre
frontend/src
  api/           client HTTP typé, envoi avec progression
  contentTypes/  registre côté interface (affichage + champs d'édition)
  pages/, pages/admin/, components/, hooks/, utils/
```

## Les reels
Fil vertical plein écran (`/reels`, `/reels/:id`) : lecture automatique du reel visible, son coupé par défaut, passage au suivant par défilement, flèches du clavier ou boutons, j'aime (enregistré dans le navigateur) et partage de lien. Fichiers MP4/WebM, liens directs ou YouTube Shorts.

## Ajouter un nouveau type de contenu (ex. « galerie »)
1. **Back** : créer `backend/src/contentTypes/gallery.js` (`{ type, label, validateDetails }`) et l'ajouter dans `contentTypes/index.js`.
2. **Front** : ajouter `gallery` dans `ContentKind` et `DetailsByKind` (`api/types.ts`), puis dans `contentTypes/registry.tsx` (libellé, détails vides, extrait, `renderDetail`, `renderEditor`).
Le compilateur TypeScript signale les endroits à compléter.

## Changer de stockage
Les services n'utilisent que les repositories (`backend/src/repositories`). Pour passer à SQLite/PostgreSQL,
réimplémentez ces deux classes avec la même interface : routes et services ne changent pas.

## API (résumé)
Public : `GET /api/content?type&genre&q&featured&page&pageSize`, `GET /api/content/:id`, `GET /api/genres`, `GET /api/content-types`, `GET /api/health`.
Admin (`Authorization: Bearer <jeton>`, obtenu par `POST /api/auth/login {password}`) : `/api/admin/stats`, `/api/admin/content` (CRUD + `publish`/`unpublish`), `/api/admin/genres`, `POST /api/admin/media` (champ `file`).

## Tests
```bash
npm test      # back (node:test, 16 tests) + front (vitest, 15 tests)
```

## Limites assumées (démo)
Mot de passe unique, stockage JSON (pas fait pour de gros volumes ni plusieurs instances), pas de transcodage vidéo.
