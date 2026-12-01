import { unauthorized } from '../utils/errors.js';
import { verifyToken } from '../utils/token.js';

/** Exige un jeton « Authorization: Bearer … » valide. */
export function requireAdmin(config) {
  return (req, _res, next) => {
    const header = req.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!verifyToken(token, config.tokenSecret)) return next(unauthorized('Session administrateur invalide ou expirée.'));
    next();
  };
}
