'use strict';
// 近观复用选中的真实星球与筛选队列，退出后回到原来的轨道角度。
(()=>{
 const button=$('#survey'),label=make('span','surveyLabel'),skyGuide=$('#guide');
 const classes=['日冕环星','海洋行星','双星系统','极光气巨星','熔岩行星','尘埃环星','冰原行星','岩质行星'];
 sky.append(label);let guideText='',savedAngle,savedTilt;
 function readout(){
  if(!body.classList.contains('surveying'))return;
  const n=films.indexOf(group[idx]);label.textContent=classes[n%8]+'　 /　'+pad(n+1);
  skyGuide.textContent='拖动旋转　·　左右切换星球　·　Esc 返回';
 }
 function survey(on){
  if(on===body.classList.contains('surveying'))return;
  stopDrift();dragSky=null;hold=false;restSky();
  if(on){guideText=skyGuide.textContent;savedAngle=angle;sky.surveyOrigin=angle;savedTilt=tilt;$('.hoverFilm').hidden=true}
  else{skyGuide.textContent=guideText;angle=savedAngle;tilt=savedTilt}
  button.textContent=on?'← 返回星图':'近观星球';button.setAttribute('aria-pressed',on);
  body.classList.toggle('surveying',on);readout();if(view==='atlas')plot();dispatchEvent(new Event('position3d'));
 }
 button.onclick=()=>{survey(!nearView());sound.cue('scan')};
 // 返回舱室时，星图姿态与近观拖动分别恢复；恢复状态不重播扫描音。
 addEventListener('keepRoom',({detail:s})=>{
  if(s.room==='atlas'&&s.near){s.orbitAngle=savedAngle;s.orbitTilt=savedTilt}
 });
 addEventListener('resumeRoom',({detail:s})=>{
  if(s.room!=='atlas')return;
  survey(!!s.near);
  if(s.near){savedAngle=sky.surveyOrigin=s.orbitAngle??s.angle;savedTilt=s.orbitTilt??s.tilt;readout()}
 });
 addEventListener('room',()=>{if(view!=='atlas')survey(false)});
 $('#atlas .select').addEventListener('click',()=>survey(false),true);
 new MutationObserver(readout).observe($('#pick'),{childList:true});
 sky.addEventListener('wheel',e=>{if(body.classList.contains('surveying')&&!e.ctrlKey){e.stopImmediatePropagation();e.preventDefault();angle+=Math.sign(e.deltaY)*.15;plot()}},{capture:true,passive:false});
 // 进入日出舱时做短促的曝光过渡，避免波及琴键和导航。
 addEventListener('room',e=>{
  if(motion&&e.detail.origin==='atlas'&&view==='limen'&&body.dataset.quality!=='0'){
   $('#limen').animate([{filter:'brightness(1.7) saturate(.58)'},{filter:'brightness(1) saturate(1)'}],{duration:970,easing:'ease-out',pseudoElement:'::before'});
  }
 });
})();
