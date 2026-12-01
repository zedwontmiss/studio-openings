(function(){
 'use strict';
 var selected=document.querySelectorAll('.so-editorial-selected');
 var rows=document.querySelectorAll('#editorial-list article');
 var lead=document.querySelector('.so-editorial-lead a');
 if(selected.length!==2)return;
 var highlights=lead?[lead.getAttribute('href')]:[];
 var pool=[];
 for(var i=0;i<rows.length;i++){
  var link=rows[i].querySelector('h2 a'),date=rows[i].querySelector('time');
  if(!link||!date||rows[i].hasAttribute('data-demo-placement')||rows[i].hasAttribute('data-paid-article'))continue;
  var path=link.getAttribute('href');
  if(highlights.indexOf(path)===-1)pool.push({row:rows[i],link:link,date:date,path:path});
 }
 if(pool.length<2)return;
 var offset=Math.floor(Date.now()/86400000)%pool.length;
 for(var j=0;j<selected.length;j++){
  var item=pool[(offset+j)%pool.length];
  var anchor=selected[j].querySelector('h2 a'),meta=selected[j].querySelector('.editorial-meta');
  anchor.textContent=item.link.textContent;
  anchor.href=item.path;
  meta.textContent='';
  meta.appendChild(item.date.cloneNode(true));
  highlights.push(item.path);
 }
 pool.forEach(function(item){
  if(highlights.indexOf(item.path)!==-1)item.row.setAttribute('data-editorial-highlighted','');
  else item.row.removeAttribute('data-editorial-highlighted');
 });
})();
