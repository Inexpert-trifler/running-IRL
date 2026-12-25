// Render short mono effects once and vary playback speed on each stride.
function buildEffects(ctx) {
  const rate=ctx.sampleRate;
  const tau=2*Math.PI;
  function clip(duration,level,write) {
    const buffer=ctx.createBuffer(1,Math.ceil(duration*rate),rate);
    const data=buffer.getChannelData(0);
    let peak=.001;
    for(let i=0;i<data.length;i++){
      const t=i/rate;
      const fade=Math.min(1,t*1000,(duration-t)*80);
      data[i]=write(t)*fade;
      peak=Math.max(peak,Math.abs(data[i]));
    }
    for(let i=0;i<data.length;i++) data[i]*=level/peak;
    return buffer;
  }
  // Difference of two low-pass filters gives a band of surface noise.
  function noise(low,high) {
    const a=1-Math.exp(-tau*low/rate), b=1-Math.exp(-tau*high/rate);
    let slow=0,fast=0;
    return ()=>{
      const white=Math.random()*2-1;
      slow+=a*(white-slow);
      fast+=b*(white-fast);
      return fast-slow;
    };
  }
  const grit=noise(950,7200), leather=noise(130,950), air=noise(220,3300);
  function impact(t) {
    if(t<0 || t>.29) return 0;
    const heel=Math.sin(tau*(75*t+.82*(1-Math.exp(-65*t))));
    const sole=leather()*Math.exp(-27*t);
    const scrape=grit()*Math.exp(-((t-.061)**2)/.0008);
    return heel*.43*Math.exp(-30*t)+sole*2+grit()*.8*Math.exp(-115*t)+scrape*.16;
  }
  const step=clip(.31,.83,t=>impact(t)+.32*impact(t-.035));
  const jump=clip(.62,.8,t=>{
    const rush=Math.sin(Math.PI*t/.62)**2;
    return impact(t)*.47+air()*rush*.57+leather()*rush*.65+grit()*Math.exp(-12*t)*.3;
  });
  const metal=[[1360,.43,11],[2556,.27,9],[3710,.17,17],[5903,.11,23]];
  const coin=clip(.52,.66,t=>{
    let sound=grit()*Math.exp(-135*t);
    for(const [hz,gain,decay] of metal) {
      sound+=gain*Math.sin(tau*hz*t)*Math.exp(-decay*t);
      if(t>.042) sound+=gain*.63*Math.sin(tau*hz*1.33*(t-.042))*Math.exp(-decay*(t-.042));
    }
    return sound;
  });
  function growl(duration,attack) {
    const throat=noise(45,260), rasp=noise(320,1800);
    let phase=0;
    return clip(duration,.94,t=>{
      const breath=.5+.5*Math.sin(tau*t*.75);
      const intensity=attack?Math.min(1,8*t)*Math.exp(-1.9*Math.max(0,t-.57)):.18+.53*breath**2;
      const pitch=attack?58+55*Math.sin(Math.min(1,t/.88)*Math.PI):47+15*breath;
      phase+=tau*(pitch+4*Math.sin(48*t)+throat()*125)/rate;
      const vocal=Math.tanh(2*Math.sin(phase)+Math.sin(phase*2)+.75*Math.sin(phase*4));
      const roar=(vocal*.24+throat()*3.4+rasp()*(.46+.36*Math.sin(phase)))*intensity;
      if(attack) return roar+1.55*impact(t-.52)+.72*impact(t-.63);
      const stride=t%.5;
      return roar+.73*impact(stride)+.48*impact(stride-.19);
    });
  }
  const magnet=clip(.81,.72,t=>{
    const sweep=260*t+550*t*t;
    return Math.sin(tau*sweep+1.8*Math.sin(tau*22*t))*Math.sin(Math.PI*t/.81)**2;
  });
  const shield=clip(.95,.8,t=>{
    const ring=Math.sin(tau*510*t)+.52*Math.sin(tau*1026*t)+.36*Math.sin(tau*1487*t);
    return ring*Math.exp(-4*t)+air()*Math.exp(-8*t);
  });
  const boost=clip(1.16,.88,t=>{
    const wind=air()+.6*leather()+.17*Math.sin(tau*(80*t+145*t*t));
    return wind*Math.sin(Math.PI*(t/1.16)**.48)**2;
  });
  const shatter=clip(.49,.81,t=>impact(t)+grit()*Math.exp(-8*t)*(1+Math.sin(123*t)));
  return {magnet,shield,boost,shatter,step,jump,coin,chase:growl(4,false),catch:growl(1.78,true)};
}

function gameAudio() {
  let context,output,samples,loop;
  const active=new Set();
  function play(name,volume=1,rate=1,repeat=false) {
    if(!samples || context.state!=='running') return;
    const sound=context.createBufferSource();
    const gain=context.createGain();
    gain.gain.value=volume;
    sound.buffer=samples[name];
    sound.playbackRate.value=rate;
    sound.loop=repeat;
    sound.connect(gain).connect(output);
    active.add(sound);
    sound.onended=()=>{active.delete(sound);gain.disconnect();};
    sound.start();
    return sound;
  }
  function stop() {
    for(const source of active) source.stop();
    active.clear();
    loop=null;
  }
  async function start() {
    if(!window.AudioContext) return;
    if(!context){
      context=new AudioContext();
      output=context.createDynamicsCompressor();
      output.connect(context.destination);
      samples=buildEffects(context);
    }
    await context.resume();
    if(mode==='playing' && !loop) loop=play('chase',.41,1,true);
  }
  return {start,play,stop};
}
