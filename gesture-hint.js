// Demonstrate unfamiliar controls once, then draw attention without a pointer.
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
  const shouldDemonstrate = () => tutorial && !gestureSeen(tutorial);
  const waitTime = () => shouldDemonstrate() ? 6500 : 11000;
  let timer, frame, overlay, stop, idleSince;

  function hide() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    overlay?.remove();
    overlay = null;
  }

  function schedule() {
    hide();
    if (!scope.isConnected) return stop();
    if (!document.hidden) {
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

  function show() {
    if (!scope.isConnected) return stop();
    const remaining = waitTime() - (performance.now() - idleSince);
    if (remaining > 1) {
      timer = setTimeout(show, remaining);
      return;
    }
    const action = nextAction();
    if (!action) return schedule();
    const demo = shouldDemonstrate();
    const started = performance.now();
    const targetOf = value => value instanceof Element ? value : value.target;
    const getBounds = value => bounds(demo ? targetOf(value) : glow ? glow(value) : targetOf(value));
    if (!getBounds(action)) return schedule();

    overlay = document.createElement('span');
    overlay.className = demo ? 'gesture-hand' : 'gesture-glow';
    overlay.setAttribute('aria-hidden', 'true');
    if (demo) {
      overlay.textContent = '👆';
      rememberGesture(tutorial);
    }
    document.body.append(overlay);
    function update(now) {
      if (!scope.isConnected) return stop();
      const action = nextAction();
      if (!action || now - started > (demo ? 2700 : 2100)) return schedule();
      const rect = getBounds(action);
      if (!rect) return schedule();
      if (!demo) {
        overlay.style.left = rect.x + 'px';
        overlay.style.top = rect.y + 'px';
        overlay.style.width = rect.width + 'px';
        overlay.style.height = rect.height + 'px';
      } else {
        const motion = reducedMotion ? 0 : (1 - Math.cos((now - started) / 900 * Math.PI * 2)) / 2;
        let x = rect.x + rect.width / 2;
        let y = rect.y + rect.height / 2;
        if (action.point) {
          ({x, y} = action.point(motion));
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
          y -= motion * 10;
        }
        overlay.style.left = x + 'px';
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
}
