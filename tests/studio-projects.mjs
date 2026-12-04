import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {selectStudioProjects,validateStudioProjects} from '../lib/studio-projects.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const studios=read('studio-registry/published.json').studios,projects=read('studio-registry/projects.json').projects,today=new Date().toISOString().slice(0,10);
assert.ok(validateStudioProjects(projects,studios,today).ok);
const p={...projects[0],status:'candidate',reviewConfirmed:false},valid=x=>validateStudioProjects(x,studios,today).ok;
assert.ok(!valid([p,p]));assert.ok(!valid([{...p,studioIds:['missing-studio']}]));assert.ok(!valid([{...p,relationship:'unknown'}]));assert.ok(!valid([{...p,status:'reviewed'}]));assert.ok(valid([{...p,status:'reviewed',reviewConfirmed:true}]));assert.ok(!valid([{...p,score:90}]));assert.ok(!valid([{...p,evidence:[]} ]));assert.ok(!valid([{...p,url:'http://example.com'}]));

const projectsById=new Map(projects.map(project=>[project.id,project]));
const studiosById=new Map(studios.map(studio=>[studio.id,studio]));
for(const studio of studios){
 const selected=selectStudioProjects(studio,projectsById);
 const html=readFileSync(new URL('../studio/'+studio.slug+'.html',import.meta.url),'utf8');
 const intro=html.match(/<p class="studio-intro">([^]*?)<\/p>/)?.[1];
 assert.ok(intro,studio.id);
 const sources=[...intro.matchAll(/<a class="studio-project-link" href="([^"]+)"/g)].map(match=>match[1]);
 assert.deepEqual(sources.sort(),selected.map(project=>project.url).sort(),studio.id);
 const linked=[...intro.matchAll(/<a class="studio-collaborator-link" href="\/studio\/([^"]+)"/g)].map(match=>match[1]);
 const credited=selected.flatMap(project=>project.studioIds).filter(id=>id!==studio.id).map(id=>studiosById.get(id).slug);
 assert.ok(linked.every(slug=>credited.includes(slug)),studio.id);
 assert.ok(!intro.includes('[[')&&!html.includes('id="selected-work"'),studio.id);
}

const shared=projectsById.get('nxt-museum-show-me-the-light');
assert.deepEqual(shared.studioIds,['nxt-museum','studio-vrij']);
for(const [studio,other] of [['nxt-museum','studio-vrij'],['studio-vrij','nxt-museum']]){
 const page=readFileSync(new URL('../studio/'+studio+'.html',import.meta.url),'utf8');
 assert.ok(page.includes('class="studio-collaborator-link" href="/studio/'+other+'"'));
 assert.ok(page.includes('class="studio-project-link" href="'+shared.url+'"'));
}

const studio=studios.find(record=>record.id==='sotanaka');
const [first,second,third]=studio.selectedProjectIds;
const select=(ids,lookup=projectsById)=>selectStudioProjects({...studio,selectedProjectIds:ids},lookup);
assert.deepEqual(select(undefined),[]);
assert.equal(select([first,second]).length,2);
assert.equal(select([first,second,third]).length,3);
for(const ids of [[],[first],[first,first],[first,second,third,p.id]]){
 assert.throws(()=>select(ids),/two or three distinct projects/);
}
for(const replacement of [p,{...projectsById.get(second),status:'retired'},{...projectsById.get(second),studioIds:[p.studioIds[0]]}]){
 assert.throws(()=>select([first,second],new Map(projectsById).set(second,replacement)),/reviewed and credit/);
}
const unsupportedUrl={...projectsById.get(second),url:'https://example.org/project'};
assert.throws(()=>select([first,second],new Map(projectsById).set(second,unsupportedUrl)),/official evidence URL/);
console.log('Studio project evidence validation passed.');
