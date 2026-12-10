import assert from 'node:assert/strict';
import { onRequest } from '../functions/_middleware.js';

const production = 'https://s-o.app';
const preview = 'https://development.studio-openings.pages.dev';
const externalFeeds = ['jobs', 'ai-jobs?shard=7', 'direct-jobs/?shard=3', 'firm-jobs', 'source-jobs?shard=2'];

for (const origin of [production, preview]) {
  for (const feed of externalFeeds) {
    for (const method of ['GET', 'HEAD']) {
      const response = await onRequest({
        request: new Request(origin + '/api/' + feed, { method }),
        next() { assert.fail('External job provider handler ran during the pause'); },
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('Cache-Control'), 'no-store');
      if (method === 'HEAD') {
        assert.equal(await response.text(), '');
      } else {
        assert.deepEqual(await response.json(), { jobs: [], sources: [], paused: true });
      }
    }
  }
}

const actions = [
  ['ingest-sources', 'POST'],
  ['refresh-inventory-snapshot', 'POST'],
  ['inventory-probe', 'GET'],
  ['source-registry', 'POST'],
];

for (const [action, method] of actions) {
  const response = await onRequest({
    request: new Request(preview + '/api/' + action, { method }),
    next() { assert.fail('Sourcing action ran during the pause'); },
  });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, 'Sourcing is paused.');
}

for (const path of ['/', '/studio', '/article', '/sitemap.xml']) {
  const response = await onRequest({
    request: new Request(production + path),
    next() { return new Response(path); },
  });
  assert.equal(await response.text(), path);
}

for (const feed of ['approved-jobs', 'editorial-jobs', 'indexed-jobs']) {
  const stored = { jobs: [{ id: 'stored-job', company: 'Example studio' }] };
  const response = await onRequest({
    request: new Request(production + '/api/' + feed),
    next() { return Response.json(stored); },
  });
  assert.deepEqual(await response.json(), stored);
}

console.log('External job feeds and sourcing actions are paused. Published listing feeds and public pages still work.');
