// Coordinates are in metres. The model faces local -Z, with Y up.
function makeRunner(T, world) {
  const materials = new Map();
  function cloth(color, shine = 0) {
    const key = color + '/' + shine;
    if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({
      color, roughness: .86 - shine * .5, metalness: shine * .55, side: T.DoubleSide
    }));
    return materials.get(key);
  }
  const skin = cloth(0xb86439), shirt = cloth(0x087679), seam = cloth(0x064444);
  const sand = cloth(0xe6c491), trousers = cloth(0x584337), leather = cloth(0x45241b,.28);
  const hide = cloth(0x8e4822,.2), trim = cloth(0xb36b38), gold = cloth(0xffc665,.75);
  const hair = cloth(0x241613), boot = cloth(0x291e1b), scarf = cloth(0xe03917);
  const sole = cloth(0x151717), glove = cloth(0x352625);
  function group(parent,x=0,y=0,z=0) {
    const g = new T.Group();
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  }
  function mesh(parent,geo,mat,x,y,z) {
    const m = new T.Mesh(geo,mat);
    m.position.set(x,y,z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const sphere = new T.SphereGeometry(1,16,12);
  function oval(parent,mat,x,y,z,w,h,d) {
    const m = mesh(parent,sphere,mat,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function pad(parent,mat,x,y,z,w,h,d,r=.01) {
    return mesh(parent,new T.RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z);
  }
  // Elliptical cross-sections form tapered muscles, seams and garment folds.
  function profile(parent,mat,rows) {
    const vertices=[], indices=[];
    const sections=18;
    rows.forEach(([y,rx,rz,cz=0],i)=>{
      for(let j=0;j<sections;j++){
        const a=j*2*Math.PI/sections;
        vertices.push(rx*Math.cos(a),y,cz+rz*Math.sin(a));
        if(i){
          const k=i*sections+j, next=i*sections+(j+1)%sections;
          indices.push(k-sections,next-sections,k,k,next-sections,next);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return mesh(parent,geo,mat,0,0,0);
  }
  const root=group(world), pelvis=group(root), chest=group(pelvis,0,.07);
  oval(pelvis,trousers,0,.01,.01,.181,.137,.139);
  profile(chest,shirt,[[.52,.07,.073],[.48,.196,.115],[.438,.231,.136],[.36,.213,.142],
    [.24,.179,.126],[.161,.155,.106],[.128,.163,.118],[.111,.154,.11],[.036,.17,.12],[.005,.15,.105]]);
  profile(chest,leather,[[.058,.172,.124],[.002,.174,.122]]);
  const head=group(chest,0,.55,-.015);
  oval(head,skin,0,.067,-.012,.112,.15,.119);
  oval(head,skin,0,-.04,0,.069,.093,.07);
  oval(head,hair,0,.122,.009,.126,.13,.133);
  for(let j=0;j<10;j++){
    const a=j*.6283;
    oval(head,hair,.085*Math.cos(a),.103+.02*Math.cos(3*a),.023+.081*Math.sin(a),.045,.076,.05);
  }
  const knot=group(head,0,.177,.115);
  oval(knot,hair,0,.025,.03,.078,.078,.073);
  oval(knot,hair,0,0,.067,.054,.043,.03);
  profile(chest,scarf,[[.548,.098,.091],[.52,.123,.11],[.493,.134,.119],[.475,.119,.111]]);
  oval(chest,scarf,-.069,.495,.109,.054,.041,.052);
  const tails=[];
  for(let side=0;side<2;side++){
    let parent=group(chest,-.068,.49,.13);
    const chain=[];
    for(let i=0;i<(side?4:6);i++){
      const link=group(parent,0,0,i?.076:0);
      pad(link,scarf,0,0,.039,(side?.045:.068)*(1-i*.075),.013,.089,.005);
      chain.push(link);
      parent=link;
    }
    tails.push(chain);
  }
  // Strapped field pack with metal clasp, bedroll and stitched flap.
  for(const side of [-1,1]){
    pad(chest,leather,side*.127,.287,.104,.044,.405,.043).rotation.z=-side*.15;
    pad(chest,trim,side*.127,.29,.127,.028,.373,.008).rotation.z=-side*.15;
    pad(chest,gold,side*.147,.399,.133,.047,.034,.01);
    pad(chest,hide,side*.178,.025,.008,.084,.102,.12,.022);
    pad(chest,gold,side*.185,.028,.072,.022,.02,.008);
    oval(head,skin,side*.106,.069,-.009,.024,.039,.02);
  }
  pad(chest,leather,0,.254,.162,.283,.328,.145,.045);
  pad(chest,hide,0,.245,.19,.257,.289,.129,.035);
  pad(chest,trim,0,.318,.244,.26,.113,.046,.022);
  pad(chest,leather,0,.271,.265,.044,.097,.015);
  pad(chest,gold,0,.267,.277,.052,.046,.011);
  pad(chest,leather,0,.267,.284,.029,.021,.004);
  pad(chest,hide,0,.165,.25,.194,.082,.047,.02);
  const roll=mesh(chest,new T.CylinderGeometry(.047,.047,.323,18),sand,0,.407,.193);
  roll.rotation.z=Math.PI/2;
  for(const side of [-1,1]){
    mesh(chest,new T.CylinderGeometry(.05,.05,.028,18),leather,side*.098,.407,.193).rotation.z=Math.PI/2;
  }
  const limbs=[];
  for(const side of [-1,1]){
    const thigh=group(pelvis,side*.095,0,0);
    const shin=group(thigh,0,-.441);
    const ankle=group(shin,0,-.42);
    profile(thigh,trousers,[[.063,.067,.079],[0,.096,.112],[-.13,.093,.114],[-.29,.077,.09],
      [-.352,.066,.08],[-.376,.074,.084],[-.399,.065,.073],[-.44,.062,.07]]);
    pad(thigh,leather,side*.083,-.197,0,.039,.13,.123);
    pad(thigh,trim,side*.087,-.15,0,.044,.035,.125);
    oval(shin,trousers,0,0,0,.068,.074,.075);
    profile(shin,trousers,[[0,.062,.069],[-.06,.079,.086,.014],[-.175,.066,.067,.022],[-.27,.051,.056]]);
    profile(shin,leather,[[-.15,.077,.079,.02],[-.189,.075,.081,.021],[-.28,.061,.066,.016],[-.395,.055,.061],[-.444,.065,.068]]);
    profile(shin,trim,[[-.163,.079,.082,.02],[-.19,.077,.084,.021]]);
    profile(shin,hide,[[-.335,.065,.07,.01],[-.362,.064,.07,.01]]);
    pad(ankle,leather,0,-.022,-.056,.143,.148,.276,.064);
    pad(ankle,boot,0,-.045,-.144,.146,.096,.133,.036);
    pad(ankle,sole,0,-.092,-.059,.15,.043,.3,.018);
    for(let i=0;i<5;i++) pad(ankle,boot,0,-.116,.061-.055*i,.127,.011,.025);
    const arm=group(chest,side*.208,.407);
    const elbow=group(arm,0,-.312);
    const hand=group(elbow,0,-.266);
    oval(arm,shirt,0,-.025,0,.087,.092,.097);
    profile(arm,shirt,[[0,.082,.091],[-.08,.078,.083],[-.151,.073,.08],[-.17,.077,.081]]);
    profile(arm,seam,[[-.15,.08,.085],[-.18,.077,.081]]);
    profile(arm,sand,[[-.176,.078,.082],[-.192,.078,.081]]);
    profile(arm,skin,[[-.182,.07,.075],[-.233,.064,.071],[-.312,.049,.051]]);
    oval(elbow,skin,0,0,0,.052,.057,.054);
    profile(elbow,skin,[[0,.05,.051],[-.064,.061,.066],[-.12,.055,.055],[-.256,.037,.038]]);
    profile(elbow,leather,[[-.159,.054,.055],[-.239,.046,.047]]);
    profile(elbow,trim,[[-.173,.055,.056],[-.19,.053,.054]]);
    oval(hand,glove,0,-.026,0,.045,.067,.057);
    for(let j=0;j<4;j++) oval(hand,skin,-side*.009,-.069,-.037+j*.023,.032,.032,.014);
    oval(hand,skin,-side*.033,-.021,-.039,.019,.042,.023);
    limbs.push({side,thigh,shin,ankle,arm,elbow,hand});
  }
  const hat=group(head,0,.19,0);
  oval(hat,hide,0,0,0,.235,.026,.23);
  mesh(hat,new T.CylinderGeometry(.113,.142,.114,24),trim,0,.055,0);
  mesh(hat,new T.CylinderGeometry(.139,.145,.033,24),scarf,0,.028,0);
  pad(hat,gold,0,.026,.143,.054,.034,.008);
  const hood=group(head,0,.09,.02);
  oval(hood,shirt,0,0,.021,.155,.187,.166);
  oval(hood,seam,0,-.108,.03,.168,.082,.161);
  const braid=group(hood,0,-.04,.177);
  for(let i=0;i<6;i++){
    const r=.043-i*.003;
    oval(braid,i===5?gold:hair,.012*(i%2),-i*.044,i*.016,r,.041,r);
  }
  let lastId;
  return function pose(position,heading,phase,lean,air,slide,idle,fall,id=progress.selected) {
    if(lastId!==id){
      const style=runners[id];
      shirt.color.set(style.shirt);
      hair.color.set(style.hair);
      skin.color.set(style.skin);
      trousers.color.set(style.pants);
      scarf.color.set(style.scarf);
      seam.color.copy(shirt.color).multiplyScalar(.42);
      knot.visible=id==='mara';
      hat.visible=id==='orion';
      hood.visible=id==='lyra';
      lastId=id;
    }
    braid.rotation.z=.35*Math.sin(phase);
    braid.rotation.x=-.25-.14*Math.cos(phase*2);
    root.position.copy(position);
    root.rotation.y=heading;
    const swing=Math.sin(phase), stride=idle?0:1-slide;
    const gait=stride*(1-air);
    const bounce=.036*Math.cos(phase*2)*gait;
    pelvis.position.set(.028*swing*gait, .974+bounce-.74*slide+(idle?.002:0),0);
    pelvis.rotation.y=.135*swing*gait;
    chest.rotation.set(-.19+.048*Math.sin(phase*2)*gait+1.12*slide,-.34*swing*gait,-lean-.036*swing*gait);
    head.rotation.set(.165-.62*slide,.14*swing*gait,.024*swing*gait);
    knot.rotation.x=.21*Math.sin(phase*2);
    for(const {side,thigh,shin,ankle,arm,elbow,hand} of limbs) {
      const angle=phase+(side<0?Math.PI:0);
      const reach=Math.sin(angle), pull=Math.cos(angle);
      const lift=Math.max(0,pull)**1.6;
      thigh.rotation.x=(.29+.79*reach)*gait+air*(side>0?1.38:.18)+slide*(side>0?1.53:1.87);
      thigh.rotation.z=side*(.026+air*.14+slide*.11);
      shin.rotation.x=-(idle?.07:.35+.2*reach+1.26*lift)*gait-air*1.1-slide*(side>0?.09:.91);
      ankle.rotation.x=-.18*gait-.62*lift*gait+.22*air+.15*slide;
      arm.rotation.set((-.32-.93*reach)*gait+air*(side>0?-.84:.88)-1.95*slide,0,side*(.14+.12*lift+.56*air+.38*slide));
      elbow.rotation.x=idle?.22:1.32+.29*pull-.97*slide;
      hand.rotation.set(.12*pull,side*(.28+.21*reach),side*.17);
    }
    if(fall>0){
      pelvis.position.y+=(.184-pelvis.position.y)*fall;
      pelvis.position.z=.17*fall;
      pelvis.rotation.x=-1.43*fall;
      pelvis.rotation.z=.15*fall;
      chest.rotation.x*=1-fall;
      head.rotation.x=.32*fall;
      for(const {side,thigh,shin,ankle,arm,elbow} of limbs){
        thigh.rotation.x*=1-fall;
        thigh.rotation.z+=side*.22*fall;
        shin.rotation.x+=(-.2-shin.rotation.x)*fall;
        ankle.rotation.x*=1-fall;
        arm.rotation.x+=(2.3-arm.rotation.x)*fall;
        arm.rotation.z=side*(.15+.91*fall);
        elbow.rotation.x*=1-fall;
      }
    }
    tails.forEach((chain,i)=>chain.forEach((link,j)=>{
      link.rotation.set((j===0?.39:0)+.155*Math.sin(phase*1.65-j*.8+i),
        (j===0?(i?.15:-.56):0)+.11*Math.cos(phase-j*.6),.09*Math.sin(phase+j));
    }));
  };
}
