import { timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { unauthorized } from '../utils/errors.js';
import { createToken } from '../utils/token.js';

const same = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
};

/** Connexion de l'administrateur : renvoie un jeton à joindre aux requêtes /api/admin. */
export function authRoutes({ config }) {
  const router = Router();

  router.post('/login', (req, res, next) => {
    if (!same(req.body?.password ?? '', config.adminPassword)) return next(unauthorized('Mot de passe incorrect.'));
    res.json({ token: createToken(config.tokenSecret) });
  });

  return router;
}
