import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { seedIfEmpty } from './seed.js';
import { JsonStore } from './store/jsonStore.js';

const config = loadConfig();
const store = new JsonStore(config.dataFile);
await seedIfEmpty(store, config);

createApp(config, store).listen(config.port, () => {
  console.log(`Œil Public (démo) — http://localhost:${config.port}`);
  console.log(`Administration : http://localhost:${config.port}/admin  (mot de passe : variable ADMIN_PASSWORD)`);
  if (config.adminPassword === 'admin123') {
    console.warn('⚠ Mot de passe administrateur par défaut en usage : définissez ADMIN_PASSWORD dans backend/.env.');
  }
});
