import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createToken, verifyToken } from '../src/utils/token.js';

describe('jetons', () => {
  it('valide un jeton frais et refuse un jeton falsifié ou expiré', () => {
    const now = Date.now();
    const token = createToken('secret', now);
    assert.equal(verifyToken(token, 'secret', now + 1000), true);
    assert.equal(verifyToken(token, 'autre-secret', now + 1000), false);
    assert.equal(verifyToken(`${Number(token.split('.')[0]) + 1}.${token.split('.')[1]}`, 'secret', now), false);
    assert.equal(verifyToken(token, 'secret', now + 13 * 60 * 60 * 1000), false);
    assert.equal(verifyToken(undefined, 'secret'), false);
  });
});
