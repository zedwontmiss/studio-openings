import {LOCAL_CITIES} from '../lib/local-cities.js';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {DISCIPLINES} from '../lib/discipline-pages.js';
import {selectStudioProjects,validateStudioProjects} from '../lib/studio-projects.js';
import {renderTopicPills,studioTopicIds} from './search-topic-pills.mjs';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const countries={AU:'Australia',CA:'Canada',GB:'United Kingdom',IN:'India',US:'United States'};
function renderProjectNarrative(studio,projects,studiosById){
 const {projectNarrative}=studio;
 assert.equal(projectNarrative!==undefined,projects.length>0,studio.id+': project prose and selection must go together');
 if(!projects.length)return '';
 assert.ok(typeof projectNarrative==='string'&&projectNarrative.trim(),studio.id+': project prose is required');
 const parts=projectNarrative.trim().split(/\[\[((?:studio:)?[a-z0-9-]+)\]\]/);
 const references=parts.filter((part,index)=>index%2===1&&!part.startsWith('studio:'));
 const selected=new Map(projects.map(project=>[project.id,project]));
 const collaborators=new Set(projects.flatMap(project=>project.studioIds));
 collaborators.delete(studio.id);
 assert.deepEqual(references.sort(),[...selected.keys()].sort(),studio.id+': mention each selected project exactly once');
 return ' '+parts.map((part,index)=>{
  if(index%2===0)return esc(part);
  if(part.startsWith('studio:')){
   const id=part.slice('studio:'.length);
   const collaborator=studiosById.get(id);
   assert.ok(collaborator&&collaborators.has(id),studio.id+': collaborator must be credited on a selected project: '+id);
   return '<a class="studio-collaborator-link" href="/studio/'+esc(collaborator.slug)+'">'+esc(collaborator.name)+'</a>';
  }
  const project=selected.get(part);
  return '<a class="studio-project-link" href="'+esc(project.url)+'" rel="noopener noreferrer">'+esc(project.title)+'</a>';
 }).join('');
}
function renderProfile(s,template,projects,studiosById){
 const ids=studioTopicIds(s);
 const pills=renderTopicPills(ids.filter(id=>id!=='graphic-design'||!ids.includes('brand-design')));
 const url='https://s-o.app/studio/'+s.slug;
 const website=s.website||s.source.url;
 const evidence=s.overviewSource;
 if(evidence){
  assert.equal(new URL(evidence.url).protocol,'https:');
  assert.ok(typeof evidence.label==='string'&&evidence.label.trim());
 }
 const overviewLink=evidence?' <small><a href="'+esc(evidence.url)+'" rel="noopener noreferrer">'+esc(evidence.label)+' ↗</a></small>':'';
 const cityLinks=new Map(LOCAL_CITIES.map(c=>[c.id,'/'+c.slug]));
 const locations=s.offices.length?'<section class="studio-locations"><h2>Locations</h2><ul>'+s.offices.map(o=>'<li data-city-id="'+esc(o.cityId)+'">'+(cityLinks.has(o.cityId)?'<a href="'+esc(cityLinks.get(o.cityId))+'">'+esc(o.city)+' ↗</a>':'<span>'+esc(o.city)+'</span>')+'<span class="studio-location-meta"><small>'+esc(countries[o.country]||o.country)+'</small><a class="studio-map-link" href="'+esc('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([s.name,o.city,o.region,countries[o.country]||o.country].filter(Boolean).join(', ')))+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc('Search map for '+s.name+' in '+o.city)+'">map ↗</a></span></li>').join('')+'</ul></section>':'';
 const main='<main class="studio-public-profile"><a class="studio-back" href="/studio">studio / '+esc(s.summary)+'</a><h1>'+esc(s.name)+'</h1>'+pills+'<p class="studio-specialism">'+esc(s.summary)+'</p><a class="studio-website" href="'+esc(website)+'" rel="noopener noreferrer">'+esc(website.replace(/^https:\/\/(?:www\.)?/,'').replace(/\/$/,''))+' ↗</a><p class="studio-intro">'+esc(s.overview)+overviewLink+renderProjectNarrative(s,projects,studiosById)+'</p>'+locations+'<section id="studio-associated-jobs" aria-label="Open positions" hidden></section><section class="studio-careers"><h2>Careers</h2><a href="'+esc(s.source.url)+'" rel="noopener noreferrer">Explore opportunities ↗</a></section><p class="studio-disclosure">Independent directory. <a href="/contact#studio-correction">Suggest an update</a>. <a href="/contact#contribute">Show us something ↗</a></p></main>';
 return template.replace(/@@(TITLE|DESCRIPTION|CANONICAL|MAIN)@@/g,(_,k)=>({TITLE:esc(s.name+' — Studio Openings'),DESCRIPTION:esc(s.overview),CANONICAL:url,MAIN:main})[k]);
}
const file=p=>new URL('../'+p,import.meta.url),read=p=>readFileSync(file(p),'utf8');
const records=JSON.parse(read('studio-registry/published.json')).studios;
const studiosById=new Map(records.map(studio=>[studio.id,studio]));
const projects=JSON.parse(read('studio-registry/projects.json')).projects;
const validation=validateStudioProjects(projects,records,new Date().toISOString().slice(0,10));
assert.ok(validation.ok,validation.errors.join('\n'));
const projectsById=new Map(projects.map(project=>[project.id,project]));
const template=read('studio-registry/profile.template.html');
const out=new Map(),seen=new Set();
for(const s of records){assert.match(s.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);assert.ok(!seen.has(s.slug));seen.add(s.slug);assert.ok(s.overview&&s.jobQuery&&s.disciplines.every(d=>Object.hasOwn(DISCIPLINES,d)));for(const url of [s.source.url,...s.offices.map(o=>o.sourceUrl)])assert.equal(new URL(url).protocol,'https:');out.set('studio/'+s.slug+'.html',renderProfile(s,template,selectStudioProjects(s,projectsById),studiosById));}
out.set('lib/studio-routes.js','// Generated by operations/build-studio-profiles.mjs. Do not edit.\nexport const STUDIO_PATHS=Object.freeze('+JSON.stringify(records.map(s=>'/studio/'+s.slug).sort())+');\n');
out.set('lib/studio-identities.js','// Generated by operations/build-studio-profiles.mjs. Do not edit.\nexport const STUDIO_IDENTITIES=Object.freeze('+JSON.stringify(records.map(s=>({id:s.id,slug:s.slug,name:s.name,aliases:s.aliases,careerHost:new URL(s.source.url).hostname.toLowerCase().replace(/^www\./,''),cityIds:[...new Set(s.offices.map(o=>o.cityId))]})))+');\n');
for(const [p,c] of out){if(process.argv.includes('--check'))assert.equal(read(p),c,'Stale generated profile output: '+p);else writeFileSync(file(p),c);}
console.log('Studio profile generation verified.');
