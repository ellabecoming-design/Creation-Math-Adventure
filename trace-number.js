const traceNumberWords = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
const numberStrokes = [
  [],
  ['M33 34 L51 18 L51 83'],
  ['M27 35 Q28 16 51 17 Q76 18 72 39 Q69 52 27 81 L76 81'],
  ['M27 27 Q58 7 72 29 Q77 45 50 49 Q77 49 75 68 Q71 92 27 77'],
  ['M61 18 L23 60 L77 60', 'M61 18 L61 83'],
  ['M74 18 L34 18 L29 48 Q54 36 70 50 Q82 65 67 77 Q50 91 26 77'],
  ['M70 19 Q42 13 30 47 Q16 82 49 83 Q77 83 76 61 Q75 42 54 42 Q38 42 29 54'],
  ['M25 19 L76 19 L43 83']
];

function traceDayNumber(number, next, cinematic = null) {
  const overlay = document.createElement('section');
  overlay.className = 'trace-screen';
  const labels = {en:['Trace the number','Start'],ko:['숫자를 따라 써요','시작'],fil:['Bakatin ang numero','Simulan']};
  const language = GameSettings.get('lang','en');
  const [title, start] = labels[language] || labels.en;
  const dayLabel = language === 'ko' ? `${number}일째` : language === 'fil' ? `Araw ${number}` : `Day ${number}`;
  const chapter = titleWords[language]?.[number-1] || titleWords.en[number-1];
  overlay.innerHTML = `<header><h2>${dayLabel} · ${chapter}</h2><p>${title}</p></header><svg viewBox="0 0 100 100" role="img" aria-label="${number}"></svg><button type="button" hidden aria-label="${start}">➜</button>`;
  setVisualPrompt(overlay.querySelector('header p'),title,0);
  const svg = overlay.querySelector('svg');
  const button = overlay.querySelector('button');
  const strokes = numberStrokes[number].map(d => {
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);
    svg.append(path);
    return path;
  });
  const ink = strokes.map(path => {
    const line = path.cloneNode();
    line.classList.add('trace-ink');
    const length = path.getTotalLength();
    line.style.strokeDasharray = length;
    line.style.strokeDashoffset = length;
    svg.append(line);
    return line;
  });
  const dot = document.createElementNS('http://www.w3.org/2000/svg','circle');
  dot.setAttribute('r', '4');
  svg.append(dot);
  if (cinematic) {
    cinematic.classList.add('tracing');
    cinematic.append(overlay);
  } else document.body.append(overlay);

  let current = 0, distance = 0, pointer = null;
  let reading = Promise.resolve(), continuing = false;
  function moveDot() {
    const p = strokes[current].getPointAtLength(distance);
    dot.setAttribute('cx',p.x);
    dot.setAttribute('cy',p.y);
  }
  moveDot();
  gestureHint(overlay, () => {
    if (current === strokes.length) return button;
    const stroke = strokes[current];
    return {
      target: svg,
      mode: 'trace',
      point: progress => {
        const point = stroke.getPointAtLength(Math.min(stroke.getTotalLength(), distance + progress * 32));
        const position = new DOMPoint(point.x, point.y).matrixTransform(svg.getScreenCTM());
        return {x: position.x, y: position.y};
      }
    };
  }, {tutorial:'trace',glow:()=>current<strokes.length?dot:button});
  button.onclick = async () => {
    if (current !== strokes.length || !overlay.isConnected || continuing) return;
    continuing = true;
    clearGestureHint();
    await reading;
    if (!overlay.isConnected) return;
    overlay.remove();
    next();
  };
  let lastPoint = null;
  const tolerance = 17;
  function draw(event) {
    const path = strokes[current];
    const length = path.getTotalLength();
    const matrix = svg.getScreenCTM().inverse();
    const samples = event.getCoalescedEvents?.() || [];
    for (const sample of samples.length ? samples : [event]) {
      const point = new DOMPoint(sample.clientX, sample.clientY).matrixTransform(matrix);
      const from = lastPoint || point;
      const steps = Math.max(1, Math.ceil(Math.hypot(point.x-from.x, point.y-from.y) / 2.5));
      for (let i=1; i<=steps && distance<length; i++) {
        const x = from.x + (point.x-from.x)*i/steps;
        const y = from.y + (point.y-from.y)*i/steps;
        while (distance<length) {
          const expected = path.getPointAtLength(distance);
          if (Math.hypot(x-expected.x,y-expected.y)>tolerance) break;
          distance = Math.min(length,distance+1.25);
        }
      }
      lastPoint = point;
    }
    ink[current].style.strokeDashoffset = length - distance;
    moveDot();
    if (distance < length) return;
    rememberGesture('trace');
    pointer = null;
    lastPoint = null;
    current++;
    distance = 0;
    if (current < strokes.length) moveDot();
    else {
      dot.remove();
      overlay.classList.add('trace-complete');
      FX.good(svg,true,false);
      reading = Promise.all([speak(traceNumberWords[number]),new Promise(resolve=>setTimeout(resolve,1050))]);
      button.onclick();
    }
  }
  svg.onpointerdown = event => {
    if (pointer !== null || current >= strokes.length || event.button !== 0) return;
    pointer = event.pointerId;
    lastPoint = null;
    svg.setPointerCapture(pointer);
    draw(event);
  };
  svg.onpointermove = event => { if (event.pointerId === pointer) draw(event); };
  svg.onpointerup = event => { if (event.pointerId === pointer) draw(event); };
  svg.onlostpointercapture = event => {
    if (event.pointerId === pointer) {
      pointer = null;
      lastPoint = null;
    }
  };
}
