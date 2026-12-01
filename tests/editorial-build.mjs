import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile,build,authorAvatar} from '../operations/build-editorial.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
build(true);
const source=JSON.parse(read('editorial/published.json')),index=read('editorial/index.template.html'),reader=read('editorial/reader.template.html');
const sample={...source.articles[0],slug:'fixture-sample',title:'Fixture <script>alert(1)</script>',blocks:[{type:'paragraph',text:'<img src=x onerror=alert(1)>'}],related:[]};
const output=compile({articles:[sample,{slug:'not-public',status:'unpublished'}]},index,reader);
assert.ok(output.has('article/fixture-sample.html'));assert.ok(!output.has('article/not-public.html'));assert.equal(output.get('article/fixture-sample.html').includes('<img src=x onerror=alert(1)>'),false);
assert.throws(()=>compile({articles:[{...sample,slug:'../escape'}]},index,reader));
assert.throws(()=>compile({articles:[{...sample,related:[{label:'bad',path:'//evil.example'}]}]},index,reader));
assert.throws(()=>compile({articles:[{...sample,searchTopics:'remote'}]},index,reader),/topics must be a list/);
assert.throws(()=>compile({articles:[{...sample,searchTopics:['unregistered']}]},index,reader),/Invalid or duplicate search topic/);
assert.throws(()=>compile({articles:[{slug:'private-draft',status:'unpublished',text:'private'}]},index,reader));
console.log('Editorial compiler, stale outputs, publication and escaping tests passed.');

assert.equal(authorAvatar('ZWM').initials,'ZM');assert.deepEqual(authorAvatar('ZWM'),authorAvatar('ZWM'));
assert.deepEqual(authorAvatar('Studio Openings'),{initials:'S/O',shade:'brand'});assert.ok(read('article.html').includes('id="editorial-magazine"'));assert.ok(!read('article.html').includes('SELECTED / OWN WORK'));

assert.ok(read("article.html").includes('class="so-signal-square" data-signal-contact href="/signal/archive"'));

assert.ok(read("article.html").includes("Read SIGNAL →"));

assert.ok(!read('article.html').includes('/article/when-a-design-studio-becomes-a-platform'));

const articleIndex=read('article.html');
const [magazine,archive]=articleIndex.split('id="editorial-list"');
const highlights=[...magazine.matchAll(/href="(\/article\/[a-z0-9-]+)"/g)].map(match=>match[1]);
const featuredRows=[...archive.matchAll(/<article[^>]*data-editorial-highlighted[^>]*><h2><a href="([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual(featuredRows.sort(),[...new Set(highlights)].sort(),'Feature and selected articles must be marked for archive deduplication');
assert.equal([...archive.matchAll(/class="editorial-card"/g)].length,source.articles.filter(article=>article.status==='published').length,'Search must still retain every published article');
assert.ok(!output.get('article.html').includes('so-editorial-archive-label'),'Show the archive heading only when archive entries are visible');

const sponsorsCopy={
 ...sample,
 slug:'fixture-paid',
 title:'Paid fixture headline',
 sponsor:'Fixture Studio',
 cityIds:['gb--england--london'],
 blocks:[{type:'paragraph',text:'This is the studio’s own text.'},{
  type:'links',links:[{label:'Studio site',url:'https://example.org/portfolio'},{label:'Studio directory',path:'/studio'}]
 }],
};
const paidOutput=compile({articles:[sponsorsCopy],featured:sponsorsCopy.slug},index,reader);
const paidReader=paidOutput.get('article/fixture-paid.html');
assert.match(paidReader, /Paid advertisement<\/span><h1>Paid fixture headline/);
assert.ok(paidReader.includes('<strong>Fixture Studio</strong>'));
assert.ok(paidReader.includes('"author":{"@type":"Organization","name":"Fixture Studio"}'));
assert.ok(paidReader.includes('href="https://example.org/portfolio" rel="sponsored"'));
assert.ok(paidReader.includes('<a href="/studio">Studio directory</a>'));
assert.equal((paidOutput.get('article.html').match(/>Paid advertisement<\/span>/g)||[]).length,1);
assert.ok(!paidOutput.get('article.html').split('id="editorial-list"')[0].includes('/article/fixture-paid'));
assert.ok(paidOutput.get('article.html').includes('data-paid-article'));
assert.ok(paidOutput.get('article/feed.xml').includes('<title>Paid advertisement · Paid fixture headline</title>'));
assert.ok(paidOutput.get('lib/local-editorial.js').includes('"sponsor":"Fixture Studio"'));
assert.ok(paidOutput.get('lib/editorial-workspace-index.js').includes('"sponsor":"Fixture Studio"'));
assert.ok(!output.get('article.html').includes('data-paid-article'));
assert.throws(()=>compile({articles:[{...sponsorsCopy,author:'Different author'}]},index,reader),/sponsor byline/);
assert.throws(()=>compile({articles:[{...sponsorsCopy,sponsor:undefined}]},index,reader),/sponsored copy/);
assert.throws(()=>compile({articles:[{...sponsorsCopy,blocks:[{
 type:'links',links:[{label:'Unsafe',url:'javascript:alert(1)'}]
}]}]},index,reader),/must use HTTPS/);
