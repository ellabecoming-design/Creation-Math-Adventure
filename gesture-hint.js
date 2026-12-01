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

function gestureHint(scope, nextAction, {tutorial, glow} = {}) {
  clearGestureHint();
  if (!scope) return;

  const listeners = new AbortController();
  const options = {capture: true, signal: listeners.signal};
  const held = new Set();
  let lastMovement = null;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let demonstrated=false;
  const shouldDemonstrate = () => tutorial && !demonstrated;
  const waitTime = () => shouldDemonstrate() ? 0 : 11000;
  let timer, frame, overlay, stop, idleSince;
  let highlighted = [];

  function hide() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    overlay?.remove();
    overlay = null;
    highlighted.forEach(button => button.classList.remove('action-glimmer'));
    highlighted = [];
  }

  function schedule() {
    hide();
    if (!scope.isConnected) return stop();
    if (!document.hidden && held.size === 0) {
      idleSince = performance.now();
      timer = setTimeout(show, waitTime());
    }
  }

  function bounds(element, allowDisabled = false) {
    if (!element?.isConnected || !allowDisabled && element.matches(':disabled')) return null;
    const {x, y, width, height} = element.getBoundingClientRect();
    if (!width || !height) return null;
    return {x, y, width, height};
  }

  function demoRetry(){
    hide();
    if(scope.isConnected&&!document.hidden&&!held.size)timer=setTimeout(show,180);
  }

  function show(forceDemo = false) {
    if (!scope.isConnected) return stop();
    const remaining = waitTime() - (performance.now() - idleSince);
    if (!forceDemo && remaining > 1) {
      timer = setTimeout(show, remaining);
      return;
    }
    const action = nextAction();
    if (!action) { demoRetry(); return; }
    const demo = forceDemo || shouldDemonstrate();
    const mode = action.mode ?? (action.destination ? 'move' : 'tap');
    const started = performance.now();
    const targetOf = value => value instanceof Element ? value : value.target;
    const getBounds = value => bounds(demo ? targetOf(value) : glow ? glow(value) : targetOf(value));
    if (!getBounds(action)) return schedule();

    overlay = document.createElement('span');
    overlay.className = demo ? 'gesture-hand' : 'gesture-glow';
    overlay.setAttribute('aria-hidden', 'true');
    if (demo) {
      const target = targetOf(action);
      const button = target?.closest('button:not(:disabled)');
      const candidates = action.points?.length ? action.points :
        button ? [button] : [...(target?.querySelectorAll('button:not(:disabled)') ?? [])];
      highlighted = [...new Set(candidates.map(point => point.closest('button:not(:disabled)'))
        .filter(candidate => candidate && bounds(candidate) && !candidate.classList.contains('action-glimmer')))];
      for (const candidate of highlighted) {
        candidate.classList.add('action-glimmer');
      }
      overlay.innerHTML = '<svg viewBox="0 0 48 52" width="48" height="52" focusable="false"><path d="M21 45c-3-3-6-6-8-10l-5-9a4 4 0 0 1 6-5l5 5V8a4 4 0 1 1 8 0v13a4 4 0 0 1 7 1 4 4 0 0 1 6 2c4 0 5 3 5 6v5c0 5-2 9-5 13H24Z" fill="#fff7da" stroke="#184369" stroke-width="2.5" stroke-linejoin="round"/></svg>';
      demonstrated=true;
      if (tutorial) rememberGesture(tutorial);
    }
    if (!demo) {
      const symbol = document.createElement('span');
      symbol.className = 'gesture-action-symbol';
      symbol.textContent = {rub:'✋ ↔',move:'↔',trace:'✎',count:'☝',tap:'☝',choose:'☝'}[mode] ?? '☝';
      overlay.append(symbol);
    }
    document.body.append(overlay);
    function update(now) {
      if (!scope.isConnected) return stop();
      const action = nextAction();
      if (!action || now - started > (demo ? Math.max(2700,(action.points?.length??0)*430) : 2100)) return schedule();
      const rect = getBounds(action);
      if (!rect) return schedule();
      if (!demo) {
        overlay.style.left = rect.x + 'px';
        overlay.style.top = rect.y + 'px';
        overlay.style.width = rect.width + 'px';
        overlay.style.height = rect.height + 'px';
      } else {
        const duration=action.points?.length?Math.max(1300,action.points.length*430):1300;
        const phase = ((now - started) % duration) / duration;
        const motion = reducedMotion ? 0 : Math.min(1, phase / .78);
        overlay.style.opacity = reducedMotion ? 1 : Math.min(1, (1-phase)*8);
        let x = rect.x + rect.width / 2;
        let y = rect.y + rect.height / 2;
        if (action.points?.length) {
          const point = bounds(action.points[Math.min(action.points.length-1,Math.floor(phase*action.points.length))],true);
          if(point){x=point.x+point.width/2;y=point.y+point.height/2-8*(1-Math.sin((phase*action.points.length%1)*Math.PI));}
        } else if (action.point) {
          ({x, y} = action.point(motion));
        } else if (action.mode === 'choose') {
          x = rect.x + rect.width * (.18 + motion * .64);
          y = rect.y + Math.min(rect.height * .15, 15);
        } else if (action.mode === 'count') {
          x = rect.x + rect.width * .5;
          y = rect.y + rect.height * (1 - .23 * Math.floor(motion * 3));
        } else if (action.mode === 'rub' && !reducedMotion) {
          const phase = (now - started) / 1150 * Math.PI * 2;
          x += Math.sin(phase) * Math.min(rect.width * .35, 65);
          y += Math.sin(phase * 2) * Math.min(rect.height * .26, 45);
        } else if (action.destination) {
          const end = bounds(action.destination, true);
          if (end) {
            x += (end.x + end.width / 2 - x) * motion;
            y += (end.y + end.height / 2 - y) * motion;
          }
        } else {
          y -= (1 - Math.sin(motion * Math.PI)) * 14;
        }
        overlay.style.left = (x + 5) + 'px';
        overlay.style.top = y + 'px';
      }
      frame = requestAnimationFrame(update);
    }
    update(started);
  }

  stop = () => { hide(); listeners.abort(); };
  clearGestureHint = stop;
  document.addEventListener('pointerdown', event => {
    held.add(event.pointerId);
    lastMovement = event;
    schedule();
  }, options);
  document.addEventListener('pointermove', event => {
    if (!held.has(event.pointerId)) return;
    if (lastMovement && Math.hypot(event.clientX-lastMovement.clientX,event.clientY-lastMovement.clientY)<5) return;
    lastMovement = event;
    schedule();
  }, options);
  for (const type of ['pointerup','pointercancel']) {
    document.addEventListener(type, event => { held.delete(event.pointerId); schedule(); }, options);
  }
  document.addEventListener('keydown', scheduleAfterInput, options);
  document.addEventListener('visibilitychange', scheduleAfterInput, options);
  window.addEventListener('blur', scheduleAfterInput, {signal: listeners.signal});
  function scheduleAfterInput() { held.clear(); schedule(); }
  schedule();
  return () => {
    hide();
    show(true);
  };
}
