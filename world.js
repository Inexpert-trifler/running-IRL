function createWorld(T,canvas,context) {
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.09,93);
  scene.fog=new T.Fog(0xbcd4c0,14,55);
  scene.add(new T.HemisphereLight(0xfff5df,0xa1b3a4,1.8));
  const sun=new T.DirectionalLight(0xffe5af,2.28);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.2,far:56});
  sun.shadow.normalBias=.018;
  sun.shadow.bias=-.00022;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun,sun.target);
  const fill=new T.DirectionalLight(0xffe6c8,.78);
  scene.add(fill,fill.target);
  const spot=document.createElement('canvas');
  spot.width=spot.height=128;
  const brush=spot.getContext('2d');
  const wash=brush.createRadialGradient(64,64,0,64,64,64);
  wash.addColorStop(0,'rgba(255,255,255,1)');
  wash.addColorStop(.5,'rgba(255,255,255,.52)');
  wash.addColorStop(1,'rgba(255,255,255,0)');
  brush.fillStyle=wash;
  brush.fillRect(0,0,128,128);
  const softSpot=new T.CanvasTexture(spot);
  const contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:softSpot,color:0x120e08,transparent:true,depthWrite:false
  }));
  contact.rotation.x=-Math.PI/2;
  scene.add(contact);
  const runnerGroup=new T.Group();
  scene.add(runnerGroup);
  const pose=makeRunner(T,runnerGroup);
  const chase=makeBeast(T,scene);
  const renderCoins=makeCoins(T,scene);
  const renderPowers=makePowerEffects(T,scene,softSpot);
  const beastShadow=contact.clone();
  beastShadow.material=contact.material.clone();
  beastShadow.material.opacity=.85;
  beastShadow.scale.set(1.65,2.6,1);
  beastShadow.rotation.order='YXZ';
  scene.add(beastShadow);
  const texture=new T.TextureLoader().load(stoneImage);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const stone=new T.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.045,roughness:.94,vertexColors:true});
  const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const gilded=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.37});
  const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  let seed=71;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  // Bake each section into a few meshes, so leaves and carved stones share draw calls.
  let batches;
  function add(geometry,material,color,x,y,z,rx=0,ry=0,rz=0) {
    geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const g=geometry.index ? geometry.toNonIndexed():geometry;
    const c=new T.Color(color);
    const data=new Float32Array(g.attributes.position.count*3);
    for(let k=0;k<data.length;k+=3) data.set([c.r,c.g,c.b],k);
    g.setAttribute('color',new T.Float32BufferAttribute(data,3));
    if(material!==stone) g.deleteAttribute('uv');
    if(!batches.has(material)) batches.set(material,[]);
    batches.get(material).push(g);
  }
  function bake(fn) {
    batches=new Map();
    fn();
    const group=new T.Group();
    for(const [mat,list] of batches){
      const mesh=new T.Mesh(T.mergeGeometries(list),mat);
      mesh.castShadow=mat!==glow;
      mesh.receiveShadow=true;
      group.add(mesh);
    }
    batches=null;
    return group;
  }
  function block(x,y,z,w,h,d,color,mat=stone,turn=0,tilt=0) {
    const geo=new T.BoxGeometry(w,h,d);
    if(mat===stone) {
      const uv=geo.attributes.uv;
      const u0=random()*.6, v0=random()*.5;
      for(let j=0;j<uv.count;j++){
        const side=Math.floor(j/4);
        uv.setXY(j,u0+uv.getX(j)*(side<2?d:w)/4.6,v0+uv.getY(j)*(side===2||side===3?d:h)/4.6);
      }
    }
    add(geo,mat,color,x,y,z,0,turn,tilt);
  }
  function rod(x,y,z,r,h,color,mat=solid,rot=0) {
    add(new T.CylinderGeometry(r,r*1.05,h,12),mat,color,x,y,z,0,0,rot);
  }
  const greens=[0x275720,0x4e851a,0x75a32e,0x386f31,0x174e23,0x8da629];
  function plant(x,y,z,size,count=13) {
    for(let i=0;i<count;i++){
      const angle=random()*6.28, length=(.43+random()*.77)*size;
      const spread=.19+random()*.83, arch=1.48-spread;
      const vertices=[], indices=[];
      for(let j=0;j<=6;j++) {
        const t=j/6, width=.092*Math.sin(t*Math.PI)**.78;
        const h=(arch*t-.75*t*t)*length;
        for(let k=-1;k<=1;k++) vertices.push(k*width*length,h-Math.abs(k)*width*.38,spread*t*length);
        if(j) {
          for(let k=0;k<2;k++){
            const a=(j-1)*3+k;
            indices.push(a,a+3,a+1,a+1,a+3,a+4);
          }
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      add(geo,solid,greens[i%greens.length],x,y,z,0,angle);
    }
  }
  function vine(x,y,z,length) {
    const points=[];
    for(let n=0;n<8;n++) {
      const a=x+.07*Math.sin(n*1.3), b=y-n*length/7;
      points.push(new T.Vector3(a,b,z));
      add(new T.SphereGeometry(.105,6,4).scale(.64,1.36,.24),solid,greens[n%6],a+(n%2?.07:-.07),b,z+.024,0,0,n%2?.8:-.8);
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points),14,.016,4,false),solid,0x476027,0,0,0);
  }
  function medallion(x,y,z,radius) {
    for(const [scale,color,depth] of [[1,0x432f22,0],[.83,0xde9737,.025],[.66,0x144a46,.05]]){
      block(x,y,z+depth,radius*scale,radius*scale,.09,color,gilded,0,Math.PI/4);
    }
    add(new T.TorusGeometry(radius*.29,radius*.052,6,20),gilded,0xffbd4e,x,y,z+.115);
    block(x,y,z+.12,radius*.21,radius*.21,.07,0xffc252,glow,0,Math.PI/4);
  }
  function pillar(x,z,h) {
    block(x,-2.2,z,1.4,4.4,1.47,0x898578);
    for(const [y,w,t] of [[.12,1.45,.26],[.36,1.28,.21],[.51,1.09,.1],[h-.29,1.08,.2],[h-.12,1.31,.14],[h+.06,1.49,.2]]) {
      block(x,y,z,w,t,w,0xb7ad94);
    }
    block(x,h*.5+.18,z,.94,h-.72,.94,0xa59d89);
    if(h>2) {
      for(const side of [-1,1]){
        block(x+side*.38,h*.5+.11,z+.48,.095,h-.97,.11,0xd1bd98);
        block(x+side*.47,h*.5+.11,z,.08,h-.96,.52,0x777865);
      }
      block(x,h*.5+.12,z+.479,.54,h-1.14,.05,0x6a685b);
      medallion(x,h*.57,z+.545,.58);
      for(const y of [.62,h-.4]) block(x,y,z,1.05,.073,1.05,0xc68938,gilded);
      vine(x-.42,h+.21,z+.77,h*.51);
      vine(x+.15,h+.21,z+.77,h*.26);
    }
    plant(x,h+.17,z,1.3);
    plant(x-Math.sign(x)*.55,.17,z+.65,1.28);
  }
  const gate=bake(()=>{
    for(const side of [-1,1]){
      pillar(side*3.43,0,4.82);
      block(side*2.81,4.65,0,1.6,.48,1.05,0xafa58a,stone,0,side*-.7);
      block(side*2.91,4.9,0,1.72,.44,1.16,0xc4b79a);
      for(let j=0;j<5;j++) vine(side*(1.8+.24*j),5.84,.74,.6+random()*1.85);
    }
    block(0,5.39,0,8.39,.73,1.32,0xb7ad9c);
    block(0,5.81,0,8.83,.19,1.58,0xe1d1ac);
    block(0,5.09,0,7.37,.1,1.45,0xbf8536,gilded);
    for(let i=-8;i<=8;i++){
      if(i) block(i*.45,5.38,.675,.24,.24,.06,0x544631,solid,0,.785);
      if(i%2===0) plant(i*.49,5.89,0,1.2);
    }
    medallion(0,5.42,.81,1.18);
  });
  const post=bake(()=>{for(const side of [-1,1])pillar(side*3.48,0,side<0?2.44:1.32);});
  const verge=bake(()=>{
    for(const side of [-1,1]) {
      for(let i=0;i<6;i++) {
        const x=side*(3.52+random());
        add(new T.IcosahedronGeometry(.96,0).scale(1,2.4,1.27),stone,0x91937d,x,-2.14,-i,0,random());
        plant(x,-.1,-i,1+random()*1.45,10);
      }
      for(let i=0;i<3;i++) plant(side*3.06,.045,-2*i,1.09,8);
    }
  });
  const hazards={};
  for(const kind of ['block','bar','beam']){
    hazards[kind]=bake(()=>{
      if(kind==='block'){
        for(let n=0;n<3;n++){
          block(0,.19+n*.38,0,1.42-.1*n,.369,1.07-.08*n,0x9a7866,stone,n*.035);
        }
        block(0,1.18,0,1.41,.16,1.11,0xbf9263);
        for(const side of [-1,1]) block(side*.52,.63,.51,.09,1.17,.08,0xbd642e,gilded);
        medallion(0,.66,.6,.76);
        plant(.36,1.25,-.18,.58,8);
      } else {
        const high=kind==='bar', y=high?1.37:.334;
        for(const side of [-1,1]){
          rod(side*.663,(y+.22)/2,0,.078,y+.22,0x532e19);
          rod(side*.663,.125,0,.13,.25,0xa7672f,gilded);
          rod(side*.663,y+.21,0,.11,.08,0xec9a39,gilded);
        }
        rod(0,y,0,.201,1.58,0x84391a,solid,Math.PI/2);
        for(const x of [-.57,.57]){
          for(let j=-2;j<=2;j++) rod(x+j*.032,y,0,.218,.026,0xd3a15e,solid,Math.PI/2);
        }
        for(const x of [-.31,0,.31]){
          for(const sign of [-1,1]) block(x+sign*.055,y,.207,.169,.055,.026,0xffda68,glow,0,sign*(high?.75:-.75));
        }
      }
    });
  }
  const props=course.map(()=>[]);
  const sections=course.map((s,i)=>{
    const half=roadWidth, start=half, end=s.length+half;
    const section=bake(()=>{
      const floor=new T.PlaneGeometry(2*half,s.length);
      const uv=floor.attributes.uv;
      for(let j=0;j<4;j++) uv.setY(j,uv.getY(j)*s.length/6.3);
      add(floor,stone,0xddd5c0,0,0,-(start+end)/2,-Math.PI/2);
      block(0,-.52,-(start+end)/2,6.28,1.024,s.length,0x968972);
      const count=Math.ceil((s.length-2*half)/1.55);
      const spacing=(s.length-2*half)/count;
      for(let j=0;j<count;j++) {
        const z=-(start+(j+.5)*spacing);
        for(const side of [-1,1]){
          block(side*3.01,.057,z,.34,.15,spacing-.032,0xd1c1a0);
          block(side*2.809,.009,z,.045,.018,spacing-.015,0xc38a3e,gilded);
        }
      }
      for(let j=0;j<7;j++){
        const dir=nextSign(i);
        for(const side of [-1,1])block(dir*(j*.59-1.65),.012,-s.length+side*.16,.47,.018,.083,0xffce59,gilded,side*dir*.69);
      }
    });
    for(let at=6;at<s.length-5;at+=11.5){
      const monument=((at===6 && i%3!==1)||at%23===6)?gate:post;
      const copy=monument.clone();
      copy.position.z=-at;
      section.add(copy);
    }
    for(let at=3.45;at<s.length-4;at+=6){
      const plants=verge.clone();
      plants.position.z=-at;
      plants.scale.z=Math.min(1,(s.length-3-at)/5.7);
      section.add(plants);
    }
    for(const item of obstacles[i]){
      const obstacle=hazards[item.kind].clone();
      obstacle.position.set(item.lane*spacing,0,-item.at);
      props[i].push(obstacle);
      section.add(obstacle);
    }
    section.rotation.y=heading(s);
    section.position.set(-s.z,0,-s.x);
    scene.add(section);
    return section;
  });
  function nextSign(index) {
    const a=course[index], b=course[(index+1)%course.length];
    return Math.sign(a.dz*b.dx-a.dx*b.dz);
  }
  const specks=[];
  for(let i=0;i<280;i++) specks.push(random()*23-11.5,random()*8,random()*23-11.5);
  const dustGeo=new T.BufferGeometry();
  dustGeo.setAttribute('position',new T.Float32BufferAttribute(specks,3));
  const dust=new T.Points(dustGeo,new T.PointsMaterial({size:.055,map:softSpot,color:0xffe5a3,transparent:true,opacity:.76,depthWrite:false}));
  scene.add(dust);
  const target=new T.Vector3(), position=new T.Vector3();
  const forward=new T.Vector3(), right=new T.Vector3();

  function resize(width,height,ratio) {
    renderer.setPixelRatio(Math.min(ratio,1.6));
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.fov=width<height?69:57;
    camera.updateProjectionMatrix();
  }
  function render(time) {
    const seg=course[run.index], yaw=run.cameraHeading;
    const idle=mode==='ready';
    const phase=run.phase;
    const t=run.caught;
    function ease(start,duration){
      const x=Math.max(0,Math.min(1,(t-start)/duration));
      return x*x*(3-2*x);
    }
    const lunge=ease(.04,.52);
    const fall=ease(.44,.49);
    const orbit=ease(.05,1.43);
    const shock=Math.sin(57*t)*Math.exp(-8*Math.abs(t-.56));
    const phaseNow=idle?time*.0018:phase;
    const jump=jumpHeight();
    const slide=run.action==='slide'?Math.min(1,run.actionTime*11,(.65-run.actionTime)*11):0;
    const lean=Math.max(-.29,Math.min(.29,run.lean));
    position.set(-seg.z-seg.dz*run.at+seg.dx*run.offset,jump,-seg.x-seg.dx*run.at-seg.dz*run.offset);
    // Ease back into the centre of a committed corner after the last hazard.
    const remaining=seg.length-run.at;
    if(run.turn && remaining<3) {
      const t=Math.max(0,remaining/3);
      const correction=run.offset*(1-t*t*(3-2*t));
      position.x-=seg.dx*correction;
      position.z+=seg.dz*correction;
    }
    // Round each right-angle joint with a quadratic arc across the corner tile.
    const entering=remaining<2.6 && run.turn;
    if(entering || (run.corners>0 && run.at<2.6)){
      const before=entering?seg:course[(run.index+course.length-1)%course.length];
      const after=entering?course[(run.index+1)%course.length]:seg;
      const rounding=(2.6-(entering?remaining:run.at))**2/10.4;
      position.x+=(before.dz-after.dz)*rounding;
      position.z+=(before.dx-after.dx)*rounding;
    }
    const turn=heading(seg)-yaw;
    const bank=Math.sin(turn)*.18;
    pose(position,yaw+.35*Math.sin(turn)-lean*.55,phaseNow,lean-bank,Math.min(1,jump*1.6),slide,idle,fall);
    forward.set(-Math.sin(yaw),0,-Math.cos(yaw));
    right.set(Math.cos(yaw),0,-Math.sin(yaw));
    const tracking=run.turn?Math.min(1,remaining/3):1;
    target.copy(position).addScaledVector(right,-run.offset*.42*tracking);
    const clock=idle?time*.001:run.elapsed+Math.min(t,.61);
    const gap=(2.22+.17*Math.sin(clock*2.65))*(1-lunge)+.85*lunge;
    const lateral=(run.beastLane-run.offset*tracking)*(1-lunge)-.19*lunge;
    const bx=position.x-forward.x*gap+right.x*lateral;
    const bz=position.z-forward.z*gap+right.z*lateral;
    let leap=0;
    for(const hazard of obstacles[run.index]){
      if(hazard.threshold>run.entryDistance) continue;
      const separation=Math.abs(run.at-gap-hazard.at);
      const laneDistance=Math.abs(hazard.lane*spacing-run.beastLane);
      if(separation<2.7 && laneDistance<1.5){
        const arc=Math.cos(separation*Math.PI/5.4)**2;
        leap=arc*Math.min(1,(1.5-laneDistance)*2)*(hazard.kind==='beam'?.68:1.68);
      }
    }
    leap=leap*(1-lunge)+.65*Math.sin(lunge*Math.PI);
    chase(bx,bz,yaw+Math.atan2(lateral,gap)*.65,clock,mode!=='ready' && t<.6,leap,fall);
    beastShadow.material.opacity=.85-leap*.29;
    beastShadow.position.set(bx,.03,bz);
    beastShadow.rotation.y=yaw;
    renderCoins(clock);
    renderPowers(clock,position,yaw);
    contact.position.copy(position);
    contact.position.y=.027;
    contact.scale.set(1.03+jump*.16,1.2+slide*.68,1);
    contact.rotation.order='YXZ';
    contact.rotation.y=yaw;
    contact.material.opacity=.72-jump*.27;
    target.y=0;
    const portrait=camera.aspect<1;
    const setback=portrait?6.75:6.35;
    camera.position.copy(target).addScaledVector(forward,-setback-(idle?.38:0));
    camera.position.y=3.32+jump*.31+(idle?0:.012*Math.cos(phase*2))-.22*slide;
    const side=run.offset>0?-1:1;
    camera.position.addScaledVector(right,side*orbit*2.76+shock*.09);
    camera.position.addScaledVector(forward,orbit*3.38);
    camera.position.y-=orbit*1.64;
    const lookAhead=3.1-3.42*orbit;
    camera.lookAt(target.x+forward.x*lookAhead,.41+jump*.24+fall*.22,target.z+forward.z*lookAhead);
    camera.rotateZ(-bank*.28-lean*.032+shock*.053);
    sun.target.position.copy(target).addScaledVector(forward,5);
    sun.position.copy(sun.target.position).addScaledVector(right,-12).addScaledVector(forward,6);
    sun.position.y=17;
    fill.target.position.copy(target);
    fill.position.copy(camera.position).addScaledVector(right,2.7);
    fill.position.y=4.3;
    dust.position.copy(target).addScaledVector(forward,5);
    dust.position.y=.35*Math.sin(phaseNow*.2);
    dust.rotation.y=phaseNow*.0015;
    sections.forEach((section,i)=>{
      const nth=(i-run.index+course.length)%course.length;
      if(nth<=1) props[i].forEach((mesh,j)=>{
        const hazard=obstacles[i][j];
        const distance=run.entryDistance+(nth===1?seg.length:0);
        mesh.visible=!(hazard.threshold>distance) && (nth===1 || run.at-hazard.at<4);
      });
      section.visible=nth===0 || nth===1 || nth===course.length-1;
    });
    canvas.style.backgroundPosition=(50+Math.sin(yaw)*22)+'% '+(50-jump*3)+'%';
    renderer.render(scene,camera);
  }
  // Reuse the live rig to render shop portraits once, without a second WebGL context.
  function portraits(){
    const images={};
    const preview=new T.PerspectiveCamera(30,1,.05,5);
    preview.position.set(.76,1.76,1.8);
    preview.lookAt(0,1.53,0);
    const visible=scene.children.filter(child=>child.visible && !child.isLight);
    const hidden=visible.filter(child=>child!==runnerGroup);
    const origin=new T.Vector3();
    try{
      for(const object of hidden) object.visible=false;
      renderer.setSize(224,224,false);
      for(const id of Object.keys(runners)){
        pose(origin,0,0,0,0,0,true,0,id);
        renderer.render(scene,preview);
        images[id]=canvas.toDataURL();
      }
    }finally{
      for(const object of hidden) object.visible=true;
      resize(width,height,devicePixelRatio || 1);
      render(performance.now());
    }
    return images;
  }
  return {resize,render,portraits};
}
