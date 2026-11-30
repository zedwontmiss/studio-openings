import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {selectStudioProjects,validateStudioProjects} from '../lib/studio-projects.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const studios=read('studio-registry/published.json').studios,projects=read('studio-registry/projects.json').projects,today=new Date().toISOString().slice(0,10);
assert.ok(validateStudioProjects(projects,studios,today).ok);
const p=projects[0],valid=x=>validateStudioProjects(x,studios,today).ok;
assert.ok(!valid([p,p]));assert.ok(!valid([{...p,studioIds:['missing-studio']}]));assert.ok(!valid([{...p,relationship:'unknown'}]));assert.ok(!valid([{...p,status:'reviewed'}]));assert.ok(valid([{...p,status:'reviewed',reviewConfirmed:true}]));assert.ok(!valid([{...p,score:90}]));assert.ok(!valid([{...p,evidence:[]} ]));assert.ok(!valid([{...p,url:'http://example.com'}]));

const projectsById=new Map(projects.map(project=>[project.id,project]));
for(const studio of studios){
 const selected=selectStudioProjects(studio,projectsById);
 const html=readFileSync(new URL('../studio/'+studio.slug+'.html',import.meta.url),'utf8');
 assert.equal(html.includes('id="selected-work"'),selected.length>0,studio.id);
 for(const project of selected){
  assert.ok(html.includes('href="'+project.url+'"'),project.id);
 }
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
