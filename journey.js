const GameSettings={get(k,d){try{return sessionStorage.getItem('creationSetting.'+k)||d}catch{return d}}};try{let stamp=sessionStorage.getItem('creationReset');if(stamp&&localStorage.getItem('creationResetSeen')!==stamp){for(let i=1;i<=7;i++)localStorage.removeItem('creation.v2.day'+i+'Complete');localStorage.setItem('creationResetSeen',stamp)}}catch{}
function saveDay(d){try{let a=JSON.parse(sessionStorage.getItem('creationDays')||'[]');if(!a.includes(d))a.push(d);sessionStorage.setItem('creationDays',JSON.stringify(a));}catch{}}
const badgeSkills=[
  ['Counting one by one', 'You counted and stacked blocks one by one!'],
  ['Splitting and joining numbers', 'You split a number into two parts and joined them again!'],
  ['Comparing sizes', 'You put things in order from smallest to biggest and back!'],
  ['Spotting patterns', 'You found what repeats and filled in the gaps!'],
  ['Choosing and counting', 'You picked matching colors and counted how many you needed!'],
  ['Matching pairs', 'You matched one animal with another to make a pair!'],
  ['Making seven', 'You added two or three numbers to make seven in different ways!'],
];
const Journey={
  skills:badgeSkills,
  badge(day,earned,assetRoot,showDetail=true){
    const [name,description]=badgeSkills[day-1];
    const badge=document.createElement('span');
    badge.className='badgeInfo';
    const image=document.createElement('img');
    image.src=assetRoot+'badges/'+(earned?'day-'+day:'locked')+'.webp';
    image.alt=earned?'':'🔒';
    const label=document.createElement('strong');
    label.textContent=name;
    badge.append(image,label);
    if(showDetail&&earned){
      const detail=document.createElement('small');
      detail.textContent=description;
      badge.append(detail);
    }
    return badge;
  },
  get(k,d){try{return JSON.parse(localStorage.getItem("creation.v2."+k))??d}catch{return d}},set(k,v){try{localStorage.setItem("creation.v2."+k,JSON.stringify(v))}catch{}},progress(n,max){let el=document.getElementById('progress');el.replaceChildren(...Array.from({length:max},(_,i)=>{let e=document.createElement('i');if(i<n)e.className='done';return e}))},complete(day,again,next){
    this.set('day'+day+'Complete',true);
    saveDay(day);
    const panel=document.createElement('section');
    panel.className='journeyComplete';
    panel.dataset.day=day;
    panel.innerHTML=`<h1>DAY ${day} COMPLETE!</h1><img class="completionFriend" src="../characters/0${day}.png" alt="Number friend"><nav><button class="action-glimmer" aria-label="${L10.tr(next?'Next':'Journey map')}">➜</button></nav>`;
    panel.querySelector('nav').before(this.badge(day,true,'../'));
    document.body.append(panel);
    let advanced=false;
    const go=()=>{
      if(advanced||!panel.isConnected)return;
      advanced=true;
      panel.remove();
      if(next)next();
      else location.href='../index.html?map=1';
    };
    panel.querySelector('button').onclick=go;
    FX.good(panel.querySelector('img'),true,false);
    Promise.all([speak('Great job! Day '+day+' complete!'),new Promise(resolve=>setTimeout(resolve,3800))]).then(go);
  }
};

function randomNumbers(min,max,count){
  const numbers=Array.from({length:max-min+1},(_,i)=>min+i);
  for(let i=numbers.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [numbers[i],numbers[j]]=[numbers[j],numbers[i]];
  }
  return numbers.slice(0,count);
}

const spokenDigits=['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];
document.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target:null;
  if(!target||target.closest('[data-own-count]')||typeof speak!=='function')return;
  const explicit=target.closest('[data-read-number],.paint-ordinal,.light-total,.goal-total,.count-goal-number,.numFriend span,.choice b,.count-pattern b,.number-choices button,.count-choice,.split-label,.split-equation,.split-compare');
  const marker=explicit??(!target.children.length&&/^\d+$/.test(target.textContent.trim())?target:null);
  if(!marker)return;
  const text=marker.dataset.readNumber||marker.textContent.trim();
  const digits=text.match(/\b\d+\b/g);
  if(!digits)return;
  const phrase=text.includes('=')||text.includes('<')||text.includes('>')?
    text.replace(/\b\d+\b/g,digit=>spokenDigits[Number(digit)]??digit)
      .replaceAll('+',' plus ').replaceAll('=',' equals ').replaceAll('<',' is less than ').replaceAll('>',' is more than ').trim()
    :spokenDigits[Number(digits[0])]??digits[0];
  speak(phrase);
},true);
