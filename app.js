let storyActive=false;let completedResult=null;let completedFailures=[];
const photoKeys=[['wood','driftwood','steel','concrete'],['rope','hemp','oldrope','paperrope'],['wood','wood','plastic','cardboard']];
const LIMIT=3;
const specs=[[{load:520,cost:900},{load:340,cost:450},{load:900,cost:2200},{load:760,cost:1800}],[{load:180,cost:320},{load:130,cost:400},{load:85,cost:180},{load:40,cost:80}],[{load:140,cost:480},{load:180,cost:700},{load:160,cost:620},{load:65,cost:160}]];
const requirements=[400,100,100];
const parts=['主幹','拉繩','座椅'];
const data=[[
['🪵','再利用木柱','完整、經檢查；可作支撐',3.2,true,'#997746'],['🌊','漂流木','外觀完整，但內部已腐朽',1.1,false,'#b5a080'],['🏗','新製鋼柱','符合本遊戲支撐條件',28.4,true,'#8b999a'],['🧱','水泥柱','符合本遊戲支撐條件',19.8,true,'#b0afa4']],
[['🪢','再利用繩索','經檢查，符合拉力需求',.8,true,'#d1be85'],['🌾','新麻繩','符合本遊戲拉力需求',2.3,true,'#b8a16c'],['〰','再利用塑膠繩','日曬老化，纖維容易斷裂',.4,false,'#819c8f'],['📃','細棉線','線徑過細，不符合本遊戲拉力需求',.2,false,'#e2d4b4']],
[['🪵','回收木板','完整、經處理；可作座椅',1.4,true,'#a38151'],['🌳','新木板','符合本遊戲承載條件',5.7,true,'#cb9f67'],['♻','再生塑膠板','符合本遊戲承載條件',4.6,true,'#7c9b81'],['📦','紙板','不符合本遊戲承載條件',.3,false,'#c8ab7d']]];
const $=s=>document.querySelector(s);let saved;try{saved=JSON.parse(localStorage.getItem('forest-v3'))}catch{}let state=saved||{name:'森林旅人',mode:null,attempts:0,history:[],selected:[null,null,null]};let step=0,busy=false;const modal=$('#modal');
function persist(){try{localStorage.setItem('forest-v3',JSON.stringify(state))}catch{}}
function open(html){modal.innerHTML=html;if(!modal.open)modal.showModal()}
function start(){open(`<span class="eyebrow">玩家報到</span><h2>先告訴我們你的名字。</h2><p>每個名字各有 3 次挑戰。選材時不顯示碳排，成績公布後可查看碳排明細。</p><label for="name">玩家名字（必填）</label><input id="name" maxlength="16" placeholder="請輸入你的名字" autocomplete="nickname" required><p id="nameError" role="alert" style="color:#a14132"></p><button class="primary" onclick="begin()">確認名字，開始遊戲 →</button><button class="secondary" onclick="begin('hide',true)">使用這個名字，重新挑戰一輪</button><p class="fine">名字與最佳成功成績會公開在排行榜。相同名字可重新挑戰，排行榜保留最佳成功成績。</p>`);$('#name').value=state.name==='森林旅人'?'':state.name;$('#name').focus()}
async function begin(mode='hide',restart=false){const name=$('#name').value.trim().normalize('NFKC');if(!name||name.includes('/')||name.length>16){$('#nameError').textContent='請輸入 1～16 字的名字，不可包含斜線。';$('#name').focus();return}$('#nameError').textContent='正在確認玩家紀錄…';try{if(!window.cloudReady)throw new Error('CONNECT');let record=await window.cloudReady(name);if(restart&&record)record=await window.restartPlayer(name);const changed=name!==state.name;if(changed||restart){state.history=[];state.selected=[null,null,null];step=0}state.name=name;state.named=true;state.mode=record?.mode||(changed?mode:state.mode)||mode;state.attempts=record?.attempts||0;persist();modal.close();render()}catch{$('#nameError').textContent='無法讀取玩家紀錄，請確認網路後再試。'}}
function nextPlayer(){if(busy)return;state={name:'',named:false,mode:null,attempts:0,history:[],selected:[null,null,null]};step=0;persist();$('.scene').className='scene';render();start()}
function render(){ let playerLabel=$('#playerLabel');if(!playerLabel){playerLabel=document.createElement('button');playerLabel.id='playerLabel';playerLabel.className='secondary';playerLabel.style.cssText='width:auto;margin:0;padding:7px 12px;background:#fffdf0e8;font-size:12px';playerLabel.onclick=()=>{if(!busy)start()};$('.scene-head').prepend(playerLabel)}playerLabel.textContent='玩家：'+(state.named?state.name:'請輸入名字');playerLabel.disabled=busy; $('#steps').innerHTML=parts.map((p,i)=>`<button ${busy?'disabled':''} class="${i===step?'active':''} ${state.selected[i]!==null?'done':''}" onclick="go(${i})">0${i+1} ${p}</button>`).join('');$('#partTitle').textContent='選擇'+parts[step]+'材料';$('#partHint').textContent=['主幹額定載重需求：400 kg','單條拉繩額定載重需求：100 kg','單個座椅額定載重需求：100 kg'][step];$('#materials').innerHTML=data[step].map((m,i)=>`<button class="material ${state.selected[step]===i?'selected':''}" ${busy||state.attempts>=LIMIT?'disabled':''} onclick="select(${i})"><img class="material-photo" src="${photoKeys[step][i]}.jpg" alt="${m[1]}實物示意照片"><span><b>${m[1]}</b><small>額定載重 ${specs[step][i].load} kg · 配置費用 NT$ ${specs[step][i].cost.toLocaleString()}</small></span></button>`).join('');$('#remaining').textContent=`剩餘 ${LIMIT-state.attempts} / 3 次`;$('#summary').textContent=parts.map((p,i)=>p+'：'+(state.selected[i]===null?'待選擇':data[i][state.selected[i]][1])).join('　／　');$('#build').disabled=busy||state.attempts>=LIMIT||state.selected.some(x=>x===null);$('#build').textContent=busy?'製作中…':state.attempts>=LIMIT?'本輪挑戰已完成':'開始製作 ↗';if(state.selected[0]!==null)$('#pole').setAttribute('fill',data[0][state.selected[0]][5]);if(state.selected[1]!==null)$('#ropes').setAttribute('stroke',data[1][state.selected[1]][5]);if(state.selected[2]!==null)$('#seat').setAttribute('fill',data[2][state.selected[2]][5])}
function go(i){if(!busy){step=i;render()}}function select(i){if(busy||state.attempts>=LIMIT)return;state.selected[step]=i;$('.scene').classList.remove('success','failed');persist();render();if(step<2)setTimeout(()=>{if(!busy){step++;render()}},200)}
async function build(){if(!state.named){start();return}if(busy||state.attempts>=LIMIT||state.selected.some(x=>x===null))return;busy=true;render();try{if(!window.recordAttempt)throw new Error('CONNECT');const record=await window.recordAttempt([...state.selected],state.name,state.mode);state.attempts=record.attempts;}catch(error){busy=false;render();open(`<h2>尚未開始製作</h2><p>${error.message==='LIMIT'?'三次機會已用完，請查看排行榜。':'無法確認雲端挑戰次數，請確認連線後重試。'}</p><button class="primary" onclick="modal.close()">返回</button>`);return}randomizeHammers();persist();$('.scene').className='scene building';$('#sceneCaption').textContent='森林工作坊正在敲敲打打…';render();setTimeout(()=>{const chosen=state.selected.map((x,i)=>data[i][x]);const failed=state.selected.map((x,i)=>specs[i][x].load<requirements[i]?`${parts[i]} ${specs[i][x].load} kg ＜ ${requirements[i]} kg`:null).filter(Boolean);const cost=state.selected.reduce((a,x,i)=>a+specs[i][x].cost,0);if(cost>3000)failed.push(`總費用 NT$ ${cost} ＞ 預算 NT$ 3,000`);const total=+chosen.reduce((a,m)=>a+m[3],0).toFixed(1);const result={success:!failed.length,total,cost,materials:chosen.map(x=>x[1]),name:state.name,mode:state.mode,attempt:state.attempts};state.history.push(result);persist();busy=result.success;$('.scene').className='scene '+(failed.some(x=>x.includes('kg'))?'failed':'success');$('#sceneCaption').textContent=result.success?'建造成功！讓森林裡的快樂旋轉起來。':failed.some(x=>x.includes('kg'))?'載重未達需求，請調整材料。':'遊樂設施可以旋轉，但費用超出預算，未通過驗收。';render();setTimeout(()=>result.success?showThankYou(result):showResult(result,failed),result.success?4500:1100)},3000)}
function showResult(r,failed){completedResult=r;completedFailures=failed;open(`<span class="eyebrow">第 ${r.attempt} 次挑戰 · 成績公布</span><h2>${r.success?'製作成功，通過任務驗收！':'未通過任務驗收。'}</h2>${r.success?'<p>載重與預算符合任務規格。</p>':`<p>${failed.map(escapeText).join('、')}，請比較載重與預算後調整。</p>`}${r.materials.map((m,i)=>`<div class="row"><span>${parts[i]}</span><span>${escapeText(m)}</span></div>`).join('')}<p>本次總費用：NT$ ${r.cost.toLocaleString()}／預算 NT$ 3,000</p><p>剩餘 ${LIMIT-state.attempts} 次機會。</p><button class="primary" onclick="showCarbonDetails()">查看本次碳排明細 →</button><button class="secondary" onclick="${state.attempts<LIMIT?'modal.close()':'showBoard()'}">${state.attempts<LIMIT?'回到工作臺':'查看大家的排行'}</button>`)}
function showCarbonDetails(){const r=completedResult;if(!r)return;open(`<span class="eyebrow">成績已公布 · 碳排揭曉</span><h2>這次製作的碳排</h2><div class="big">${r.total.toFixed(1)} <small style="font:14px sans-serif">kg CO₂e</small></div>${r.materials.map((name,i)=>`<div class="row"><span>${parts[i]} · ${escapeText(name)}</span><b>${data[i].find(m=>m[1]===name)[3].toFixed(1)} kg CO₂e</b></div>`).join('')}<p class="fine">碳排為該部位整組配置的模擬值，尚未完成資料來源核實。</p><button class="primary" onclick="showResult(completedResult,completedFailures)">返回成績</button><button class="secondary" onclick="showBoard()">查看大家的排行</button>`)}
function showLocalBoard(){const rows=state.history.filter(x=>x.success&&x.mode===state.mode).sort((a,b)=>a.total-b.total);let rank=0;open(`<span class="eyebrow">我的成功紀錄</span><h2>森林低碳榜</h2><p>這裡保存本瀏覽器的成功挑戰，尚未連接多人排行榜。碳排相同者並列。</p>${rows.length?rows.map((r,i)=>{if(!i||r.total!==rows[i-1].total)rank=i+1;return `<div class="row"><span>第 ${rank} 名 · 第 ${r.attempt} 次挑戰</span><b>${r.total.toFixed(1)} kg CO₂e</b></div>`}).join(''):'<p>還沒有成功作品，完成第一座遊樂設施吧。</p>'}<p>已使用 ${state.attempts}／3 次；成功 ${rows.length} 次。</p><button class="primary" onclick="modal.close()">回到森林</button>`)}
function disabledNewRound(){state={name:'森林旅人',mode:null,attempts:0,history:[],selected:[null,null,null]};step=0;persist();$('.scene').className='scene';render();start()}
function showInfo(){open(`<span class="eyebrow">FOREST PLAY LAB</span><h2>環保遊樂設施製作指南</h2><p>① 選擇主幹、拉繩與座椅。<br>② 三個部位選齊後，按「開始製作」。<br>③ 每次製作使用一次機會，成功或失敗都計次。<br>碳排在選材時隱藏，成績公布後按「查看本次碳排明細」揭曉。<br>④ 成功後比較碳排，三次中越低越好。</p><p>材料照片為外觀示意，回收狀態與適用性依卡片文字設定。<a href="credits.html" target="_blank" rel="noopener">照片來源與授權</a>。主幹需 400 kg、每條拉繩與每個座椅需 100 kg；總費用不得超過 NT$3,000。三次機會由雲端計次。載重、費用與碳排皆為模擬設定，尚非核實資料。結構判定為簡化教學規則。</p><button class="primary" onclick="modal.close()">我知道了</button><button class="secondary" onclick="showStory()">重看任務故事</button>`)}
modal.addEventListener('cancel',e=>{if(storyActive||!state.mode)e.preventDefault()});render();showStory();

