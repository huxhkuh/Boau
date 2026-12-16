import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './contact-worker.mjs';

async function submit(t, fields) {
  let mail;
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    mail = JSON.parse(options.body);
    return new Response('{}');
  });
  const body = new FormData();
  for (const [key, value] of Object.entries({
    name: 'Test', phone: '123', email: 'test@example.invalid', source: 'boau-homepage', ...fields,
  })) body.set(key, value);
  const response = await worker.fetch(new Request('https://example.invalid', {method:'POST', body}), {});
  assert.equal(response.status, 200);
  return [mail.text, mail.html];
}

test('both email formats preserve distinct referral and campaign evidence', async t => {
  for (const body of await submit(t, {
    referrer_host: 'example.org', utm_source: 'mailmusic', utm_medium: 'footer',
    landing_page: '/pricing.html', form_page: '/', utm_campaign: 'game',
  })) {
    for (const value of ['example.org', 'mailmusic', 'footer', '/pricing.html', 'game', 'לא מאומת'])
      assert.ok(body.includes(value));
  }
});

test('fixed form ID and arbitrary attribution claims are not evidence', async t => {
  for (const fields of [{}, {
    attribution_status: 'verified', utm_source: '<img>', referrer_host: 'example.org/?secret',
    landing_page: '/?secret', utm_content: 'private@example.org',
  }]) {
    for (const body of await submit(t, fields)) {
      assert.match(body, /לא ידוע/);
      assert.doesNotMatch(body, /verified|secret|<img>|private@|boau-homepage/);
    }
    t.mock.restoreAll();
  }
});

import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('campaign survives internal links only, with no query leakage', () => {
  const script = readFileSync(new URL('../assets/js/contact-source.js', import.meta.url), 'utf8');
  const storage = new Map();
  function visit(path, referrer, blocked = false) {
    const formData = new FormData();
    const form = { addEventListener(event, callback) {
      assert.equal(event, 'formdata');
      callback({ formData });
    }};
    runInNewContext(script, {
      URL, URLSearchParams, location: new URL(path, 'https://boau.click'),
      document: { referrer, getElementById: () => form },
      sessionStorage: {
        getItem: key => storage.get(key),
        setItem(key, value) {
          if (blocked) throw Error('storage unavailable');
          storage.set(key, value);
        },
      },
    });
    return Object.fromEntries(formData);
  }
  visit('/pricing.html?utm_source=mailmusic&email=secret', 'https://example.org/?secret');
  assert.deepEqual(visit('/', 'https://boau.click/pricing.html'), {
    landing_page: '/pricing.html', form_page: '/', referrer_host: 'example.org',
    utm_source: 'mailmusic', attribution_status: 'unverified',
  });
  assert.equal(visit('/', '').attribution_status, 'unknown');
  assert.equal(visit('/?utm_source=test', '', true).utm_source, 'test');
});
