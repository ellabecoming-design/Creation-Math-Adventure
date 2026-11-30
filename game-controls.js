const GameControls = (() => {
  const muteKey='creation.v2.muted';
  let cachedMute=false;

  function isMuted(){
    try { return localStorage.getItem(muteKey)==='true'; }
    catch { return cachedMute; }
  }

  function setMuted(value){
    cachedMute=value;
    try { localStorage.setItem(muteKey,String(value)); }
    catch { /* Keep the selected state for this page. */ }
    GameAudio.updateSound();
  }

  const audioChoices = [
    ['music','Background music'],
    ['voice','Narration and number voices']
  ];
  const localAudio = new Map();

  function channelEnabled(channel) {
    try {
      const stored = localStorage.getItem('creation.v2.audio.'+channel);
      if (stored !== null) return stored === 'true';
    } catch { /* Use the page-local value if storage is unavailable. */ }
    return localAudio.get(channel) ?? true;
  }

  function makeAudioOptions() {
    const box = document.createElement('fieldset');
    box.className = 'audio-settings';
    const legend = document.createElement('legend');
    legend.textContent = 'Sound settings';
    box.append(legend);
    for (const [channel,text] of audioChoices) {
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = channelEnabled(channel);
      checkbox.addEventListener('change', () => {
        localAudio.set(channel,checkbox.checked);
        try { localStorage.setItem('creation.v2.audio.'+channel,String(checkbox.checked)); }
        catch { /* Keep the preference for this page. */ }
        if (channel === 'voice' && !checkbox.checked) stopSpeech();
        GameAudio.updateSound();
      });
      label.append(checkbox,text);
      box.append(label);
    }
    return box;
  }

  function createButton(id,text){
    const button=document.createElement('button');
    button.type='button';
    button.id=id;
    button.textContent=text;
    return button;
  }

  function mount(){
    const originalHome=document.querySelector('#homeQuick, #home');
    const originalSound=document.getElementById('sound');
    const onTitle=document.getElementById('cover')!==null;
    const home=originalHome||createButton('home','⌂');
    const sound=originalSound||createButton('sound','🔊');

    function update(){
      const muted=isMuted();
      home.setAttribute('aria-label',L10.tr('Home'));
      sound.setAttribute('aria-label',L10.tr('Sound'));
      sound.setAttribute('aria-pressed',String(!muted));
      sound.title=L10.tr(muted?'Turn on sound':'Mute sound');
      const icon=muted?'🔇':'🔊';
      if(sound.textContent!==icon)sound.textContent=icon;
    }

    if(onTitle){
      home.onclick=()=>{
        stopSpeech();
        if(location.search)history.replaceState(null,'',location.pathname);
        homeScreen();
      };
      sound.onclick=()=>{
        const muted=!isMuted();
        setMuted(muted);
        if(muted)stopSpeech();
        update();
      };
    }else{
      sound.addEventListener('click',()=>{
        // The day handles narration and updates its own mute state first.
        setMuted(sound.textContent==='🔇');
        update();
      });
    }

    const group=document.createElement('div');
    group.className='game-controls';
    group.append(home,sound);
    if(onTitle) {
      document.getElementById('audioSettings').append(makeAudioOptions());
    } else {
      const gear=createButton('audioGear','⚙');
      gear.setAttribute('aria-label',L10.tr('Sound settings'));
      gear.setAttribute('aria-haspopup','dialog');
      const dialog=document.createElement('dialog');
      dialog.className='audio-dialog';
      const close=createButton('audioClose','Close settings');
      dialog.append(makeAudioOptions(),close);
      gear.onclick=()=>dialog.showModal();
      close.onclick=()=>dialog.close();
      document.body.append(dialog);
      group.append(gear);
    }
    document.body.append(group);
    update();
    let language=document.documentElement.lang;
    new MutationObserver(()=>{
      const current=document.documentElement.lang;
      if(language===current)return;
      language=current;
      update();
    }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }

  document.addEventListener('DOMContentLoaded',mount,{once:true});
  return {isMuted,channelEnabled};
})();
