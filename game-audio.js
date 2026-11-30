const GameAudio = (() => {
  const root = new URL('audio/', document.currentScript.src);
  const music = new Audio(new URL('garden-music.mp3', root).href);
  music.loop = true;
  music.preload = 'auto';
  const cues = {
    light: .29, breeze: .20, water: .23, sprout: .21,
    stars: .22, birds: .19, 'grass-steps': .25, rest: .23
  };
  const effects = new Map();
  let activeEffect = null;
  let narrating = false;
  let fading = 0;

  const musicVolume = () => narrating ? .11 : .29;
  music.volume = musicVolume();

  function setNarrating(value) {
    narrating = value;
    cancelAnimationFrame(fading);
    const from = music.volume;
    const to = musicVolume();
    if (music.paused || Math.abs(from - to) < .005) {
      music.volume = to;
      return;
    }
    const start = performance.now();
    const duration = narrating ? 90 : 420;
    function fade(now) {
      const progress = Math.min(1, (now - start) / duration);
      music.volume = from + (to - from) * progress;
      if (progress < 1) fading = requestAnimationFrame(fade);
    }
    fading = requestAnimationFrame(fade);
  }

  function startMusic() {
    if (GameControls.isMuted() || !GameControls.channelEnabled('music') || document.hidden || !music.paused) return;
    music.play().catch(() => {
      // Browsers may defer playback until a tap or key press.
    });
  }

  function stopCue() {
    if (!activeEffect) return;
    activeEffect.pause();
    activeEffect.currentTime = 0;
    activeEffect = null;
  }

  function cue(name) {
    if (GameControls.isMuted() || document.hidden || !Object.hasOwn(cues, name)) return;
    stopCue();
    let effect = effects.get(name);
    if (!effect) {
      effect = new Audio(new URL(name + '.mp3', root).href);
      effect.volume = cues[name];
      effects.set(name, effect);
    }
    activeEffect = effect;
    effect.play().catch(() => {});
  }

  function updateSound() {
    if (GameControls.isMuted()) stopCue();
    if (GameControls.isMuted() || !GameControls.channelEnabled('music')) music.pause();
    else startMusic();
  }

  const positionKey = 'creation.music.position';
  music.addEventListener('loadedmetadata', () => {
    try {
      const position = Number(sessionStorage.getItem(positionKey));
      if (position > 0 && position < music.duration && music.currentTime < 1) music.currentTime = position;
    } catch { /* An unavailable session does not prevent playback. */ }
  }, { once: true });

  document.addEventListener('pointerdown', startMusic, { capture: true, passive: true });
  document.addEventListener('keydown', startMusic, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      music.pause();
      stopCue();
    } else startMusic();
  });
  window.addEventListener('pagehide', () => {
    try {
      if (music.currentTime > 0) sessionStorage.setItem(positionKey, String(music.currentTime));
    } catch { /* Playback can restart at the beginning on the next page. */ }
    music.pause();
    stopCue();
  });
  window.addEventListener('pageshow', startMusic);
  startMusic();

  return { cue, stopCue, setNarrating, updateSound };
})();
