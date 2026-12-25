function createFallback(canvas){
  const ctx=canvas.getContext("2d");
function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  scale = Math.min(devicePixelRatio || 1,2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.setTransform(scale,0,0,scale,0,0);
}
function point(segment,s,lift,lane) {
  return [segment.x + segment.dx*s + segment.dz*lane,lift,segment.z + segment.dz*s - segment.dx*lane];
}
function drawRunner(px,py,size,jump,slide) {
  ctx.save();
  ctx.translate(px,py);
  ctx.scale(size,size);
  const phase = run.distance * 3.8;
  const stride = mode === 'ready' ? 0 : Math.sin(phase);
  const bob = slide || jump ? 0 : Math.abs(Math.cos(phase))*3;
  const tilt = Math.max(-.16,Math.min(.16,(run.lane*spacing-run.offset)*.22));
  function ellipse(x,y,rx,ry,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fill();
  }
  function shape(path,color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  }
  function limb(points,weight,color) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.beginPath();
    points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.stroke();
  }
  ctx.translate(0,-bob);
  ctx.rotate(tilt);
  if (slide) {
    ctx.translate(0,-4);
    ctx.scale(1.17,.56);
    ctx.rotate(-.27);
  }
  for (const side of [-1,1]) {
    const swing = stride*side;
    const knee = [side*(8+swing*3),-20-(jump?12:0)-Math.max(0,swing)*5];
    const ankle = [side*(9+swing*3),-7-(jump?16:0)-Math.max(0,-swing)*14];
    limb([[side*8,-43],knee,ankle],12,'#292624');
    limb([[side*8,-43],knee],8,side<0?'#967457':'#b08b64');
    limb([knee,ankle],7,'#76523c');
    ellipse(ankle[0],ankle[1]+3,6.5,5,'#272e2c');
    ellipse(ankle[0]+1,ankle[1]+1,4,2,'#82674e');
  }
  for (const side of [-1,1]) {
    const swing = stride*side;
    const elbow = [side*(22+swing*3),-62+swing*9];
    const hand = [side*(17+swing*5),-54+swing*13-(jump?10:0)];
    limb([[side*13,-77],elbow,hand],9,'#4a3025');
    limb([elbow,hand],6,side<0?'#af6d45':'#d19561');
    ellipse(hand[0],hand[1],4,4,side<0?'#c78255':'#e6ab74');
  }
  const jacket = ctx.createLinearGradient(-22,-79,24,-45);
  jacket.addColorStop(0,'#1c3c37');
  jacket.addColorStop(.52,runners[progress.selected].shirt);
  jacket.addColorStop(1,'#8bae87');
  shape('M-19-76 Q-18-83-10-84 L11-84 Q18-82 20-75 L15-48 Q9-42 0-44 L-13-46 Z',jacket);
  shape('M-14-52 Q0-49 15-53 L15-46 Q2-42-13-46Z','#3b3128');
  shape('M-12-82 L-6-85 -3-65 3-66 8-85 13-82 9-59 -8-59Z','#dcc090');
  shape('M-13-74 Q-12-80 0-80 Q11-80 13-73 L11-56 Q0-51-11-56Z','#442e24');
  const bag = ctx.createLinearGradient(-14,-75,13,-55);
  bag.addColorStop(0,'#6d4130');
  bag.addColorStop(.62,'#a86138');
  bag.addColorStop(1,'#d29a58');
  shape('M-11-74 Q-4-79 8-76 L11-60 Q3-55-10-59Z',bag);
  shape('M-12-72 Q0-76 10-72 L9-68 Q0-70-11-67 Z','#dfad6f');
  shape('M-3-72 H3 V-65 H-3 Z','#684734');
  shape('M-2-70 H2 V-67 H-2 Z','#efd899');
  ellipse(0,-90,11,12,'#98573d');
  ellipse(9,-91,3,4,'#d39460');
  shape('M-10-91 Q-15-102-7-107 Q3-112 11-104 L11-94 Q5-95 4-89 L-2-88 -5-94 Z','#2c2c25');
  shape('M-10-101 Q-3-108 8-105 L10-101 Q1-104-6-98 Z','#554539');
  shape('M-10-87 Q0-89 12-90 L11-84 -5-82Z','#c99447');
  const flick = Math.sin(phase+.7)*6;
  shape('M-7-86 Q-20-90 '+(-27+flick)+' -78 L'+(-24+flick)+' -68 Q-15-78-4-81Z',runners[progress.selected].scarf);
  ctx.restore();
}