// A rigid horizontal carousel revolves around a stationary vertical axis.
// Each beam, rope and seat is projected individually so front/back depth stays visible.
const svgNS='http://www.w3.org/2000/svg';
const rotor=document.querySelector('#ride');
const poleNode=document.querySelector('#pole');
const rotorBack=document.createElementNS(svgNS,'g');
const rotorFront=document.createElementNS(svgNS,'g');
rotorBack.id='rotor-back';rotorFront.id='rotor-front';
rotor.parentNode.insertBefore(rotorBack,poleNode);
rotor.parentNode.appendChild(rotorFront);
rotor.style.display='none';
function projectPoint(x,z,y=333){return [350+x,y+z*.29]}
function svgShape(tag,attrs){const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n}
function drawCarousel(angle){
 rotorBack.replaceChildren();rotorFront.replaceChildren();
 const seatColor=state.selected[2]===null?'#a38151':data[2][state.selected[2]][5];
 const ropeChoice=state.selected[1];
 const ropeColor=ropeChoice===null?'#d5c8a1':['#3298ad','#b69c67','#657c80','#eee2bc'][ropeChoice];
 const ropeWidth=ropeChoice===null?3.5:[5,5,3.5,1.3][ropeChoice];
 updatePoleMaterial();
 const items=[];const count=4,radius=205;
 const point=(a,r=radius,y=333)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;return {x,z,p:projectPoint(x,z,y)}};
 for(let i=0;i<count;i++){
  const a=angle+i*Math.PI*2/count,b=angle+(i+1)*Math.PI*2/count;
  const p=point(a),q=point(b),inner=point(a,36);
  items.push({z:(p.z+q.z)/2,n:svgShape('line',{x1:p.p[0],y1:p.p[1],x2:q.p[0],y2:q.p[1],stroke:'#6b5034','stroke-width':11,'stroke-linecap':'round'})});
  items.push({z:p.z/2,n:svgShape('line',{x1:inner.p[0],y1:inner.p[1],x2:p.p[0],y2:p.p[1],stroke:'#a38253','stroke-width':8,'stroke-linecap':'round'})});
  items.push({z:p.z/2,n:svgShape('line',{x1:350,y1:132,x2:p.p[0],y2:p.p[1],stroke:ropeColor,'stroke-width':ropeWidth,'stroke-dasharray':ropeChoice===2?'7 3':ropeChoice===3?'2 1':'none'})});
  // Distinct planks and coloured cloth markers make the circular travel legible.
  const corners=[point(a-(state.selected[2]===3?.23:.17),178,329),point(a+(state.selected[2]===3?.23:.17),178,329),point(a+(state.selected[2]===3?.23:.17),state.selected[2]===3?232:224,329),point(a-(state.selected[2]===3?.23:.17),state.selected[2]===3?232:224,329)];
  items.push({z:p.z,n:svgShape('polygon',{points:corners.map(c=>c.p.join(',')).join(' '),fill:state.selected[2]===null?seatColor:['url(#texture-wood)','url(#texture-newwood)','url(#texture-plastic)','url(#texture-cardboard)'][state.selected[2]],stroke:state.selected[2]===2?'#35594a':state.selected[2]===3?'#98764e':'#634a31','stroke-width':2.5,'stroke-linejoin':'round'})});
  if(i%2===0){const tail=point(a,220,350);items.push({z:p.z+1,n:svgShape('path',{d:`M ${p.p[0]} ${p.p[1]} Q ${tail.p[0]+8} ${tail.p[1]+20} ${tail.p[0]-3} ${tail.p[1]+35}`,stroke:['#428f9d','#e0ba50','#8b9b48','#b97a59'][i/2],'stroke-width':9,fill:'none','stroke-linecap':'round'})})}
 }
 items.sort((a,b)=>a.z-b.z).forEach(o=>(o.z<0?rotorBack:rotorFront).appendChild(o.n));
 rotorFront.appendChild(svgShape('ellipse',{cx:350,cy:333,rx:20,ry:9,fill:'#bd9b65',stroke:'#674c31','stroke-width':3}));
}
let carouselAngle=.32,previousFrame=0;
function animateCarousel(timestamp){const dt=previousFrame?Math.min((timestamp-previousFrame)/1000,.05):0;previousFrame=timestamp;if(document.querySelector('.scene').classList.contains('success')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)carouselAngle+=dt*.8;drawCarousel(carouselAngle);requestAnimationFrame(animateCarousel)}
requestAnimationFrame(animateCarousel);

