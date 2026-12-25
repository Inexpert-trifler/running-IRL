// An obsidian quadruped. The four feet use staggered contact and flight phases.
function makeBeast(T,scene) {
  const beast=new T.Group();
  scene.add(beast);
  const basalt=new T.MeshStandardMaterial({color:0x252031,roughness:.48});
  const slate=new T.MeshStandardMaterial({color:0x413647,roughness:.48});
  const horn=new T.MeshStandardMaterial({color:0x957660,roughness:.68});
  const coal=new T.MeshBasicMaterial({color:0xff4d09});
  const fire=new T.MeshBasicMaterial({color:0xffcc48});
  const ball=new T.SphereGeometry(1,14,10);
  const spike=new T.CylinderGeometry(.01,1,1,9);
  function part(parent,geo,material,x,y,z,w,h,d){
    const m=new T.Mesh(geo,material);
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    m.castShadow=true;
    parent.add(m);
    return m;
  }
  function joint(parent,x,y,z){
    const g=new T.Group();
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  }
  const spine=joint(beast,0,0,0);
  part(spine,ball,basalt,0,0,0,.355,.32,.71);
  part(spine,ball,slate,0,.07,-.31,.43,.39,.46);
  part(spine,ball,basalt,0,-.026,.43,.327,.296,.37);
  const head=joint(spine,0,.16,-.69);
  part(head,ball,basalt,0,0,0,.31,.297,.359);
  part(head,ball,slate,0,-.078,-.28,.224,.161,.256);
  for(const side of [-1,1]){
    part(head,ball,fire,side*.241,.035,-.18,.055,.043,.103);
    part(head,spike,horn,side*.155,-.218,-.37,.042,.166,.042).rotation.x=Math.PI;
    const crown=joint(head,side*.21,.136,.015);
    crown.rotation.set(.78,0,-side*.51);
    part(crown,spike,basalt,0,.201,0,.108,.53,.108);
    part(crown,spike,horn,0,.377,0,.057,.28,.057);
    for(let i=0;i<3;i++){
      const plate=joint(spine,side*.29,.26-i*.04,-.41+i*.225);
      plate.rotation.set(.83,0,-side*.82);
      part(plate,spike,basalt,0,.164,0,.135,.505,.142);
      part(plate,ball,coal,0,.057,0,.122,.027,.128);
    }
  }
  for(let i=0;i<8;i++){
    const h=.31-i*.032;
    const ridge=joint(spine,0,.411-.021*i,-.49+i*.153);
    ridge.rotation.x=.78;
    part(ridge,ball,coal,0,-.025,0,.081,.076,.129);
    part(ridge,spike,slate,0,h*.46,0,.076,h,.1);
  }
  const legs=[];
  for(const front of [true,false]) for(const side of [-1,1]){
    const hip=joint(beast,side*(front?.33:.26),0,front?-.39:.42);
    const knee=joint(hip,0,-.435,0);
    const foot=joint(knee,0,-.451,0);
    part(hip,ball,basalt,0,-.134,0,.148,.305,.187);
    part(knee,ball,slate,0,-.166,0,.089,.267,.102);
    part(knee,ball,coal,0,-.286,0,.089,.03,.097);
    part(foot,ball,basalt,0,0,-.059,.122,.094,.162);
    for(let j=-1;j<=1;j++) part(foot,spike,horn,j*.065,-.023,-.195,.026,.134,.026).rotation.x=-1.61;
    legs.push({hip,knee,foot,front,side});
  }
  const tail=[];
  let parent=joint(spine,0,.03,.68);
  for(let i=0;i<9;i++){
    const link=joint(parent,0,0,i?.122:0);
    const r=.078-i*.006;
    part(link,ball,i===8?coal:basalt,0,0,.062,r,r,.108);
    tail.push(link);
    parent=link;
  }
  return function chase(x,z,yaw,clock,active,leap,fall) {
    beast.position.set(x,leap,z);
    beast.rotation.y=yaw;
    const phase=clock*(active?12.8:2.3);
    const bounce=active?.084*Math.sin(phase):.018*Math.sin(phase);
    spine.position.y=.775+bounce;
    spine.rotation.set(active?.14*Math.cos(phase):0,.055*Math.sin(phase),.047*Math.cos(phase));
    spine.rotation.x-=.24*fall;
    head.rotation.set(-spine.rotation.x*.64,.14*Math.sin(phase*.43)-.19,0);
    head.rotation.x-=.68*fall;
    for(const {hip,knee,foot,side,front} of legs){
      const a=phase+side*.52+(front?0:Math.PI);
      const stride=active?.39*Math.sin(a):0;
      const lift=active?.25*Math.max(0,Math.cos(a))**2:0;
      hip.position.y=spine.position.y-hip.position.z*spine.rotation.x;
      const down=hip.position.y-.088-lift;
      const bend=Math.acos(Math.min(1,Math.hypot(stride,down)/.886))*(front?-1:1);
      hip.rotation.x=Math.atan2(stride,down)+bend;
      knee.rotation.x=-2*bend;
      foot.rotation.x=-hip.rotation.x-knee.rotation.x-.95*lift;
    }
    tail.forEach((joint,i)=>{
      joint.rotation.x=.1*Math.sin(phase-i*.4)-.035;
      joint.rotation.y=.19*Math.cos(phase*.45-i*.41);
    });
  };
}

function makeCoins(T,scene) {
  const gold=new T.MeshStandardMaterial({color:0xffb412,emissive:0xa64c06,metalness:.38,roughness:.28});
  const edge=new T.MeshBasicMaterial({color:0xffec75});
  const face=new T.CylinderGeometry(.213,.213,.062,28);
  face.rotateX(Math.PI/2);
  const rim=new T.TorusGeometry(.184,.017,6,24);
  const stamp=new T.BoxGeometry(.133,.133,.086);
  const pool=Array.from({length:17},()=>{
    const token=new T.Mesh(face,gold);
    const diamond=new T.Mesh(stamp,edge);
    diamond.rotation.z=Math.PI/4;
    token.add(diamond);
    for(const sign of [-1,1]){
      const ring=new T.Mesh(rim,edge);
      ring.position.z=sign*.031;
      token.add(ring);
    }
    scene.add(token);
    return token;
  });
  return function renderCoins(clock) {
    const seg=course[run.index];
    const trail=trails[run.index];
    pool.forEach((token,i)=>{
      const coin=trail[run.coinIndex+i];
      token.visible=!!coin && coin.at-run.at<32;
      if(!token.visible) return;
      const pull=run.powers.magnet>0?Math.max(0,1-(coin.at-run.at)/8)**2:0;
      const x=coin.lane*spacing*(1-pull)+run.offset*pull;
      token.position.set(-seg.z-seg.dz*coin.at+seg.dx*x,.83+.069*Math.sin(clock*4+coin.at)+pull*jumpHeight()+.42*Math.sin(pull*Math.PI),
        -seg.x-seg.dx*coin.at-seg.dz*x);
      token.rotation.y=heading(seg)+clock*3.3+coin.at*.23;
    });
  };
}
