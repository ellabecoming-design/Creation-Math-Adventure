// Shared forgiving finger-paint interaction. Nine sample points; four complete a region.
function paintRegion(el,done,{color='gold',orb=false,enabled=()=>true,register=null,steps=4}={}){
 let marks=new Set(),finished=false,active=false;el.style.touchAction='none';el.style.cursor='pointer';el.onclick=null;
 function paint(ev){if(finished||!enabled())return;let r=el.getBoundingClientRect(),x=Math.max(0,Math.min(2,Math.floor((ev.clientX-r.left)/r.width*3))),y=Math.max(0,Math.min(2,Math.floor((ev.clientY-r.top)/r.height*3)));const mark=y*3+x;if(marks.has(mark))return;marks.add(mark);let p=marks.size/steps;if(orb)el.style.filter=`brightness(${.42+.58*Math.min(1,p)}) saturate(${.65+.35*Math.min(1,p)}) drop-shadow(0 0 ${p*15}px gold)`;else el.style.backgroundImage=[...marks].map(i=>`radial-gradient(circle at ${((i%3)+.5)*100/3}% ${(Math.floor(i/3)+.5)*100/3}%, ${color} 0 18%, transparent 35%)`).join(',');if(marks.size>=steps)finish()}
 function finish(){if(finished||!enabled())return;finished=true;el.style.backgroundImage='';if(orb)el.style.filter='';done(el)}
 if(register){
  register(el,(_,point)=>paint(point));
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();finish()}};
  return;
 }
 let taps=0;el.addEventListener('pointerdown',e=>{if(finished||!enabled())return;e.preventDefault();active=true;el.setPointerCapture(e.pointerId);paint(e);if(++taps>=steps)finish()});el.addEventListener('pointermove',e=>{if(active)paint(e)});for(let k of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,()=>active=false);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();finish()}};
}

// One stroke can continue across blank space and into another paint target.
function paintAcross(board) {
  const brushes = new Map();
  let pointer = null, previous = null, target = null;
  board.style.touchAction = 'none';

  function reset() {
    pointer = previous = target = null;
  }
  board.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0 || !brushes.has(event.target.closest('button'))) return;
    pointer = event.pointerId;
    previous = event;
    board.setPointerCapture(pointer);
  });
  board.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    const samples = event.getCoalescedEvents?.() ?? [];
    for (const sample of samples.length ? samples : [event]) {
      const dx = sample.clientX - previous.clientX, dy = sample.clientY - previous.clientY;
      if (Math.hypot(dx,dy) < 2) continue;
      const steps = Math.ceil(Math.hypot(dx,dy) / 5);
      let from = previous;
      for (let i=1; i<=steps; i++) {
        const point = {clientX:previous.clientX+dx*i/steps,clientY:previous.clientY+dy*i/steps};
        const hit = document.elementFromPoint(point.clientX,point.clientY)?.closest('button');
        if (brushes.has(hit)) brushes.get(hit)(hit === target ? from : point,point);
        target = hit;
        from = point;
      }
      previous = sample;
    }
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    board.addEventListener(type, event => { if (event.pointerId === pointer) reset(); });
  }
  return (button, brush) => brushes.set(button, brush);
}

function showPaintNumber(button, number) {
  const label = document.createElement('span');
  label.className = 'paint-ordinal';
  label.textContent = number;
  button.append(label);
}