function randomizeHammers(){
 const group=document.querySelector('#hammers');group.replaceChildren();
 const count=2+Math.floor(Math.random()*2);
 const positions=[[205,185],[425,255],[285,315],[165,285],[395,165]];
 for(let i=positions.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[positions[i],positions[j]]=[positions[j],positions[i]]}
 for(let i=0;i<count;i++){
  const [x,y]=positions[i];const mallet=svgShape('image',{href:'mallet-cutout.png',x:x+Math.random()*22-11,y:y+Math.random()*20-10,width:125,height:105,class:'mallet'});
  mallet.style.animationDelay=(-(Math.random()*.5)).toFixed(2)+'s';mallet.style.animationDuration=(.35+Math.random()*.25).toFixed(2)+'s';group.appendChild(mallet);
 }
}
function installMaterialTextures(){
 const defs=document.querySelector('svg defs');
 for(const [key,file] of [['wood','wood'],['driftwood','driftwood'],['newwood','wood'],['plastic','plastic'],['cardboard','cardboard']]){
  const pattern=svgShape('pattern',{id:'texture-'+key,patternUnits:'userSpaceOnUse',width:key==='wood'?90:65,height:90});
  pattern.appendChild(svgShape('image',{href:''+file+'.jpg',width:key==='wood'?90:65,height:90,preserveAspectRatio:'xMidYMid slice'}));
  if(key==='newwood')pattern.appendChild(svgShape('rect',{width:65,height:90,fill:'#d6a15a',opacity:.52}));defs.appendChild(pattern);
 }
 const concrete=svgShape('pattern',{id:'texture-concrete',width:25,height:25,patternUnits:'userSpaceOnUse'});
 concrete.appendChild(svgShape('rect',{width:25,height:25,fill:'#b8b8ac'}));
 for(let i=0;i<12;i++)concrete.appendChild(svgShape('circle',{cx:(i*13)%25,cy:(i*7)%25,r:i%2?.8:1.4,fill:i%2?'#e0dfd4':'#93978d'}));defs.appendChild(concrete);
 const steel=svgShape('linearGradient',{id:'texture-steel',x1:0,y1:0,x2:1,y2:0});
 for(const [offset,color] of [[0,'#53626a'],[.25,'#c8d4d6'],[.48,'#f1f6f2'],[.6,'#84979e'],[1,'#465963']])steel.appendChild(svgShape('stop',{offset,'stop-color':color}));defs.appendChild(steel);
 const grain=document.querySelectorAll('#structure > path');grain.forEach(n=>{if(n.id!=='pole')n.style.display='none'});
}
function updatePoleMaterial(){
 const choice=state.selected[0];
 const shapes=['M335 400L340 100Q350 87 360 100L365 400Z','M328 400L340 290L333 215L345 100L358 96L363 220L358 300L371 400Z','M331 400L331 98L369 98L369 400Z','M326 400L332 95L368 95L374 400Z'];
 poleNode.setAttribute('d',shapes[choice===null?0:choice]);
 poleNode.setAttribute('fill',choice===null?'url(#wood)':['url(#texture-wood)','url(#texture-driftwood)','url(#texture-steel)','url(#texture-concrete)'][choice]);
 poleNode.setAttribute('stroke',choice===2?'#4b606a':choice===3?'#8c9085':'#705132');
}
installMaterialTextures();

