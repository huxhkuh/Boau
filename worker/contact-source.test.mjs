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

test('stable codes distinguish tagged, referrer, conflicting and unknown arrivals', async t => {
  const cases = [
    [{utm_source: 'mailmusic', utm_medium: 'referral', utm_campaign: 'music_challenge', utm_content: 'footer_credit'}, 'mailmusic_challenge_tagged'],
    [{referrer_host: 'CHALLENGE.MAILMUSIC.CO.IL'}, 'mailmusic_challenge_referrer'],
    [{utm_source: 'Mail-Music'}, 'mailmusic_tagged'],
    [{referrer_host: 'mailmusic.co.il'}, 'mailmusic_referrer'],
    [{referrer_host: 'challenge.mailmusic.co.il', utm_source: 'google'}, 'mailmusic_conflicting_tags'],
    [{referrer_host: 'challenge.mailmusic.co.il.evil.example'}, 'other_referrer'],
    [{referrer_host: 'mailmusic.co.il', utm_source: 'mailmusic', utm_campaign: 'music_challenge'}, 'mailmusic_challenge_tagged'],
    [{utm_source: 'google'}, 'other_campaign'],
    [{referrer_host: 'boau.click'}, 'unknown'],
    [{referrer_host: 'www.boau.click'}, 'unknown'],
    [{referrer_host: 'a..mailmusic.co.il', attribution_code: 'mailmusic_challenge_tagged'}, 'unknown'],
    [{}, 'unknown'],
  ];
  for (const [fields, code] of cases) {
    const [plain, html] = await submit(t, fields);
    assert.ok(plain.includes(`קוד הגעה: ${code}\n`), plain);
    assert.match(html, new RegExp(`>\s*${code}\s*</td>`));
    t.mock.restoreAll();
  }
});

test('self-report is useful without referrer but cannot override technical attribution', async t => {
  for (const [fields, code, declared] of [
    [{lead_origin_reported: 'mailmusic'}, 'unknown', 'מייל מיוזיק'],
    [{referrer_host: 'challenge.mailmusic.co.il', lead_origin_reported: 'google'}, 'mailmusic_challenge_referrer', 'חיפוש בגוגל'],
    [{lead_origin_reported: '<script>bad</script>'}, 'unknown', 'לא נמסר'],
  ]) {
    const [plain, html] = await submit(t, fields);
    assert.ok(plain.includes(`קוד הגעה: ${code}\n`));
    assert.ok(plain.includes(`מקור לפי הפונה (דיווח עצמי): ${declared}`));
    assert.ok(html.includes(declared));
    assert.doesNotMatch(plain + html, /<script>bad/);
    t.mock.restoreAll();
  }
});

test('honeypot and invalid submission do not send a notification', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw Error('must not send'); });
  for (const [fields, expected] of [
    [{name: 'Test', phone: '123', email: 'test@example.invalid', company: 'bot'}, 200],
    [{name: '', email: 'invalid', utm_source: 'mailmusic'}, 400],
  ]) {
    const body = new FormData();
    Object.entries(fields).forEach(([key, value]) => body.set(key, value));
    const response = await worker.fetch(new Request('https://example.invalid', {method:'POST', body}), {});
    assert.equal(response.status, expected);
  }
  assert.equal(fetch.mock.callCount(), 0);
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

test('all entry pages load the attribution capture and the form has a non-required source question', () => {
  for (const page of ['index', 'about', 'pricing', 'projects', 'process', 'privacy']) {
    const html = readFileSync(new URL(`../${page}.html`, import.meta.url), 'utf8');
    assert.match(html, /<script defer src="assets\/js\/contact-source\.js\?v=1"><\/script>/);
  }
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /<form[^>]*id="contact-form"[^>]*>/);
  assert.match(index, /<label for="lead-origin-reported">[^<]*לא חובה/);
  assert.match(index, /<select id="lead-origin-reported" name="lead_origin_reported">/);
  assert.match(index, /<option value="mailmusic">/);
  assert.match(index, /הטופס מיועד לפנייה על בניית אתר או דף נחיתה בלבד/);
  assert.match(index, /<button type="submit">דברו איתי על בניית אתר/);
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /body: new FormData\(this\.form\)/);
});
