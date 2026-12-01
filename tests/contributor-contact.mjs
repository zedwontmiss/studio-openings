import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ARTICLE_PATHS} from '../lib/editorial-routes.js';
import {STUDIO_PATHS} from '../lib/studio-routes.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const contact=read('contact.html');
const article=read('article.html');
const invitation='href="/contact#contribute">Show us something ↗</a>';

assert.ok(!read('about.html').includes('its sole creator.'));
assert.ok(article.includes('class="so-editorial-toolbar"'));
assert.ok(!article.includes('Different perspectives make better editorial.'));
assert.ok(!/<section class="so-editorial-selected"><p class="so-editorial-eyebrow">/.test(article));
assert.match(contact, /id="contribute"[^>]*>.*<h3>Show us something<\/h3>/);
assert.ok(contact.includes('mailto:hello@s-o.app?subject=Show%20us%20something'));
assert.ok(contact.includes('id="studio-correction"'));

for (const path of ['/article', ...ARTICLE_PATHS, ...STUDIO_PATHS]) {
 const page=read(path.slice(1)+'.html');
 assert.ok(page.includes(invitation),path);
 if(path.startsWith('/studio/')){
  assert.ok(page.includes('href="/contact#studio-correction"'),path);
 }
}

const coverage=read('coverage.html');
assert.match(coverage, /id="studio-coverage"[^>]*>.*href="\/contact#contribute"/);
assert.ok(coverage.includes('id="coverage-form"'));
console.log('Editorial invitation and studio contribution links passed.');