function showStory(page=0){storyActive=true;const scenes=[{animal:'小熊',portrait:'bear',title:'森林需要你的幫忙！',text:'森林的同伴想一起玩耍。請幫我們製作一座會旋轉的環保遊樂設施，讓大家開心玩，也減少碳排。',button:'確認，聽兔子說 →'},{animal:'兔子',portrait:'rabbit',title:'一起完成製作任務！',text:'請依序挑選主幹、拉繩和座椅，比較載重、碳排與費用。預算是 3,000 元，每人有 3 次機會。準備好就輸入名字吧！',button:'確認，輸入玩家名字 →'}];const scene=scenes[page];open(`<div class="animal-story"><span class="eyebrow">森林同伴的邀請 · ${page+1} / 2</span><div class="animal-stage"><img class="animal-character" src="${scene.portrait}.png" alt="${scene.animal}，獨立角色"><span class="speaker">${scene.animal}說</span></div><h2>${scene.title}</h2><p class="animal-speech">「${scene.text}」</p><div class="story-dots" aria-label="故事第 ${page+1} 頁，共 2 頁"><i class="${page===0?'on':''}"></i><i class="${page===1?'on':''}"></i></div><button class="primary" onclick="${page===0?'showStory(1)':'finishStory()'}">${scene.button}</button>${page===1?'<button class="secondary" onclick="showStory(0)">回看小熊的話</button>':''}</div>`)}
function finishStory(){storyActive=false;start()}
async function showBoard(){
 open('<h2>大家的森林低碳榜</h2><p>正在讀取雲端成績…</p>');
 if(!window.loadScores){open('<h2>大家的森林低碳榜</h2><p>共享排行榜尚未連接 Firebase，現在的挑戰紀錄只保存在這個瀏覽器。</p><button class="primary" onclick="showLocalBoard()">查看我的紀錄</button>');return}
 try{const rows=await window.loadScores(state.mode);let rank=0;open(`<h2>大家的森林低碳榜</h2><button class="secondary" onclick="showBoard()">↻ 刷新排名</button><p>每位玩家保留最低碳排的成功成績。相同碳排並列。</p>${rows.length?rows.map((r,i)=>{if(!i||r.total!==rows[i-1].total)rank=i+1;return `<div class="row"><span>第 ${rank} 名 · ${escapeText(r.name)}</span><b>${r.total.toFixed(1)} kg CO₂e</b></div>`}).join(''):'<p>目前還沒有成功成績。</p>'}<button class="primary" onclick="modal.close()">回到森林</button><button class="secondary" onclick="showLocalBoard()">我的挑戰紀錄</button><button class="secondary" onclick="restartCurrentPlayer()">同名重新挑戰（3 次）</button><button class="secondary" onclick="nextPlayer()">下一位玩家</button>`)}catch{open('<h2>排行榜暫時無法讀取</h2><p>請確認網路連線後再試。</p><button class="primary" onclick="showBoard()">重新讀取</button><button class="secondary" onclick="modal.close()">回到森林</button>')}
}
function escapeText(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

window.addEventListener('forest-cloud-ready',async()=>{try{const record=await window.cloudReady(state.name);if(record){state.attempts=record.attempts;state.mode=record.mode;if(!state.named)state.name=record.name;persist();render()}}catch{}});

function showThankYou(result){completedResult=result;busy=false;render();open(`<div class="animal-story celebration"><span class="eyebrow">製作成功 · 森林同伴的感謝</span><div class="animal-stage"><img class="animal-character animal-hop" src="bear.png" alt="開心跳出來的小熊"><span class="speaker">小熊說</span></div><h2>謝謝你，${escapeText(result.name)}！</h2><p class="animal-speech">「謝謝 ${escapeText(result.name)}，幫我們打造環保的遊樂設施！」</p><button class="primary" onclick="showResult(completedResult,[])">查看製作成果 →</button></div>`)}

async function restartCurrentPlayer(){if(busy)return;if(!state.named){start();return}open('<h2>正在準備新一輪…</h2>');try{const record=await window.restartPlayer(state.name);state.attempts=0;state.history=[];state.selected=[null,null,null];if(record)state.mode=record.mode;step=0;persist();$('.scene').className='scene';$('#sceneCaption').textContent='新一輪開始！每輪有三次製作機會。';render();modal.close()}catch{open('<h2>暫時無法重新挑戰</h2><p>請確認網路連線後重試。</p><button class="primary" onclick="restartCurrentPlayer()">重試</button>')}}
