'use strict';
const log=document.querySelector('.workflow');
const entries=window.novaRecords?.[document.body.dataset.record]||[];
entries.forEach(([name,text],i)=>{
 const step=document.createElement('details'),heading=document.createElement('summary'),copy=document.createElement('p');
 heading.textContent='0'+(i+1)+'　'+name;copy.textContent=text;
 step.append(heading,copy);log.append(step);
});
log.hidden=!entries.length;
const modal=document.querySelector('dialog'),image=modal.querySelector('img');
if(modal.showModal)document.querySelectorAll('.case-frames img').forEach((still,i)=>{
 const button=document.createElement('button');button.setAttribute('aria-label','放大查看：'+still.alt);
 still.replaceWith(button);button.append(still);button.dataset.frame='0'+(i+1)+'　/　放大 ↗';
 button.onclick=()=>{image.src=still.src;image.alt=still.alt;modal.querySelector('p').textContent=still.alt;modal.showModal()};
});
modal.onclick=e=>{if(e.target===modal)modal.close()};
