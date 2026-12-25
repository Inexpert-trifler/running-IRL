const powers={
  magnet:{label:'Magnet',duration:8,color:'#ff72bf'},
  shield:{label:'Shield',duration:12,color:'#69e3ff'},
  boost:{label:'Boost',duration:4,color:'#a4ff68'}
};
const powerNames=Object.keys(powers);
const pickups=course.map((segment,i)=>{
  const items=[];
  for(let at=6;at<segment.length-8;at+=39){
    const type=powerNames[(i+items.length)%3];
    const lane=items.length?items.length%3-1:[0,-1,1][i%3];
    items.push({type,lane,at});
  }
  return items;
});
const meters=document.querySelector('#powers');
for(const [name,power] of Object.entries(powers)){
  const meter=document.createElement('span');
  meter.style.color=power.color;
  meter.hidden=true;
  meters.append(meter);
  power.meter=meter;
}
function updateMeters(){
  for(const [name,power] of Object.entries(powers)){
    const remaining=run.powers[name];
    power.meter.hidden=remaining<=0 || mode!=='playing';
    if(power.meter.hidden) continue;
    const text=power.label+' '+Math.ceil(remaining)+'s';
    if(power.meter.textContent!==text) power.meter.textContent=text;
    power.meter.style.setProperty('--left',remaining/durationFor(name));
  }
}
function tickPowers(dt) {
  for(const name of powerNames) run.powers[name]=Math.max(0,run.powers[name]-dt);
  run.shatter=Math.max(0,run.shatter-dt);
  const item=pickups[run.index][run.pickupIndex];
  if(!item || run.at<item.at) return;
  run.pickupIndex++;
  if(Math.abs(run.offset-item.lane*spacing)>.89 || jumpHeight()>1.16) return;
  run.pickups++;
  run.powers[item.type]=durationFor(item.type);
  sounds.play(item.type,.68);
}
function makePowerEffects(T,scene,softSpot) {
  const white=new T.MeshBasicMaterial({color:0xfff9e1});
  function add(parent,geometry,material,x=0,y=0,z=0){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  const ball=new T.SphereGeometry(1,24,16);
  const bar=new T.BoxGeometry(1,1,1);
  const icons={};
  for(const [name,power] of Object.entries(powers)){
    const g=new T.Group();
    icons[name]=g;
    scene.add(g);
    const tint=new T.MeshBasicMaterial({color:power.color});
    const glow=new T.Sprite(new T.SpriteMaterial({map:softSpot,color:power.color,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
    glow.scale.setScalar(2.3);
    g.add(glow);
    add(g,ball,new T.MeshStandardMaterial({color:0x102337,roughness:.26,metalness:.3})).scale.set(.46,.46,.16);
    add(g,new T.TorusGeometry(.465,.04,8,36),tint);
    add(g,new T.TorusGeometry(.531,.009,6,36),white);
    if(name==='magnet'){
      add(g,new T.TorusGeometry(.174,.067,10,24,Math.PI),tint,0,-.055,.19).rotation.z=Math.PI;
      for(const side of [-1,1]){
        add(g,bar,tint,side*.174,.034,.19).scale.set(.13,.19,.1);
        add(g,bar,white,side*.174,.19,.19).scale.set(.13,.11,.1);
      }
    }else if(name==='shield'){
      const outline=new T.BufferGeometry();
      outline.setAttribute('position',new T.Float32BufferAttribute([0,.31,0,-.26,.2,0,-.21,-.13,0,0,-.32,0,.21,-.13,0,.26,.2,0],3));
      outline.setIndex([0,1,2,0,2,3,0,3,4,0,4,5]);
      add(g,outline,tint,0,0,.19);
      add(g,bar,white,0,.025,.205).scale.set(.07,.34,.02);
      add(g,bar,white,0,.065,.205).scale.set(.26,.073,.02);
    }else{
      for(const y of [-.16,.065]) for(const side of [-1,1]){
        add(g,bar,tint,side*.104,y,.19).scale.set(.322,.107,.08);
        g.children.at(-1).rotation.z=-side*.76;
      }
    }
  }
  const aura=new T.Group();
  scene.add(aura);
  const shell=add(aura,ball,new T.MeshBasicMaterial({color:0x49daff,transparent:true,opacity:.14,depthWrite:false}));
  shell.scale.set(.79,1.18,.79);
  const hoop=new T.TorusGeometry(.8,.014,6,48);
  const cyan=new T.MeshBasicMaterial({color:0x7deaff,transparent:true,opacity:.8});
  for(const a of [-.8,.8]){
    const ring=add(aura,hoop,cyan);
    ring.scale.y=1.48;
    ring.rotation.y=a;
  }
  const sparks=new T.Group();
  scene.add(sparks);
  const lime=new T.MeshBasicMaterial({color:0xc0ff69,transparent:true,opacity:.77});
  const pink=new T.MeshBasicMaterial({color:0xff5dac,transparent:true,opacity:.85});
  const streaks=Array.from({length:22},()=>add(sparks,bar,lime));
  const pulses=[add(sparks,hoop,pink),add(sparks,hoop,pink)];
  return function render(clock,position,yaw) {
    const seg=course[run.index];
    const next=pickups[run.index][run.pickupIndex];
    for(const [name,icon] of Object.entries(icons)){
      icon.visible=next?.type===name && next.at-run.at<31;
      if(!icon.visible) continue;
      const x=next.lane*spacing;
      icon.position.set(-seg.z-seg.dz*next.at+seg.dx*x,1.07+.1*Math.sin(clock*4),-seg.x-seg.dx*next.at-seg.dz*x);
      icon.rotation.y=heading(seg)+.46*Math.sin(clock*3);
    }
    const active=mode==='playing'||mode==='paused';
    aura.visible=active && (run.powers.shield>0||run.shatter>0);
    aura.position.copy(position);
    aura.position.y+=.97;
    aura.rotation.y=clock*2;
    aura.scale.setScalar(run.shatter?2.4-4*run.shatter:1);
    shell.material.opacity=run.shatter?run.shatter:.12;
    cyan.opacity=run.shatter?run.shatter*2:.72;
    sparks.position.copy(position);
    sparks.rotation.y=yaw;
    sparks.visible=active;
    pulses.forEach((pulse,i)=>{
      pulse.visible=run.powers.magnet>0;
      const t=(clock*1.6+i*.5)%1;
      pulse.position.set(0,.93,-3*(1-t));
      pulse.scale.setScalar(1.46-t*1.18);
    });
    streaks.forEach((line,i)=>{
      line.visible=run.powers.boost>0;
      if(!line.visible) return;
      const t=(clock*2.7+i*.618)%1;
      line.position.set((i%2?1:-1)*(.44+.34*Math.sin(i*7)**2),.12+1.32*Math.sin(i*3.7)**2,t*2.7);
      line.scale.set(.017,.017,.18+.78*Math.sin(t*Math.PI));
    });
  };
}
