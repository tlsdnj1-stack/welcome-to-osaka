const supported=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight']);
export function createExplorerInput(){
 const keys=new Set();let stickX=0,stickY=0,run=false;
 return {
  keyDown(code,{editing=false}={}){if(editing||!supported.has(code))return false;keys.add(code);return true;},
  keyUp(code){return keys.delete(code);},
  setStick(x,y){if(!Number.isFinite(x)||!Number.isFinite(y)){stickX=stickY=0;return;}const length=Math.max(1,Math.hypot(x,y));stickX=x/length;stickY=y/length;},
  setRunning(value){run=Boolean(value);},
  reset(){keys.clear();stickX=stickY=0;run=false;},
  read(){let right=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+stickX,forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))+stickY;const scale=Math.max(1,Math.hypot(right,forward));return {right:right/scale,forward:forward/scale,running:run||keys.has('ShiftLeft')||keys.has('ShiftRight')};}
 };
}
const labels={ko:{map:'지도 이동',avatar:'캐릭터',male:'남자',female:'여자',title:'웰컴투 오사카',walk:'걸어서 탐방',inspect:'명소 보기',settings:'설정',run:'달리기',fullscreen:'전체 화면',desktop:'WASD / 방향키 이동 · Shift 달리기 · 드래그 시선',touch:'왼쪽 스틱 이동 · 화면 드래그 시선',rotate:'가로 화면에서 탐방하실 수 있습니다. 기기를 가로로 돌려 주세요.',stick:'이동 스틱',fullscreenError:'전체 화면을 사용할 수 없습니다'},ja:{map:'地図で移動',avatar:'キャラクター',male:'男性',female:'女性',title:'ようこそ大阪',walk:'歩いて巡る',inspect:'名所を見る',settings:'設定',run:'走る',fullscreen:'全画面',desktop:'WASD / 矢印キーで移動・Shiftで走る・ドラッグで視点',touch:'左スティックで移動・画面ドラッグで視点',rotate:'横向きにしてお楽しみください。',stick:'移動スティック',fullscreenError:'全画面にできません'}};
export function createExplorationUI({document:doc=globalThis.document,onWalk,onInspect,onMap,onAvatarChange}={}){
 const input=createExplorerInput(),win=doc.defaultView,root=doc.createElement('section');root.id='explorationHud';root.setAttribute('aria-label','도톤보리 탐방 조작');
 root.innerHTML='<div class="exploration-top"><strong data-copy="title"></strong><div class="exploration-actions"><button type="button" id="walkBtn" data-copy="walk"></button><button type="button" id="mapBtn" data-copy="map"></button><details id="explorationSettings"><summary data-copy="settings"></summary><div id="explorationSettingsContent"></div></details></div></div><div id="moveStick" role="application" tabindex="0"><span class="stick-arrows" aria-hidden="true">＋</span><span id="stickKnob" aria-hidden="true"></span></div><button type="button" id="runBtn" data-copy="run"></button><div class="exploration-hints"><span class="desktop-hint" data-copy="desktop"></span><span class="touch-hint" data-copy="touch"></span></div><div id="rotationHint" data-copy="rotate"></div><div id="explorationAnnouncement" role="status" aria-live="polite"></div>';
 doc.body.append(root);const get=id=>doc.getElementById(id),settings=get('explorationSettings'),content=get('explorationSettingsContent');
 for(const id of ['tools','musicPanel']){const el=get(id);if(el)content.append(el);}
 const avatarLabel=doc.createElement('label');avatarLabel.id='avatarGenderLabel';avatarLabel.htmlFor='avatarGender';avatarLabel.innerHTML='<span data-copy="avatar"></span><select id="avatarGender"><option value="male" data-copy="male"></option><option value="female" data-copy="female"></option></select>';content.prepend(avatarLabel);
 const fullscreen=doc.createElement('button');fullscreen.type='button';fullscreen.id='fullscreenBtn';fullscreen.dataset.copy='fullscreen';content.append(fullscreen);
 const stick=get('moveStick'),knob=get('stickKnob'),runButton=get('runBtn'),listeners=[];let walking=false,lang='ko',stickPointer=null,runPointer=null,avatarGender='male';
 const listen=(node,event,fn,options)=>{node.addEventListener(event,fn,options);listeners.push(()=>node.removeEventListener(event,fn,options));};
 const portrait=()=>win.innerHeight>win.innerWidth&&(win.innerWidth<=750||win.matchMedia('(pointer:coarse)').matches);
 const paused=()=>portrait()||settings.open||(get('sourcePanel')&&!get('sourcePanel').hidden);
 function release(){input.reset();stickPointer=runPointer=null;knob.style.transform='translate(0px,0px)';runButton.classList.remove('held');}
 function updateStick(event){const b=stick.getBoundingClientRect(),radius=b.width*.37,dx=event.clientX-b.left-b.width/2,dy=event.clientY-b.top-b.height/2,length=Math.max(radius,Math.hypot(dx,dy));input.setStick(dx/length,-dy/length);knob.style.transform=`translate(${dx/length*radius}px,${dy/length*radius}px)`;}
 listen(stick,'pointerdown',e=>{if(!walking||paused()||stickPointer!==null)return;e.preventDefault();e.stopPropagation();stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);updateStick(e);});
 listen(stick,'pointermove',e=>{if(e.pointerId!==stickPointer)return;e.preventDefault();e.stopPropagation();updateStick(e);});
 const stopStick=e=>{if(e.pointerId!==stickPointer)return;e.stopPropagation();input.setStick(0,0);stickPointer=null;knob.style.transform='translate(0px,0px)';};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(stick,event,stopStick);
 listen(runButton,'pointerdown',e=>{if(!walking||paused()||runPointer!==null)return;e.preventDefault();e.stopPropagation();runPointer=e.pointerId;runButton.setPointerCapture(e.pointerId);runButton.classList.add('held');input.setRunning(true);});
 const stopRun=e=>{if(e.pointerId!==runPointer)return;e.stopPropagation();runPointer=null;runButton.classList.remove('held');input.setRunning(false);};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(runButton,event,stopRun);
 listen(win,'keydown',e=>{if(!walking||paused())return;const editing=Boolean(e.target.closest?.('input,select,textarea,[contenteditable="true"]'));if(input.keyDown(e.code,{editing}))e.preventDefault();});
 listen(win,'keyup',e=>input.keyUp(e.code));listen(win,'blur',release);listen(doc,'visibilitychange',()=>{if(doc.hidden)release();});listen(win,'resize',release);listen(settings,'toggle',release);
 function setAvatarGender(value){if(value!=='male'&&value!=='female')return false;avatarGender=value;get('avatarGender').value=value;return true;}
 listen(get('avatarGender'),'change',()=>{const value=get('avatarGender').value;release();if(onAvatarChange?.(value)===false)get('avatarGender').value=avatarGender;else setAvatarGender(value);});
 get('mapBtn').hidden=!onMap;listen(get('mapBtn'),'click',()=>onMap?.());
 listen(get('walkBtn'),'click',()=>onWalk?.());
 listen(fullscreen,'click',async()=>{try{if(doc.fullscreenElement)await doc.exitFullscreen();else{await doc.documentElement.requestFullscreen();try{await win.screen.orientation?.lock?.('landscape');}catch{}}}catch{get('explorationAnnouncement').textContent=labels[lang].fullscreenError;}});
 if(!doc.documentElement.requestFullscreen)fullscreen.hidden=true;
 function setLanguage(value){lang=value==='ja'?'ja':'ko';for(const el of root.querySelectorAll('[data-copy]'))el.textContent=labels[lang][el.dataset.copy];stick.setAttribute('aria-label',labels[lang].stick);root.setAttribute('aria-label',lang==='ko'?'도톤보리 탐방 조작':'道頓堀さんぽ操作');}
 function setWalking(value){walking=Boolean(value);release();doc.body.classList.toggle('exploration-active',walking);get('walkBtn').setAttribute('aria-pressed',String(walking));if(walking){settings.open=false;if(get('sourcePanel'))get('sourcePanel').hidden=true;}}
 setLanguage(lang);setWalking(false);
 return {input,setWalking,setLanguage,setAvatarGender,get walking(){return walking;},get paused(){return Boolean(paused());},dispose(){release();for(const off of listeners)off();root.remove();doc.body.classList.remove('exploration-active');}};
}