function draw() {
  const current = course[run.index];
  const cameraX = Math.cos(run.cameraHeading);
  const cameraZ = Math.sin(run.cameraHeading);
  const [centerX,,centerZ] = point(current,run.at,0,0);
  const cx = centerX - cameraX*6.6;
  const cy = 3.35;
  const cz = centerZ - cameraZ*6.6;
  const focal = Math.min(height*.84,width*1.1);
  const horizon = height*.38;
  const sky = ctx.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,'#34524f');
  sky.addColorStop(.64,'#8da698');
  sky.addColorStop(1,'#e0b988');
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,width,height);
  const sunX = width*.78;
  const sunY = horizon*.54;
  const sunSize = Math.min(width,height)*.046;
  const halo = ctx.createRadialGradient(sunX,sunY,sunSize*.8,sunX,sunY,sunSize*3.2);
  halo.addColorStop(0,'#ffe4a9aa');
  halo.addColorStop(1,'#ffe4a900');
  ctx.fillStyle = halo;
  ctx.fillRect(0,0,width,horizon);
  ctx.fillStyle = '#ffe5ac';
  ctx.beginPath();
  ctx.arc(sunX,sunY,sunSize,0,Math.PI*2);
  ctx.fill();

  const ridges = [
    {color:'#9b9c82',height:.15,steps:21},
    {color:'#7d8f79',height:.105,steps:25},
    {color:'#566e60',height:.072,steps:30}
  ];
  ridges.forEach((ridge,layer) => {
    ctx.fillStyle = ridge.color;
    ctx.beginPath();
    ctx.moveTo(0,horizon);
    for (let i = 0; i <= ridge.steps; i++) {
      const peak = .46 + .23*Math.sin(i*.83+layer*2) + .22*Math.sin(i*2.31);
      ctx.lineTo(width*i/ridge.steps,horizon-height*ridge.height*peak);
    }
    ctx.lineTo(width,horizon);
    ctx.fill();
  });
  const canyon = ctx.createLinearGradient(0,horizon,0,height);
  canyon.addColorStop(0,'#95a188');
  canyon.addColorStop(.32,'#667963');
  canyon.addColorStop(1,'#263d35');
  ctx.fillStyle = canyon;
  ctx.fillRect(0,horizon,width,height-horizon);
  // The valley floor is well below the causeway. These shelves stay behind the 3D track.
  for (let layer = 0; layer < 4; layer++) {
    const top = horizon+height*(.02+layer*.052);
    const drift = Math.sin(run.cameraHeading)*width*.09;
    ctx.fillStyle = ['#82917c','#647e6e','#456858','#345448'][layer];
    ctx.beginPath();
    ctx.moveTo(0,height);
    for (let i = 0; i <= 30; i++) {
      const x = width*i/30;
      const notch = Math.sin(i*.9+layer*2.7+drift*.016)*.55+Math.cos(i*2.31)*.19;
      const rim = Math.pow(Math.abs(i/15-1),2.7);
      ctx.lineTo(x,top+height*(notch*.048-rim*.1));
    }
    ctx.lineTo(width,height);
    ctx.fill();
  }
  const mist = ctx.createLinearGradient(0,horizon,0,height*.72);
  mist.addColorStop(0,'#dfd4a53e');
  mist.addColorStop(1,'#a6b69d00');
  ctx.fillStyle = mist;
  ctx.fillRect(0,horizon,width,height-horizon);
  const faces = [];
  let roadLayer = true;
  function face(points,color) {
    const local = points.map(([x,y,z]) => [
      (x-cx)*cameraZ-(z-cz)*cameraX,
      y-cy,
      (x-cx)*cameraX+(z-cz)*cameraZ
    ]);
    const near = .45;
    const clipped = [];
    for (let i = 0; i < local.length; i++) {
      const a = local[i];
      const b = local[(i+1)%local.length];
      if (a[2] >= near) clipped.push(a);
      if ((a[2] >= near) !== (b[2] >= near)) {
        const t = (near-a[2])/(b[2]-a[2]);
        clipped.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),near]);
      }
    }
    if (clipped.length < 3 || clipped.every(p => p[2] > 92)) return;
    const depth = clipped.reduce((sum,p) => sum+p[2],0)/clipped.length;
    faces.push({clipped,color,depth,roadLayer});
  }
  function flat(s,a,b,l,r,y,color) {
    face([point(s,a,y,l),point(s,a,y,r),point(s,b,y,r),point(s,b,y,l)],color);
  }
  function box(s,a,b,l,r,base,top,colors) {
    flat(s,a,b,l,r,top,colors[0]);
    for (const [from,to,side] of [[[a,l],[a,r],1],[[b,r],[b,l],1],[[a,l],[b,l],2],[[a,r],[b,r],2]]) {
      face([point(s,from[0],base,from[1]),point(s,to[0],base,to[1]),
        point(s,to[0],top,to[1]),point(s,from[0],top,from[1])],colors[side]);
    }
  }
  function panel(s,at,l,r,bottom,top,color) {
    face([point(s,at,bottom,l),point(s,at,bottom,r),point(s,at,top,r),point(s,at,top,l)],color);
  }
  function shadow(s,at,offset,length,halfWidth) {
    face([point(s,at-length*.42,.039,offset-halfWidth),
      point(s,at-length*.42,.039,offset+halfWidth),
      point(s,at+length,.039,offset+halfWidth-.57),
      point(s,at+length,.039,offset-halfWidth-.91)],'#172d25a0');
  }
  function fern(s,at,offset,base,seed) {
    const greens = ['#284537','#50663a','#778550','#9aa15b'];
    for (let leaf = 0; leaf < 7; leaf++) {
      const angle = leaf*.9+seed;
      const reach = .52+.32*Math.sin(leaf*2.8+seed)**2;
      const a = Math.cos(angle)*reach;
      const b = Math.sin(angle)*reach;
      for (let lobe = 0; lobe < 4; lobe++) {
        const t = lobe/4;
        const u = (lobe+1)/4;
        const y = base + .66*Math.sin(t*2.15);
        const tip = base + .66*Math.sin(u*2.15);
        const spread = .19*(1-t)+.025;
        face([point(s,at+a*t,y,offset+b*t),
          point(s,at+a*u-b*spread,tip-.11,offset+b*u+a*spread),
          point(s,at+a*u,tip+.045,offset+b*u),
          point(s,at+a*u+b*spread,tip-.13,offset+b*u-a*spread)],greens[(leaf+lobe)%4]);
      }
    }
  }
  for (let i = 0; i < course.length; i++) {
    const s = course[i];
    const startDepth = (s.x-cx)*cameraX+(s.z-cz)*cameraZ;
    const endDepth = startDepth+s.length*(s.dx*cameraX+s.dz*cameraZ);
    if (Math.max(startDepth,endDepth) < -9 || Math.min(startDepth,endDepth) > 101) continue;
    const stone = ['#b3a485','#82765e','#665c4c'];
    const darkStone = ['#96896f','#746850','#5d5343'];
    const mortar = '#4e5144';
    roadLayer = true;
    const from = i === run.index ? Math.max(roadWidth,Math.floor((run.at-8-roadWidth)/3)*3+roadWidth) : roadWidth;
    const to = s.length + roadWidth;
    for (let a = from; a < to; a += 3) {
      const b = Math.min(a+3,to);
      const slab = Math.floor(a/3);
      flat(s,a,b,-roadWidth,roadWidth,0,'#48463a');
      const nearDetail = Math.hypot(s.x+s.dx*a-cx,s.z+s.dz*a-cz) < 42;
      for (let column = 0; column < 4; column++) {
        const left = -roadWidth+column*roadWidth/2;
        const right = left+roadWidth/2;
        const tones = ['#94876b','#a5997a','#8c8168','#857962','#aa9a79','#938971'];
        const seed = slab*3+column*7+i*13;
        const cut = Math.min(.16,(b-a)*.22);
        face([point(s,a+.035,.013,left+.035),point(s,a+.035,.013,right-cut),
          point(s,a+cut,.013,right-.035),point(s,b-.045,.013,right-.035),
          point(s,b-.045,.013,left+cut),point(s,b-cut,.013,left+.035)],tones[seed%tones.length]);
        if (nearDetail && b-a>1) {
          for (let fleck = 0; fleck < 5; fleck++) {
            const f = Math.sin(seed*38.3+fleck*93.7)**2;
            const g = Math.sin(seed*12.7+fleck*37.9)**2;
            const x = a+.18+f*(b-a-.42);
            const z = left+.1+g*(right-left-.33);
            flat(s,x,x+.08+f*.18,z,z+.025+g*.05,.027,f>.5?'#d7c7a364':'#4d493a75');
          }
          if (seed%3===0) {
            const x = a+.4;
            face([point(s,x,.028,left+.05),point(s,x+.25,.028,left+.47),
              point(s,x+.14,.028,left+.74),point(s,x+.47,.028,left+1.17),
              point(s,x+.1,.028,left+.74),point(s,x+.18,.028,left+.48)],'#4f4e40a0');
          }
        }
      }
      for (const edge of [-roadWidth,roadWidth]) {
        face([point(s,a,-.65,edge),point(s,b,-.65,edge),
          point(s,b,0,edge),point(s,a,0,edge)],'#575546');
      }
      flat(s,a,Math.min(b,a+.07),-roadWidth,roadWidth,.012,mortar);
      for (const edge of [-roadWidth,roadWidth-.23]) {
        flat(s,a,b,edge,edge+.23,.022,'#bdb392');
      }
      for (const line of [-spacing/2,spacing/2]) {
        flat(s,a+.15,Math.min(a+1.1,b),line-.024,line+.024,.024,'#b7ac89');
      }
      const seam = (slab % 2 ? 1 : -1)*.38;
      flat(s,a+.08,b,seam,seam+.025,.016,'#6d6a58');
    }
    flat(s,s.length-2,s.length-1.65,-roadWidth,roadWidth,.025,'#f6bb69');
    roadLayer = false;
    for (let at = 7; at < s.length-7; at += 15) {
      const place = i + Math.floor(at/15);
      for (const side of [-1,1]) {
        const offset = side*(roadWidth+1.35);
        const tall = (place+side+1) % 3 === 0;
        const top = tall ? 3.8 : 1.35;
        roadLayer = true;
        shadow(s,at,offset*.68,tall?3.3:1.5,.76);
        roadLayer = false;
        box(s,at-.81,at+.81,offset-.79,offset+.79,-1.24,-.15,darkStone);
        box(s,at-.66,at+.66,offset-.64,offset+.64,-.15,.22,stone);
        for (let tier = 0; tier < 4; tier++) {
          const low = .22+tier*(top-.22)/4;
          const high = .22+(tier+1)*(top-.22)/4;
          const bevel = .47-tier*.031;
          box(s,at-bevel,at+bevel,offset-bevel,offset+bevel,low,high-.033,
            tier%2 ? darkStone : stone);
          for (const back of [-1,1]) {
            const facade = at+back*(bevel+.007);
            panel(s,facade,offset-.15,offset+.15,low+.11,high-.13,'#574f40');
            panel(s,facade+back*.004,offset-.11,offset+.11,low+.17,high-.16,'#8d805f');
          }
        }
        box(s,at-.52,at+.52,offset-.52,offset+.52,top-.02,top+.18,darkStone);
        box(s,at-.60,at+.60,offset-.59,offset+.59,top+.18,top+.30,stone);
        const nearPlant = Math.hypot(s.x+s.dx*at-cx,s.z+s.dz*at-cz) < 47;
        if (nearPlant) {
          fern(s,at+.58,offset-side*.72,-.15,place);
          fern(s,at-.62,offset+side*.49,-.15,place+2);
        }
        if (tall) {
          for (const back of [-1,1]) {
            const facade = at+back*.613;
            panel(s,facade,offset-.23,offset+.23,top+.19,top+.285,'#c7b28a');
          }
          for (let vine = 0; vine < 6; vine++) {
            const stem = offset+.28+Math.sin(vine*1.7)*.11;
            const y = top+.27-vine*.21;
            face([point(s,at-.61,y,stem),point(s,at-.59,y-.14,stem-.18),
              point(s,at-.58,y-.24,stem),point(s,at-.61,y-.16,stem+.13)],
              vine%2 ? '#667b42' : '#435e37');
          }
        }
      }
    }
    for (const {at,lane,kind,threshold} of obstacles[i]) {
      if(threshold>run.entryDistance) continue;
      const offset = lane * spacing;
      roadLayer = true;
      shadow(s,at,offset,kind==='block'?1.35:.8,.72);
      roadLayer = false;
      const timber = ['#d2a06a','#835338','#553b2e'];
      const gold = ['#edbc70','#bb8244','#775130'];
      if (kind === 'block') {
        box(s,at-.33,at+.33,offset-.69,offset+.69,0,1.17,
          ['#b38d62','#7e5a43','#594735']);
        for (const back of [-1,1]) {
          const facade = at+back*.336;
          panel(s,facade,offset-.59,offset+.59,.12,1.02,'#483b31');
          panel(s,facade+back*.007,offset-.52,offset+.52,.18,.96,'#9d744e');
          for (const n of [-1,0,1]) {
            const x = offset+n*.33;
            face([point(s,facade+back*.012,.75,x-.13),point(s,facade+back*.012,.89,x),
              point(s,facade+back*.012,.75,x+.13),point(s,facade+back*.012,.61,x)],'#f0b459');
          }
        }
        flat(s,at-.27,at+.27,offset-.54,offset+.54,1.18,'#d3aa73');
      } else {
        const bar = kind === 'bar';
        const base = bar ? 1.16 : .14;
        const top = bar ? 1.58 : .53;
        for (const side of [-1,1]) {
          const x = offset+side*.59;
          box(s,at-.25,at+.25,x-.10,x+.10,0,top-.035,timber);
          box(s,at-.28,at+.28,x-.13,x+.13,.03,.14,gold);
        }
        box(s,at-.33,at+.33,offset-.69,offset+.69,base,top,timber);
        for (const back of [-1,1]) {
          const facade = at+back*.337;
          panel(s,facade,offset-.65,offset+.65,base+.058,base+.10,'#ddb070');
          panel(s,facade,offset-.65,offset+.65,top-.09,top-.046,'#ddb070');
          for (const sigil of [-.43,0,.43]) {
            const x = offset+sigil;
            const y = bar ? base+.27 : base+.12;
            const direction = bar ? -1 : 1;
            face([point(s,facade+back*.005,y,x),
              point(s,facade+back*.005,y+direction*.13,x+.10),
              point(s,facade+back*.005,y+direction*.13,x-.10)],'#ffcd83');
          }
        }
      }
    }
  }
  const y = jumpHeight();
  const sliding = run.caught>.48 || run.action === 'slide' && run.actionTime > 0;
  roadLayer = true;
  shadow(current,run.at+.1,run.offset,.65,.34);
  faces.sort((a,b) => Number(b.roadLayer)-Number(a.roadLayer) || b.depth-a.depth);
  for (const {clipped,color} of faces) {
    ctx.beginPath();
    clipped.forEach(([x,y,z],i) => {
      const px = width/2 + x*focal/z;
      const py = horizon - y*focal/z;
      if (i === 0) ctx.moveTo(px,py);
      else ctx.lineTo(px,py);
    });
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function project(at,lane,lift) {
    const [x,,z]=point(current,at,0,lane);
    const k=focal/((x-cx)*cameraX+(z-cz)*cameraZ);
    return [width/2+((x-cx)*cameraZ-(z-cz)*cameraX)*k,horizon+(cy-lift)*k,k];
  }
  for(const coin of trails[run.index].slice(run.coinIndex).reverse()){
    const [x,y,k]=project(coin.at,coin.lane*spacing,.83);
    ctx.beginPath();
    ctx.ellipse(x,y,k*(.12+.08*Math.sin(run.elapsed*5+coin.at)),k*.21,0,0,Math.PI*2);
    ctx.fillStyle='#ffb700';
    ctx.fill();
    ctx.strokeStyle='#fff09d';
    ctx.lineWidth=k*.036;
    ctx.stroke();
  }
  const pickup=pickups[run.index][run.pickupIndex];
  if(pickup){
    const [x,y,k]=project(pickup.at,pickup.lane*spacing,1);
    ctx.fillStyle=powers[pickup.type].color;
    ctx.beginPath();
    ctx.arc(x,y,k*.53,0,Math.PI*2);
    ctx.fill();
    ctx.save();
    ctx.fillStyle='#152738';
    ctx.font='bold '+k*.61+'px system-ui';
    ctx.textAlign='center';
    ctx.fillText({shield:'⛨',boost:'»',magnet:'U'}[pickup.type],x,y+k*.2);
    ctx.restore();
  }
  const [runnerX,,runnerZ] = point(current,run.at,y,run.offset);
  const localX = (runnerX-cx)*cameraZ-(runnerZ-cz)*cameraX;
  const depth = (runnerX-cx)*cameraX+(runnerZ-cz)*cameraZ;
  drawRunner(width/2+localX*focal/depth,horizon+(cy-y)*focal/depth,
    focal/depth*.0185,y>.08,sliding);
  const [bx,by,k]=project(run.at-1.72+Math.min(1,run.caught*2),run.beastLane+(run.offset-run.beastLane)*Math.min(1,run.caught*2),.84+.55*Math.sin(Math.PI*Math.min(1,run.caught*2)));
  ctx.save();
  ctx.translate(bx,by);
  ctx.scale(k,k);
  const gait=run.elapsed*12;
  for(const side of [-1,1]){
    ctx.fillStyle='#231c29';
    ctx.beginPath();
    ctx.ellipse(side*.26,.28+side*.12*Math.cos(gait),.112,.32,side*.15,0,Math.PI*2);
    ctx.fill();
  }
  ctx.translate(0,.069*Math.sin(gait));
  for(const side of [-1,1]){
    ctx.fillStyle='#7c6351';
    ctx.beginPath();
    ctx.moveTo(side*.12,-.22);
    ctx.lineTo(side*.43,-.7);
    ctx.lineTo(side*.29,-.16);
    ctx.fill();
  }
  ctx.fillStyle='#332739';
  ctx.beginPath();
  ctx.ellipse(0,0,.39,.55,0,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle='#ff6312';
  for(let n=0;n<5;n++){
    ctx.beginPath();
    ctx.arc(0,.13*n-.29,.045,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();

}
return {resize,render:draw};
}
