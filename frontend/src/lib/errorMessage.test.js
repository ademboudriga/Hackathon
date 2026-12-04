/**
 * Tests unitaires de toErrorMessage (node --test).
 * Couvre les formes d'erreur réelles rencontrées en production.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toErrorMessage, isDisplayableMessage, DEFAULT_ERROR_MESSAGE } from './errorMessage.js';

test('chaîne simple renvoyée telle quelle', () => {
  assert.equal(toErrorMessage('Données invalides'), 'Données invalides');
});

test('chaîne vide ou espaces → message de repli', () => {
  assert.equal(toErrorMessage('   '), DEFAULT_ERROR_MESSAGE);
  assert.equal(toErrorMessage(''), DEFAULT_ERROR_MESSAGE);
});

test('null / undefined → message de repli', () => {
  assert.equal(toErrorMessage(null), DEFAULT_ERROR_MESSAGE);
  assert.equal(toErrorMessage(undefined), DEFAULT_ERROR_MESSAGE);
});

test('objet axios standard → utilise .message', () => {
  assert.equal(toErrorMessage({ message: 'Network Error', code: 'ERR_NETWORK' }), 'Network Error');
});

test('erreur imbriquée à la Vercel / Google { error: { code, message } } → message affichable', () => {
  const payload = { error: { code: 'NOT_FOUND', message: 'La ressource est introuvable.' } };
  const result = toErrorMessage(payload);
  assert.equal(typeof result, 'string');
  assert.equal(result, 'La ressource est introuvable.');
});

test('objet imbriqué sans message → retombe sur le code', () => {
  assert.equal(toErrorMessage({ error: { code: 'DEPLOYMENT_NOT_FOUND' } }), 'DEPLOYMENT_NOT_FOUND');
});

test('tableau de détails → concaténation', () => {
  assert.equal(
    toErrorMessage(['Le nom est trop court.', 'Adresse email invalide.']),
    'Le nom est trop court. Adresse email invalide.'
  );
});

test('objet { error, details } → privilégie error', () => {
  assert.equal(
    toErrorMessage({ error: 'Données invalides', details: ['quantité invalide'] }),
    'Données invalides'
  );
});

test('instance Error → message', () => {
  assert.equal(toErrorMessage(new Error('Boom')), 'Boom');
});

test('nombre → chaîne', () => {
  assert.equal(toErrorMessage(500), '500');
});

test('objet vide → repli', () => {
  assert.equal(toErrorMessage({}), DEFAULT_ERROR_MESSAGE);
});

test('le résultat est TOUJOURS une chaîne (jamais un objet)', () => {
  const samples = [
    undefined, null, 0, 42, true, 'texte', [], ['a'], {}, { code: 42 },
    { error: { code: 'X', message: 'Y' } }, new Error('z')
  ];
  for (const sample of samples) {
    assert.equal(typeof toErrorMessage(sample), 'string', `échec pour ${JSON.stringify(sample)}`);
  }
});

test('repli personnalisé respecté', () => {
  assert.equal(toErrorMessage(null, 'Chargement impossible'), 'Chargement impossible');
});

test('isDisplayableMessage', () => {
  assert.equal(isDisplayableMessage('ok'), true);
  assert.equal(isDisplayableMessage('  '), false);
  assert.equal(isDisplayableMessage({ message: 'ok' }), false);
});
