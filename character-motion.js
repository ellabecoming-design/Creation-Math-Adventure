const CharacterMotion = (() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const active=new WeakMap();

  function stop(element){
    active.get(element)?.cancel();
  }

  function play(element,keyframes,options){
    if(reduced.matches||!element?.animate)return Promise.resolve();
    stop(element);
    const animation=element.animate(keyframes,options);
    active.set(element,animation);
    const finish=()=>{
      if(active.get(element)===animation)active.delete(element);
    };
    return animation.finished.then(finish,finish);
  }

  function hop(element,origin,delay=0,duration=490){
    stop(element);
    const target=element.getBoundingClientRect();
    const x=origin.x+origin.width/2-target.x-target.width/2;
    const y=origin.y+origin.height/2-target.y-target.height/2;
    return play(element,[
      {transform:`translate(${x}px,${y}px) scale(.92) rotate(-5deg)`},
      {transform:`translate(${x*.16}px,${y*.16-13}px) scale(1.04) rotate(4deg)`,offset:.72},
      {transform:'translateY(3px) scale(1.05,.95)',offset:.90},
      {transform:'none'}
    ],{duration,delay,fill:'backwards',easing:'cubic-bezier(.22,.64,.33,1)'});
  }

  function pop(element,delay=0){
    return play(element,[
      {transform:'translateY(8px) scale(.72) rotate(-9deg)',opacity:.4},
      {transform:'translateY(-12px) scale(1.08) rotate(6deg)',opacity:1,offset:.52},
      {transform:'translateY(3px) scale(1.04,.96) rotate(-3deg)',offset:.8},
      {transform:'none',opacity:1}
    ],{duration:520,delay,fill:'backwards',easing:'ease-out'});
  }

  return {play,hop,pop};
})();
