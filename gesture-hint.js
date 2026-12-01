// Demonstrate each new activity step, then draw attention after idle time.
const seenGestures = new Set();
let clearGestureHint = () => {};

function gestureSeen(name) {
  if (seenGestures.has(name)) return true;
  try { return sessionStorage.getItem('creationGesture.' + name) === 'seen'; }
  catch { return false; }
}

function rememberGesture(name) {
  seenGestures.add(name);
  try { sessionStorage.setItem('creationGesture.' + name, 'seen'); }
  catch { /* The current page still remembers the gesture. */ }
}

const gestureIdleMs = 14000;
const gestureTapMs = 1700;
let replayGestureHint = () => {};

function gestureHint(scope, nextAction, {tutorial, highlight = true, initial = true} = {}) {
  clearGestureHint();
  if (!scope) return;

  const listeners = new AbortController();
  const options = {capture:true, signal:listeners.signal};
  const held = new Set();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer, frame, hand;
  let highlighted = [];

  function hide(){
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    hand?.remove();
    hand = null;
    highlighted.forEach(button=>button.classList.remove('action-glimmer'));
    highlighted = [];
  }

  function stop(){
    hide();
    listeners.abort();
    if(clearGestureHint===stop)replayGestureHint=()=>{};
  }

  function schedule(delay=gestureIdleMs){
    hide();
    if(!scope.isConnected){stop();return}
    if(!document.hidden&&!held.size)timer=setTimeout(show,delay);
  }

  function bounds(element){
    if(!element?.isConnected||element.matches(':disabled'))return null;
    const box=element.getBoundingClientRect();
    return box.width&&box.height?box:null;
  }

  function show(){
    hide();
    if(!scope.isConnected){stop();return}
    if(document.hidden||held.size)return;
    const action=nextAction();
    if(!action){schedule(400);return}
    const target=action instanceof Element?action:action.target;
    if(!target){schedule(400);return}
    const targetButton=target.closest('button:not(:disabled)');
    const candidates=action.points?.length?action.points.filter(bounds):
      targetButton?[targetButton]:[...target.querySelectorAll('button:not(:disabled)')].filter(bounds);
    const points=action.point||action.destination||action.mode==='rub'?[target]:
      candidates.length?candidates.slice(0,2):[target];
    if(!points.some(bounds)){schedule(400);return}
    hand=document.createElement('span');
    hand.className='gesture-hand';
    hand.setAttribute('aria-hidden','true');
    hand.innerHTML='<span class="gesture-press"></span><svg viewBox="0 0 48 52" width="48" height="52" focusable="false"><path d="M21 45c-3-3-6-6-8-10l-5-9a4 4 0 0 1 6-5l5 5V8a4 4 0 1 1 8 0v13a4 4 0 0 1 7 1 4 4 0 0 1 6 2c4 0 5 3 5 6v5c0 5-2 9-5 13H24Z" fill="#fff7da" stroke="#184369" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    if(highlight){
      highlighted=[...new Set(candidates.map(item=>item.closest('button:not(:disabled)'))
        .filter(button=>button&&!button.classList.contains('action-glimmer')))];
      highlighted.forEach(button=>button.classList.add('action-glimmer'));
    }
    const pulse=hand.firstElementChild;
    document.body.append(hand);
    if(tutorial)rememberGesture(tutorial);
    const started=performance.now();


    function update(now){
      if(!scope.isConnected){stop();return}
      const elapsed=now-started;
      if(elapsed>=gestureTapMs*2||!nextAction()){schedule();return}
      const index=Math.floor(elapsed/gestureTapMs)%points.length;
      const phase=(elapsed%gestureTapMs)/gestureTapMs;
      const rect=bounds(points[index]);
      if(!rect){schedule();return}
      const motion=reducedMotion?0:Math.max(0,Math.min(1,(phase-.3)/.51));
      const press=phase<.25?phase/.25:phase<.68?1:Math.max(0,1-(phase-.68)/.32);
      let x=rect.x+rect.width/2;
      let y=rect.y+rect.height/2;
      if(action.point){
        ({x,y}=action.point(motion));
      }else if(action.destination){
        const end=bounds(action.destination);
        if(end){
          x+=(end.x+end.width/2-x)*motion;
          y+=(end.y+end.height/2-y)*motion;
        }
      }else if(action.mode==='rub'&&!reducedMotion){
        x+=Math.sin(motion*Math.PI*2)*Math.min(rect.width*.27,52);
        y+=Math.sin(motion*Math.PI*4)*Math.min(rect.height*.16,25);
      }
      hand.style.left=x+'px';
      hand.style.top=(y-(reducedMotion?0:15*(1-press)))+'px';
      hand.style.opacity=String(Math.min(1,phase*16,(1-phase)*12));
      pulse.style.opacity=phase>=.22&&phase<=.62&&highlight?String(.85*(1-(phase-.22)/.4)):'0';
      frame=requestAnimationFrame(update);
    }
    update(started);
  }

  clearGestureHint=stop;
  replayGestureHint=()=>{held.clear();show()};
  document.addEventListener('pointerdown',event=>{held.add(event.pointerId);hide()},options);
  for(const type of ['pointerup','pointercancel']){
    document.addEventListener(type,event=>{held.delete(event.pointerId);schedule()},options);
  }
  document.addEventListener('keydown',()=>schedule(),options);
  document.addEventListener('visibilitychange',()=>{held.clear();schedule()},options);
  window.addEventListener('blur',()=>{held.clear();schedule()},{signal:listeners.signal});
  schedule(initial?220:gestureIdleMs);
  return replayGestureHint;
}
