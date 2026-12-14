/* ===== Intellink Visor: 3D glasses + Visor OS. Needs three.js r128 + visor-assets.js loaded first ===== */
(function(){ /* everything is wrapped so it never clashes with your site's own code (e.g. jQuery's $) */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
let curView='overlay';            /* the Visor only animates while this is 'overlay' */
const POV={kick(){}};             /* filled in below; POV.kick() wakes the 3D loop */

/* ================= VISOR (AR glasses) ================= */
(function(){
  const sec=$('#vz'),pin=sec,canvas=$('#vzGL');if(!sec||typeof THREE==='undefined')return;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
  const R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio||1));
  R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.78;R.physicallyCorrectLights=false;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.05,50);
  const pm=new THREE.PMREMGenerator(R);if(THREE.RoomEnvironment)scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;
  const VZA=window.VZA||{};
  if(THREE.RGBELoader&&VZA.hdr){new THREE.RGBELoader().setDataType(THREE.UnsignedByteType).load(VZA.hdr,t=>{scene.environment=pm.fromEquirectangular(t).texture;t.dispose()},undefined,e=>console.warn('hdri',e))}
  const TL=new THREE.TextureLoader();const nmap=(k,rep)=>{if(!VZA[k])return null;const t=TL.load(VZA[k]);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1]);t.anisotropy=8;return t};
  scene.add(new THREE.HemisphereLight(0xbfd8ff,0x101418,.2));const key=new THREE.DirectionalLight(0xffffff,1.4);key.position.set(2,3,4);scene.add(key);
  const rimL=new THREE.DirectionalLight(0x6fb4ff,1.6);rimL.position.set(-3,1,-3);scene.add(rimL);

  const G=new THREE.Group();scene.add(G);
  const RAD=1;           /* SPANX, the wrap, is set with the glass below */
  const bend=(geo,r)=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=x/r;p.setXYZ(i,Math.sin(a)*(r+z),y,Math.cos(a)*(r+z))}geo.computeVertexNormals();return geo};
  /* ------------------------------------------------------------- the frame
     One surface, ear to ear.

     Before this it was three pieces: a lens that stopped dead, a hinge block,
     and a temple that started again a little further out. That is where the
     diagonal cut came from. The lens shell ended in a blunt vertical face,
     and from above you were looking straight at it, with the temple stepping
     out past it. No amount of smoothing either piece fixes a seam between
     them, because the seam IS the join.

     So the frame is now a single swept shell running from the left ear,
     around the front, to the right ear. One cross-section travels the whole
     way and changes as it goes: tall and thin through the glass, short and
     deep along the temples, rolled closed at both tips. There is no joint to
     cut, because there is no joint.                                        */
  const VBOW=.62;        // radius of the vertical bow in the glass
  const SPANX=1.18;      // wrap angle where the glass gives way to the temple
  const SG=.60;          // |s| along the frame at that handover
  const AEND=2.0;        // total sweep at the ear
  const REND=.98;        // radius at the ear: the temples tuck in slightly
  const TIP=.045;        // how much of each tip rolls closed
  const L=RAD*SPANX*2;

  /* The glass was reading short: 0.40 tall at the bridge before the nose
     relief took a chunk out of it, which is a strip rather than a visor. It
     is now 0.50, and because the vertical bow is computed from y the deeper
     section also wraps further down the cheekbone instead of standing off
     the face. The nose relief grew with it so the bridge still clears. */
  const yTop=t=>.25-.062*t*t;
  const NW=.54,NH=.18;
  const yBot=(t,nx)=>-.25+.10*t*t+(nx<NW?NH*.5*(1+Math.cos(Math.PI*nx/NW)):0);
  const bow=y=>Math.sqrt(Math.max(0,VBOW*VBOW-y*y))-VBOW;
  const smooth=p=>p*p*(3-2*p);

  /* the cross-section at a point s in [-1,1] along the frame */
  function station(s){
    const as=Math.min(1,Math.abs(s)),sgn=s<0?-1:1;
    let a,rr,glass;
    if(as<=SG){a=(s/SG)*SPANX;rr=RAD;glass=1;}
    else{const e=smooth((as-SG)/(1-SG));
      a=sgn*(SPANX+(AEND-SPANX)*e);rr=RAD+(REND-RAD)*e;glass=1-e;}
    const t=Math.min(1,as/SG),nx=t*(L/2);
    const yt=yTop(t),yb=yBot(t,nx);
    let yc=(yt+yb)/2,hh=(yt-yb)/2;
    if(as>SG){const e=smooth((as-SG)/(1-SG));
      hh=hh*(1-e)+.038*e; yc=yc*(1-e)+(-.035)*e;}
    /* both tips roll over instead of being cut off square */
    const u=(s+1)/2,k=Math.min(Math.min(u,1-u)/TIP,1);
    const kt=k>=1?1:Math.sin(k*Math.PI/2);
    return {a,rr,yc,hh:hh*(.62+.38*kt),th:(.03*glass+.026*(1-glass))*kt,glass};
  }
  function framePt(u,v,off){
    const st=station(u*2-1);
    const y=st.yc-st.hh+2*st.hh*v;
    const r=st.rr+bow(y)*st.glass+(off||0)*(st.th/.03);
    return [Math.sin(st.a)*r,y,Math.cos(st.a)*r];
  }

  /* A shell: two offset copies of a surface, stitched round the rim. */
  function shell(fn,nu,nv,th){
    const g=new THREE.BufferGeometry(),pos=[],idx=[];
    const P=(u,v,o)=>fn(Math.min(1,Math.max(0,u)),Math.min(1,Math.max(0,v)),o);
    for(let k=0;k<2;k++){const o=(k?-.5:.5)*th;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...P(i/nu,j/nv,o));}
    const W=nu+1,SZ=W*(nv+1);
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      const a=j*W+i,b=a+1,c=a+W,d=c+1;
      idx.push(a,c,b, b,c,d);
      idx.push(SZ+a,SZ+b,SZ+c, SZ+b,SZ+d,SZ+c);
    }
    const seam=(ia,ib)=>{idx.push(ia,ib,SZ+ia, ib,SZ+ib,SZ+ia);};
    for(let i=0;i<nu;i++){seam(i+1,i);seam(nv*W+i,nv*W+i+1);}
    for(let j=0;j<nv;j++){seam(j*W,(j+1)*W);seam((j+1)*W+nu,j*W+nu);}
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();return g;
  }

  const lensM=new THREE.MeshPhysicalMaterial({color:0x0a5cff,metalness:0,roughness:.03,transmission:.5,transparent:true,opacity:1,clearcoat:1,clearcoatRoughness:.02,reflectivity:.55,envMapIntensity:1.1,side:THREE.DoubleSide});
  const lens=new THREE.Mesh(shell(framePt,300,18,.03),lensM);G.add(lens);

  /* the brow: the same surface again, a sliver above the top edge, and only
     across the glass, so it stops before the temples rather than cutting
     across them */
  const bandM=new THREE.MeshPhysicalMaterial({color:0x0b4fd4,metalness:0,roughness:.4,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:.45,normalMap:nmap('grain',[6,1]),normalScale:new THREE.Vector2(.35,.35)});
  G.add(new THREE.Mesh(shell((u,v,o)=>{
    const s=(u*2-1)*SG*.985,st=station(s);
    const y=st.yc+st.hh-.03+.042*v;
    const r=st.rr+bow(y)*st.glass+(o||0);
    return [Math.sin(st.a)*r,y,Math.cos(st.a)*r];
  },240,2,.044),bandM));

  /* dark hardware */
  const darkM=new THREE.MeshPhysicalMaterial({color:0x15171b,metalness:0,roughness:.6,clearcoat:.2,clearcoatRoughness:.45,envMapIntensity:.3,normalMap:nmap('grain',[2,2]),normalScale:new THREE.Vector2(.6,.6)});
  const greyM=new THREE.MeshStandardMaterial({color:0x9aa1ad,metalness:1,roughness:.3,envMapIntensity:.8,normalMap:nmap('brush',[1,3]),normalScale:new THREE.Vector2(.25,.25)});
  /* the ear hardware is cut from the same glass as the frame: it is the part
     that holds the thing on your head, so it belongs to the eyewear rather
     than to the electronics */
  const stemM=new THREE.MeshPhysicalMaterial({color:0x0a5cff,metalness:0,roughness:.06,
    transmission:.26,transparent:true,opacity:1,clearcoat:1,clearcoatRoughness:.04,
    reflectivity:.5,envMapIntensity:1.0,side:THREE.DoubleSide});
  const RB=THREE.RoundedBoxGeometry?(w,h,d,r)=>new THREE.RoundedBoxGeometry(w,h,d,3,r):(w,h,d)=>new THREE.BoxGeometry(w,h,d);

  /* The clasps hang off the tips of the frame rather than off a hinge block
     bolted to the lens. Each one is placed at the tip and turned to follow
     the direction the frame is travelling when it gets there, so the speaker
     and the hook carry on the line of the temple instead of meeting it at an
     angle. hinges is kept because the Frame panel aims the camera at it. */
  const hinges=[],arms=[],clasps=[];
  function tipFrame(sd){
    const e=.004,P=u=>{const st=station(sd*u);
      return new THREE.Vector3(Math.sin(st.a)*st.rr,st.yc,Math.cos(st.a)*st.rr);};
    const at=P(1),back=P(1-e);
    const t=at.clone().sub(back).normalize();      // direction of travel at the tip
    return {at,yaw:Math.atan2(-t.x,-t.z)};
  }
  [-1,1].forEach(sd=>{
    const tf=tipFrame(sd);
    const arm=new THREE.Group();
    arm.position.copy(tf.at);arm.rotation.y=tf.yaw;
    arm.userData.baseY=tf.yaw;arm.userData.sd=sd;
    G.add(arm);arms.push(arm);
    /* a slim collar where the frame becomes hardware, standing in for the
       hinge the Frame panel talks about */
    const h=new THREE.Mesh(RB(.055,.1,.07,.02),darkM);h.position.set(0,-.028,.01);arm.add(h);hinges.push(h);

    const cl=new THREE.Group();cl.position.set(0,-.02,-.055);arm.add(cl);clasps.push(cl);
    const pod=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.06,40),darkM);pod.rotation.z=Math.PI/2;pod.position.set(sd*-.035,-.04,.04);cl.add(pod);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.1,.012,10,40),greyM);ring.rotation.y=Math.PI/2;ring.position.set(sd*-.068,-.04,.04);cl.add(ring);
    const grille=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.01,40),new THREE.MeshStandardMaterial({color:0x1a1c21,metalness:.6,roughness:.55,envMapIntensity:.8,normalMap:nmap('mesh',[3,3]),normalScale:new THREE.Vector2(1.4,1.4)}));grille.rotation.z=Math.PI/2;grille.position.set(sd*-.066,-.04,.04);cl.add(grille);
    /* the hook loops right round the ear, centred on the speaker, with its
       opening facing forward where the temple arrives */
    const hook=new THREE.Mesh(new THREE.TorusGeometry(.2,.021,12,56,Math.PI*1.85),stemM);hook.rotation.set(0,Math.PI/2,Math.PI*.75);hook.position.set(0,-.05,.04);cl.add(hook);hook.userData.part='fit';
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.026,16,12),stemM);tip.position.set(0,.14,.102);cl.add(tip);tip.userData.part='fit';
    const mics=[];for(let k=0;k<3;k++){const an=Math.PI*.15+k*.42;const m=new THREE.Mesh(new THREE.SphereGeometry(.01,10,8),new THREE.MeshBasicMaterial({color:0x3a3f48}));m.position.set(0,-.04+Math.cos(an)*.115,.04+Math.sin(an)*.115);cl.add(m);mics.push(m)}
    cl.userData={pod,mics,sd,baseZ:-.055};
  });

  // camera over the bridge
  const camG=new THREE.Group();const ca=0;camG.position.set(Math.sin(ca)*(RAD+bow(.185)+.028),.185,Math.cos(ca)*(RAD+bow(.185)+.028));G.add(camG);
  /* One bar across the bridge: optics on the left, compute on the right.
     A visor that reads signs, translates them and anchors a route has to do
     that work somewhere, and on a device with no phone to lean on the silicon
     has to be visible on the product. It sits here because this is the only
     part of the frame thick enough to take it and the only part with airflow
     across it. */
  const housing=new THREE.Mesh(RB(.3,.072,.052,.02),darkM);camG.add(housing);
  const procM=new THREE.MeshStandardMaterial({color:0x23262c,metalness:.55,roughness:.4,envMapIntensity:.7});
  const dieM=new THREE.MeshStandardMaterial({color:0x79838f,metalness:1,roughness:.2,envMapIntensity:1.2});
  const procParts=[];
  const die=new THREE.Mesh(RB(.05,.04,.008,.002),dieM);die.position.set(.072,0,.028);camG.add(die);procParts.push(die);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(.03,.022,.002),new THREE.MeshStandardMaterial({color:0x0f1115,metalness:.3,roughness:.6}));
  lid.position.set(.072,0,.033);camG.add(lid);procParts.push(lid);
  /* the fins: the one piece of industrial design that says this thing gets hot */
  for(let i=0;i<6;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.0045,.028,.038),procM);
    f.position.set(.038+i*.0145,.05,.004);camG.add(f);procParts.push(f);}
  const pwr=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.004,12),new THREE.MeshBasicMaterial({color:0x6fb4ff}));
  pwr.rotation.x=Math.PI/2;pwr.position.set(.122,0,.028);camG.add(pwr);procParts.push(pwr);
  const glass=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.02,24),new THREE.MeshPhysicalMaterial({color:0x05070a,metalness:.2,roughness:.05,clearcoat:1}));glass.rotation.x=Math.PI/2;glass.position.set(-.095,0,.027);camG.add(glass);
  const camRing=new THREE.Mesh(new THREE.TorusGeometry(.026,.005,8,24),new THREE.MeshBasicMaterial({color:0x6fb4ff}));camRing.position.set(-.095,0,.036);camG.add(camRing);
  const tof=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.02,16),new THREE.MeshPhysicalMaterial({color:0x2a0a0a,roughness:.1}));tof.rotation.x=Math.PI/2;tof.position.set(.02,0,.026);camG.add(tof);
  const led=new THREE.Mesh(new THREE.SphereGeometry(.008,10,8),new THREE.MeshBasicMaterial({color:0x331010}));led.position.set(.055,0,.028);camG.add(led);
  // scan cone from the camera
  const coneM=new THREE.MeshBasicMaterial({color:0x6fb4ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const cone=new THREE.Mesh(new THREE.ConeGeometry(.9,2.2,40,1,true),coneM);cone.rotation.x=-Math.PI/2;cone.position.set(-.095,0,1.12);camG.add(cone);
  // in-lens display (wearer's right eye), drawn on a canvas
  const dc=document.createElement('canvas');dc.width=512;dc.height=256;const dg=dc.getContext('2d');const dTex=new THREE.CanvasTexture(dc);
  /* the HUD plane is painted on the inside of the glass, so it has to carry
     the same vertical bow or it floats off the surface at top and bottom */
  const dGeo=(function(){const g=new THREE.PlaneGeometry(.5,.25,28,6),p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,bow(p.getY(i)+.01));
    return bend(g,RAD-.012);})();
  const dM=new THREE.MeshBasicMaterial({map:dTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const disp=new THREE.Mesh(dGeo,dM);disp.rotation.y=-.36;disp.position.y=.01;G.add(disp);
  function drawDisp(T){dg.clearRect(0,0,512,256);dg.strokeStyle='rgba(150,215,255,.55)';dg.lineWidth=3;dg.strokeRect(6,6,500,244);
    dg.fillStyle='#bfe3ff';dg.font='bold 64px GMono,monospace';const d=new Date();dg.fillText(String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),30,90);
    dg.font='22px GMono,monospace';dg.fillStyle='rgba(190,225,255,.8)';dg.fillText('TURN RIGHT · HALCYON ST',30,140);
    dg.fillStyle='#8cc8ff';dg.font='bold 90px GMono,monospace';dg.fillText('↱',380,120);
    dg.fillStyle='rgba(140,200,255,.35)';dg.fillRect(30,175,450,6);dg.fillStyle='#8cc8ff';dg.fillRect(30,175,450*((T*.15)%1),6);
    dg.font='20px GMono,monospace';dg.fillStyle='rgba(190,225,255,.7)';dg.fillText('120 M · ARRIVE 08:21',30,222);dTex.needsUpdate=true}
  // sound ripples at the clasps
  const ripM=new THREE.MeshBasicMaterial({color:0x6fb4ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const rips=[];clasps.forEach(cl=>{for(let k=0;k<3;k++){const r=new THREE.Mesh(new THREE.RingGeometry(.13,.137,48),ripM.clone());r.rotation.y=Math.PI/2;r.position.copy(cl.userData.pod.position);cl.add(r);rips.push({r,k})}});
  G.rotation.order='YXZ';
  /* ---- tag parts for picking ---- */
  lens.userData.part='screen';disp.userData.part='screen';cone.userData.skip=1;
  camG.traverse(o=>{if(o.isMesh&&!o.userData.skip)o.userData.part='camera'});
  procParts.forEach(o=>{o.userData.part='compute';});
  clasps.forEach(c=>c.traverse(o=>{if(o.isMesh&&!o.userData.part)o.userData.part='audio'}));
  rips.forEach(o=>o.r.userData.skip=1);
  G.traverse(o=>{if(o.isMesh&&!o.userData.part&&!o.userData.skip)o.userData.part='frame'});
  const pickables=[];G.traverse(o=>{if(o.isMesh&&o.userData.part)pickables.push(o)});
  // highlight: a soft emissive glow on the hovered/selected part
  const glowMats=new Map();pickables.forEach(o=>{if(o.material.emissive){o.material=o.material.clone();glowMats.set(o,o.material)}});

  const PARTS={
    screen:{n:'02',k:'Screen',h:'Light on the glass',p:'A waveguide inside the blue lens paints the overlay straight onto your view. It covers the centre of your vision, not all of it, and the tint darkens on its own in daylight.',s:[['52°','Field of view'],['3,000','Nits peak'],['Auto','Electrochromic tint']],
      a:()=>disp.localToWorld(new THREE.Vector3(.08,.06,0)),ry:.25,rx:.04,d:2.7},
    camera:{n:'03',k:'Camera',h:'It sees what you see',p:'A camera and depth sensor sit at the left end of the bridge bar, sharing it with the compute stack. They read signs, pin labels to doors and routes, and translate text. The light beside the lens turns on whenever it records, and nobody can turn that light off.',s:[['12 MP','Camera'],['ToF','Depth sensor'],['Always','Recording light']],
      a:()=>camG.localToWorld(new THREE.Vector3(-.035,0,.03)),ry:-.3,rx:.22,d:2.2},
    compute:{n:'04',k:'Compute',h:'The part that has to think',p:'Everything the visor does on your behalf happens in the die on the right of the bridge bar: reading a sign, holding a route to a door, deciding which of the two hundred things in front of you is worth a label. A chip user borrows the city\u2019s compute through the link. A visor has no link into your head, so it carries its own, and you can see it, with the fins that get rid of the heat it makes.',s:[['4 nm','Vision SoC'],['11 TOPS','On-device'],['Passive','Fin stack'],['Nothing','Leaves the frame']],
      a:()=>camG.localToWorld(new THREE.Vector3(.072,0,.03)),ry:.34,rx:.26,d:2.1},
    audio:{n:'05',k:'Audio & mic',h:'Sound in the clasp',p:'There\'s no boom mic. Each ear clasp holds a bone-conduction speaker and three tiny microphones that pick your voice out of street noise, so you talk to Visor the way chip users think to it.',s:[['Bone','Conduction audio'],['3 × 2','Beamforming mics'],['Tap','Clasp controls']],
      a:()=>clasps[1].localToWorld(new THREE.Vector3(-.07,-.04,.04)),ry:-1.25,rx:.08,d:2.3},
    fit:{n:'06',k:'Ear hook',h:'Clasped, not perched',p:'The hooks curve behind both ears and lock the band in place, so it stays on when you run for a train. The battery is split between the two clasps to keep the front light.',s:[['38 g','Total weight'],['14 h','Battery'],['2','Ear clasps']],
      a:()=>clasps[1].localToWorld(new THREE.Vector3(0,-.2,-.04)),ry:-1.05,rx:.38,d:3.1,ex:1},
    frame:{n:'07',k:'Frame',h:'One strip of glass',p:'The lens, brow and straps are one moulded band in Intellink blue. Hinges at each end fold the straps flat, and the strap carries the antenna that keeps you on the link.',s:[['1','Moulded band'],['Fold','Flat hinges'],['Link','Antenna in strap']],
      a:()=>hinges[1].localToWorld(new THREE.Vector3(0,.06,0)),ry:-.75,rx:.18,d:3.0}};
  const KEYS=Object.keys(PARTS);
  const hots=$('#vzHots'),list=$('#vzList');
  KEYS.forEach((k,i)=>{const b=document.createElement('button');b.className='vz-hot';b.dataset.k=k;b.innerHTML=`<b>${i+1}</b><span>${PARTS[k].k}</span>`;b.addEventListener('click',e=>{e.stopPropagation();focus(k)});hots.appendChild(b);PARTS[k].hot=b;
    const l=document.createElement('button');l.textContent=PARTS[k].k;l.addEventListener('click',()=>focus(k));list.appendChild(l);PARTS[k].li=l});

  /* ---- state ---- */
  let W=1,H=1,mob=false,sel=null,hover=null;
  const rot={y:-.55,x:.14},goal={y:-.55,x:.14},vel={y:0,x:0};let dist=4.4,distG=4.4,explode=0,explodeG=0;
  const tgt=new THREE.Vector3(),tgtG=new THREE.Vector3();
  function resize(){W=sec.clientWidth;H=sec.clientHeight;const wasMob=mob;mob=W<820;if(!sel&&mob!==wasMob){distG=mob?6.2:4.4}R.setSize(W,H,false);cam.aspect=W/H;cam.fov=mob?42:30;
    const off=mob?0:(sel?W*.14:-W*.14);cam.setViewOffset(W,H,off,mob?(sel?H*.2:-H*.12):0,W,H);cam.updateProjectionMatrix()}
  addEventListener('resize',resize);
  function focus(k){if(sel===k){unfocus();return}sel=k;const P=PARTS[k];
    // turn the model to the part's best angle, keeping the user's spin count
    const twoPi=Math.PI*2;let y=P.ry;y+=Math.round((goal.y-y)/twoPi)*twoPi;goal.y=y;goal.x=P.rx;distG=P.d*(mob?1.35:1);explodeG=P.ex||0;vel.y=vel.x=0;
    sec.classList.add('focus','moved');KEYS.forEach(q=>{PARTS[q].hot.classList.toggle('on',q===k);PARTS[q].li.classList.toggle('on',q===k)});
    $('#vpN').textContent=P.n;$('#vpK').textContent=P.k;$('#vpH').textContent=P.h;$('#vpP').textContent=P.p;$('#vpS').innerHTML=P.s.map(([b,s])=>`<div><b>${b}</b><span>${s}</span></div>`).join('');resize()}
  function unfocus(){sel=null;distG=mob?6.2:4.4;explodeG=0;goal.x=.14;sec.classList.remove('focus');KEYS.forEach(q=>{PARTS[q].hot.classList.remove('on');PARTS[q].li.classList.remove('on')});resize()}
  $('#vzX').addEventListener('click',unfocus);
  $('#vpNext').addEventListener('click',()=>focus(KEYS[(KEYS.indexOf(sel)+1)%KEYS.length]));
  $('#vpPrev').addEventListener('click',()=>focus(KEYS[(KEYS.indexOf(sel)+KEYS.length-1)%KEYS.length]));
  $('#vzReset').addEventListener('click',()=>{unfocus();goal.y=-.55;goal.x=.14;sec.classList.remove('moved')});
  addEventListener('keydown',e=>{if(curView!=='overlay')return;if(e.key==='Escape'&&sel)unfocus()});

  /* ---- drag to rotate, click to pick ---- */
  const ray=new THREE.Raycaster(),mp=new THREE.Vector2();let down=null,lastMove=0;
  function pick(e){const r=canvas.getBoundingClientRect();mp.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mp,cam);const h=ray.intersectObjects(pickables,false)[0];return h?h.object.userData.part:null}
  canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:performance.now(),moved:false,id:e.pointerId};vel.y=vel.x=0});
  addEventListener('pointermove',e=>{
    if(down&&e.pointerId===down.id){const dx=e.clientX-down.x,dy=e.clientY-down.y;
      if(!down.moved&&Math.hypot(dx,dy)>5){down.moved=true;canvas.classList.add('drag');try{canvas.setPointerCapture(e.pointerId)}catch(_){}}
      if(down.moved){if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx)*1.4&&!down.rot){down=null;canvas.classList.remove('drag');return}down.rot=1;
        const k=.008;goal.y+=dx*k;goal.x=clamp(goal.x+dy*k*.7,-.6,.9);vel.y=dx*k;vel.x=dy*k*.7;down.x=e.clientX;down.y=e.clientY;sec.classList.add('moved')}}
    else if(e.target===canvas&&e.pointerType!=='touch'){const p=pick(e);if(p!==hover){hover=p;canvas.classList.toggle('hot',!!p);KEYS.forEach(q=>PARTS[q].hot.classList.toggle('hot',q===p))}}});
  addEventListener('pointerup',e=>{if(!down||e.pointerId!==down.id)return;canvas.classList.remove('drag');
    if(!down.moved){const p=pick(e);if(p)focus(p);else if(sel)unfocus()}down=null});
  canvas.addEventListener('pointerleave',()=>{hover=null;canvas.classList.remove('hot');KEYS.forEach(q=>PARTS[q].hot.classList.remove('hot'))});
  canvas.style.touchAction='pan-y';

  /* ---- loop ---- */
  let running=false,visible=false,last=performance.now();const v3=new THREE.Vector3(),cen=new THREE.Vector3(),cdir=new THREE.Vector3();
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;POV.kick()}).observe(sec);
  POV.kick=()=>{if(curView==='overlay'&&visible&&!running){running=true;last=performance.now();resize();requestAnimationFrame(loop)}};
  function loop(now){
    if(curView!=='overlay'||!visible){running=false;return}
    const dt=Math.min(50,now-last);last=now;const T=now/1000;const f=Math.min(1,dt*.006);
    // inertia + idle spin
    if(!down){goal.y+=vel.y;goal.x=clamp(goal.x+vel.x,-.6,.9);vel.y*=.92;vel.x*=.9;if(!sel&&!sec.classList.contains('moved'))goal.y+=dt*.00012}
    rot.y+=(goal.y-rot.y)*Math.min(1,dt*.01);rot.x+=(goal.x-rot.x)*Math.min(1,dt*.01);
    G.rotation.y=rot.y;G.rotation.x=rot.x;G.position.y=Math.sin(T*.9)*.012;
    dist+=(distG-dist)*f;explode+=(explodeG-explode)*f;
    arms.forEach(a=>{a.rotation.y=a.userData.baseY+a.userData.sd*explode*.22;});clasps.forEach(c=>{const sd=c.userData.sd;c.position.x=sd*explode*.12;c.position.z=c.userData.baseZ-explode*.12;c.rotation.x=explode*-.25});
    G.updateMatrixWorld(true);
    // look at the selected part
    if(sel)tgtG.copy(PARTS[sel].a()).multiplyScalar(.85);else tgtG.set(0,-.02,0);tgt.lerp(tgtG,f);
    cam.position.set(tgt.x,tgt.y+dist*.12,tgt.z+dist);cam.lookAt(tgt);cam.updateMatrixWorld();
    // part effects
    const on=k=>sel===k?1:0;
    dM.opacity=.35+.65*on('screen');drawDisp(T);lensM.transmission=.5+.2*on('screen');
    coneM.opacity=.12*on('camera')*(.6+.4*Math.sin(T*4));led.material.color.setHex(on('camera')&&Math.sin(T*6)>0?0xff3020:0x331010);camRing.material.color.setHex(on('camera')?0x9fd4ff:0x3d6f9f);
    rips.forEach(o=>{const t=((T*.7+o.k/3)%1);o.r.scale.setScalar(1+t*1.6);o.r.material.opacity=on('audio')*(1-t)*.6});
    clasps.forEach(c=>c.userData.mics.forEach((m,q)=>m.material.color.setHex(on('audio')&&Math.sin(T*8+q)>-.2?0x8cc8ff:0x3a3f48)));
    const hl=hover||sel;glowMats.forEach((m,o)=>{const g=o.userData.part===hl?(o.userData.part===sel?.18:.12)*(.75+.25*Math.sin(T*3)):0;m.emissive.setRGB(g*.35,g*.7,g)});
    R.render(scene,cam);
    // hotspots follow their parts; dim the ones on the far side
    cdir.copy(cam.position).sub(G.position).normalize();
    KEYS.forEach(k=>{const P=PARTS[k];v3.copy(P.a());const face=cen.copy(v3).sub(G.position).normalize().dot(cdir);v3.project(cam);
      const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H;P.hot.style.transform=`translate(${(x-11).toFixed(1)}px,${(y-11).toFixed(1)}px)`;P.hot.classList.toggle('back',face<-.15&&sel!==k)});
    requestAnimationFrame(loop)}
})();

/* ================= VISOR OS: try them on ================= */
(function(){
  const vx=$('#vx');if(!vx)return;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),pad2=n=>String(n).padStart(2,'0');
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  /* ---------- the world behind the glass ---------- */
  const wc=$('#vxWorld'),wg=wc.getContext('2d');let WW=0,WH=0;
  const city=document.createElement('canvas'),cg=city.getContext('2d');
  function buildCity(w,h){city.width=w;city.height=h;let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const sky=cg.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#060a16');sky.addColorStop(.55,'#14213e');sky.addColorStop(.78,'#3a2a4a');sky.addColorStop(1,'#0a0c12');cg.fillStyle=sky;cg.fillRect(0,0,w,h);
    const hz=h*.62;
    const layer=(n,minH,maxH,col,lit,blur)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
      for(let x=-20;x<w;){const bw=w*(.03+r()*.07),bh=h*(minH+r()*(maxH-minH));g.fillStyle=col;g.fillRect(x,hz-bh,bw,bh+h);
        for(let y=hz-bh+6;y<hz+h*.3;y+=7)for(let xx=x+4;xx<x+bw-4;xx+=6)if(r()<lit){g.fillStyle=['#ffcf8a','#ffe2b0','#9fd0ff','#ffb070'][r()*4|0];g.globalAlpha=.55+r()*.45;g.fillRect(xx,y,3,3);g.globalAlpha=1}
        if(r()<.18){const nc=['#ff3f9a','#3fdcff','#ffb03c','#9a6dff'][r()*4|0];g.fillStyle=nc;g.shadowColor=nc;g.shadowBlur=14;g.fillRect(x+bw*.2,hz-bh+h*.05,bw*.6,5);g.shadowBlur=0}
        x+=bw+r()*w*.01}
      cg.save();cg.filter=`blur(${blur}px)`;cg.drawImage(c,0,0);cg.restore()};
    layer(0,.3,.55,'#0d1426',.08,3);layer(0,.18,.42,'#101828',.14,1.5);
    // street and wet road
    const road=cg.createLinearGradient(0,hz,0,h);road.addColorStop(0,'#141a28');road.addColorStop(1,'#05070b');cg.fillStyle=road;cg.fillRect(0,hz,w,h-hz);
    // bokeh
    for(let i=0;i<120;i++){const x=r()*w,y=hz-h*.25+r()*h*.55,rad=3+r()*16,c=['255,190,110','120,190,255','255,80,160','255,230,170'][r()*4|0];const gr=cg.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,`rgba(${c},${.35+r()*.3})`);gr.addColorStop(.7,`rgba(${c},.12)`);gr.addColorStop(1,`rgba(${c},0)`);cg.fillStyle=gr;cg.fillRect(x-rad,y-rad,rad*2,rad*2)}
    // reflections
    cg.save();cg.globalAlpha=.35;cg.translate(0,hz*2);cg.scale(1,-1);cg.filter='blur(6px)';cg.drawImage(city,0,hz-h*.4,w,h*.4,0,hz-h*.4,w,h*.4);cg.restore();
    // street lamps
    for(let i=0;i<6;i++){const x=w*(.08+i*.17),y=hz-h*.22;cg.fillStyle='#0a0c12';cg.fillRect(x,y,3,h*.4);const gr=cg.createRadialGradient(x,y,0,x,y,40);gr.addColorStop(0,'rgba(220,235,255,.55)');gr.addColorStop(1,'rgba(220,235,255,0)');cg.fillStyle=gr;cg.fillRect(x-40,y-40,80,80)}}
  /* One place, one plate. The world outside the lens is a single photograph of
     a wet alley in the Sprawl, so the picker that used to switch between
     environments has nothing to switch between. What replaced it is the thing
     a visor would actually let you change: how its optics read the scene.
     Each mode is a different pass over the same frame, which is also what a
     real sensor stack does rather than loading a different world. */
  const ENVS=[{k:'alley',t:'Sprawl',src:'bg/alley.webp',rain:1}];
  const OPTICS=[
    {k:'std', t:'Standard', d:'Visible light',      f:'none',                              tint:'rgba(4,6,12,.26)'},
    {k:'lowl',t:'Low light',d:'Gain +18 dB',        f:'brightness(1.9) saturate(.55) contrast(.92)', tint:'rgba(6,16,10,.22)'},
    {k:'ther',t:'Thermal',  d:'Far infrared',       f:'grayscale(1) contrast(2.1) brightness(1.25)', tint:'rgba(20,0,40,.30)', heat:1},
    {k:'dpth',t:'Depth',    d:'Structured light',   f:'grayscale(1) contrast(1.5) brightness(.9)',   tint:'rgba(0,30,60,.45)', grid:1}
  ];
  let env=0,envImg=null,vig=null,optic=0;
  const drops=Array.from({length:140},()=>[Math.random(),Math.random(),.5+Math.random()]);
  function setEnv(i){env=i;envImg=null;if(ENVS[i].src){const im=new Image();im.onload=()=>{envImg=im};im.src=ENVS[i].src}}
  function setOptic(i,quiet){optic=i;$$('#vxEnvs button').forEach((b,q)=>b.classList.toggle('on',q===i));
    vx.setAttribute('data-optic',OPTICS[i].k);
    const r=$('#vxOpticR');if(r)r.textContent=OPTICS[i].t.toUpperCase();
    /* announced on a change, silent on the first pass: nobody needs to be told
       the optics are set to Standard the moment they put the visor on */
    if(!quiet&&typeof toast==='function')toast('cam',OPTICS[i].t,OPTICS[i].d);}
  $('#vxEnvs').innerHTML=OPTICS.map(o=>`<button><b>${esc(o.t)}</b><span>${esc(o.d)}</span></button>`).join('');
  $$('#vxEnvs button').forEach((b,i)=>b.addEventListener('click',()=>setOptic(i)));
  setEnv(0);setOptic(0,true);
  let hx=0,hy=0,hxG=0,hyG=0;
  vx.addEventListener('pointermove',e=>{const r=vx.getBoundingClientRect();hxG=(e.clientX-r.left)/r.width-.5;hyG=(e.clientY-r.top)/r.height-.5});
  function drawWorld(T,dt){const w=wc.clientWidth,h=wc.clientHeight;if(w!==WW||h!==WH){WW=w;WH=h;const d=Math.min(1.5,devicePixelRatio||1);wc.width=w*d;wc.height=h*d;buildCity(wc.width,wc.height)}
    hx+=(hxG-hx)*.05;hy+=(hyG-hy)*.05;const ox=-hx*wc.width*.04,oy=-hy*wc.height*.03;
    if(envImg){const s=Math.max(wc.width/envImg.width,wc.height/envImg.height)*1.06;const iw=envImg.width*s,ih=envImg.height*s;
      const O=OPTICS[optic];
      wg.save();wg.filter=O.f;wg.drawImage(envImg,(wc.width-iw)/2+ox,(wc.height-ih)/2+oy,iw,ih);wg.restore();
      /* thermal reads heat, not light: the bright neon goes cold and what is
         left of the frame is pushed through a two-point ramp */
      if(O.heat){wg.save();wg.globalCompositeOperation='color';
        const g2=wg.createLinearGradient(0,0,0,wc.height);g2.addColorStop(0,'#2a0a5a');g2.addColorStop(.5,'#b81b4a');g2.addColorStop(1,'#ff9a1f');
        wg.fillStyle=g2;wg.fillRect(0,0,wc.width,wc.height);wg.restore()}
      /* depth draws the scanning grid the structured-light pass would cast */
      if(O.grid){wg.save();wg.globalCompositeOperation='screen';wg.strokeStyle='rgba(90,190,255,.16)';wg.lineWidth=1;wg.beginPath();
        const st=Math.max(18,wc.height/26);
        for(let y=(T*34)%st;y<wc.height;y+=st){wg.moveTo(0,y);wg.lineTo(wc.width,y)}
        for(let x=0;x<wc.width;x+=st){wg.moveTo(x,0);wg.lineTo(x,wc.height)}
        wg.stroke();wg.restore()}
      wg.fillStyle=O.tint;wg.fillRect(0,0,wc.width,wc.height);if(!vig||vig.w!==wc.width||vig.h!==wc.height){vig=wg.createRadialGradient(wc.width/2,wc.height*.45,wc.height*.25,wc.width/2,wc.height*.5,Math.max(wc.width,wc.height)*.75);vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(0,0,0,.55)');vig.w=wc.width;vig.h=wc.height}wg.fillStyle=vig;wg.fillRect(0,0,wc.width,wc.height)}
    else wg.drawImage(city,ox-wc.width*.02,oy-wc.height*.02,wc.width*1.04,wc.height*1.04);
    if(!envImg||ENVS[env].rain){
      wg.strokeStyle='rgba(180,200,230,.25)';wg.lineWidth=1;wg.beginPath();drops.forEach(d=>{d[1]+=dt*.0006*d[2];if(d[1]>1){d[1]=0;d[0]=Math.random()}const x=d[0]*wc.width,y=d[1]*wc.height;wg.moveTo(x,y);wg.lineTo(x-2,y+14*d[2])});wg.stroke()}}

  /* ---------- icons ---------- */
  const IC={nav:'<path d="M12 2l7 19-7-4-7 4z"/>',tr:'<path d="M4 5h8M8 3v2m3 0c-1 5-4 8-7 9m3-5c1 2 3 4 6 5"/><path d="M13 21l4-10 4 10m-6.5-3h5"/>',msg:'<path d="M4 5h16v11H9l-5 4z"/>',cam:'<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l2-3h4l2 3"/>',
    music:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',health:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',weather:'<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>'};
  IC.bowl='<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>';IC.cup='<path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2"/>';IC.pin='<path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>';IC.home='<path d="M3 11l9-7 9 7v9H3z"/>';IC.search='<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>';IC.play='<path d="M7 4l13 8-13 8z"/>';
  const svg=k=>`<svg viewBox="0 0 24 24">${IC[k]||IC.bell}</svg>`;
  /* ---------- apps ---------- */
  const PLACES=[
    ['Halcyon Noodle Bar','Food','Halcyon St',340,4.8,'Open · 6 min wait',[255,150,70]],['Orbit Coffee','Coffee','Mercer Ave',620,4.6,'Open until 22:00',[255,190,120]],
    ['Massa Fresca','Food','Market Row',480,4.7,'Open 24h',[255,80,150]],['Lumen Kiosk','Food','Halcyon St',120,4.1,'Open · 20% off soda',[110,255,180]],
    ['Ascent Tower','Landmark','Sector 4',1800,4.9,'Sky deck open',[120,170,255]],['Nimbus Sky Lane 3','Transit','Pier 9',900,4.3,'Next car 4 min',[150,180,255]],
    ['Bus 14 · Mercer','Transit','Mercer Ave',210,3.9,'Arrives in 3 min',[140,200,255]],['Kessler Showroom','Shopping','Fifth Ring',1300,4.4,'Open until 20:00',[255,84,70]],
    ['Dreamwell Lounge','Nightlife','Lower Sprawl',2100,4.5,'Opens 19:00',[200,120,255]],['Static Bar','Nightlife','Market Row',760,4.2,'Live set 21:00',[255,110,200]],
    ['Aurelia Pharmacy','Health','Halcyon St',290,4.6,'Open 24h',[120,230,255]],['Maya\'s Studio','Friends','Mercer Ave',1100,5,'Opening Saturday',[255,200,140]],
    ['Skillshop','Shopping','Sector 4',1500,4.0,'Uploads from 4 min',[255,214,90]],['Home · Block 41','Home','Heights',2600,0,'14 min walk',[180,200,230]]];
  const CATS=['All','Food','Coffee','Transit','Nightlife','Shopping','Health'];
  const RECS=[[2,'Because you liked Halcyon'],[1,'Jonas is meeting you here'],[11,'Maya invited you'],[4,'Clear skies at the deck'],[8,'Trending tonight']];
  const DEST=PLACES.map(p=>[p[0],p[2]+' · '+fmtD(p[3]),p[3]]);
  function fmtD(m){return m<1000?m+' m':(m/1000).toFixed(1)+' km'}
  const thumb=(c,k,big)=>`<span class="vw-th${big?' big':''}" style="background:linear-gradient(135deg,rgba(${c},.95),rgba(${c.map(v=>v*.35)},.9))">${svg(k)}</span>`;
  const CATIC={Food:'bowl',Coffee:'cup',Transit:'nav',Nightlife:'music',Shopping:'tag',Health:'health',Landmark:'pin',Friends:'msg',Home:'home'};
  const CHATS={Jonas:[['Running 10 late. Grab a table outside?',0]],Maya:[['Did you see the studio? 👀',0],['Sending the address',0]],Mum:[['Call me when you can',0]]};
  const REPLIES={Jonas:['Perfect, see you soon.','Got us the corner table.','Orbit is packed, heads up.'],Maya:['Okay you HAVE to come Saturday.','Pinned it to your map.'],Mum:['Love you. Eat something.','Your father says hi.']};
  let route=null,playing=true,track=0;
  const TRACKS=[['Neon Rain','Halcyon Drive',214,[90,140,255]],['Link State','Kessler & Vo',187,[255,90,170]],['Sky Lanes','Nimbus FM',241,[110,220,255]],['Undercity','Sable',203,[255,140,60]],
    ['Glass Hours','Mira Okafor',226,[200,150,255]],['Signal Drift','Static Bar Live',198,[120,255,190]],['Heights at 3AM','Lune',252,[255,200,120]],['Ferry to Pier 9','The Wakes',176,[150,180,255]],
    ['Afterglow','Halcyon Drive',233,[255,110,110]],['Clean Room','Kessler & Vo',205,[180,220,255]],['Copper Sky','Nimbus FM',219,[255,170,90]],['Low Battery','Sable',181,[140,255,140]]];
  const MIXES=[['Morning commute',[0,2,7,5],[90,140,255]],['Rain on glass',[0,4,6,11],[110,160,210]],['Undercity nights',[3,1,5,9],[255,90,140]],['Focus · no lyrics',[9,10,4,2],[120,230,200]],['Jonas shared',[1,8,6,3],[255,180,90]]];
  const GENRES=[['Synthwave',[255,90,170]],['Ambient',[110,200,255]],['Club',[200,120,255]],['Lo-fi',[255,190,120]],['City pop',[255,140,140]],['Score',[150,180,255]]];
  let queue=[0,1,2,3,4,5,6,7,8,9,10,11],tpos=40;
  const unread={msg:3};
  const APPS={
    nav:{t:'Navigate',w:370,r:(st)=>{
      if(route)return `<div class="lbl">Route to</div><div style="font-size:16px;margin-bottom:8px">${esc(route.n)}</div><div class="vw-big" data-live="dist">${fmtD(Math.round(route.left))}</div><div style="margin:6px 0 4px;color:rgba(234,244,255,.7)" data-live="eta">${Math.max(1,Math.round(route.left/80))} min walk · follow the path on the road</div>
        <div class="vw-steps">${['Head north on '+route.st,'Turn right at the Lumen kiosk','Cross at the sky-lane pylon','Arrive at '+route.n].map((t,i)=>`<div class="${i===0?'on':''}"><i></i>${esc(t)}</div>`).join('')}</div><button class="vw-btn" data-act="endroute">End route</button>`;
      st.cat=st.cat||'All';st.q=st.q||'';const q=st.q.toLowerCase();
      const list=PLACES.map((p,i)=>[p,i]).filter(([p])=>(st.cat==='All'||p[1]===st.cat)&&(!q||(p[0]+' '+p[1]+' '+p[2]).toLowerCase().includes(q))).sort((a,b)=>a[0][3]-b[0][3]);
      return `<label class="vw-search">${svg('search')}<input data-in="navq" placeholder="Search places, food, transit" value="${esc(st.q)}"></label>
        <div class="vw-chips vw-hs" data-lenis-prevent>${CATS.map(c=>`<button class="vw-chip${st.cat===c?' on':''}" data-act="cat" data-c="${c}">${c}</button>`).join('')}</div>
        <div class="vw-scroll" data-lenis-prevent>
        ${!q&&st.cat==='All'?`<div class="lbl vw-sec">Recommended for you</div><div class="vw-hs vw-cards" data-lenis-prevent>${RECS.map(([i,why])=>{const p=PLACES[i];return `<button class="vw-card" data-act="go" data-i="${i}">${thumb(p[6],CATIC[p[1]]||'pin',1)}<b>${esc(p[0])}</b><small>${esc(why)}</small><em>${fmtD(p[3])}${p[4]?' · '+p[4]+' ★':''}</em></button>`}).join('')}</div>`:''}
        <div class="lbl vw-sec">${q?'Results':st.cat==='All'?'Nearby':st.cat} · ${list.length}</div>
        ${list.length?list.map(([p,i])=>`<button class="vw-row" data-act="go" data-i="${i}">${thumb(p[6],CATIC[p[1]]||'pin')}<span class="vw-rt">${esc(p[0])}<br><small>${esc(p[2])} · ${esc(p[5])}</small></span><span class="vw-rd">${fmtD(p[3])}${p[4]?`<small>${p[4]} ★</small>`:''}</span></button>`).join(''):'<div class="vw-empty">Nothing nearby matches. Try "coffee" or "bar".</div>'}
        </div>`}},
    tr:{t:'Translate',w:340,r:()=>`<div class="lbl">Live · PT → EN</div><div class="vw-sub"><em>Vendor</em>"Duas tigelas restantes, quer uma?"<br><b>"Two bowls left, want one?"</b></div><div class="vw-sub"><em>Sign</em>MASSA FRESCA 24H<br><b>Fresh noodles · open 24h</b></div><div class="vw-btns"><button class="vw-btn" data-act="scan">Scan what I'm looking at</button></div>`},
    msg:{t:'Messages',w:340,r:(st)=>{const c=st.chat;if(!c)return `<div class="lbl">Threads</div>${Object.keys(CHATS).map(n=>`<button class="vw-row" data-act="chat" data-n="${n}"><span>${n}<br><small>${esc(CHATS[n][CHATS[n].length-1][0])}</small></span>${CHATS[n].some(m=>!m[1]&&!m.read)?'<span class="dot"></span>':''}</button>`).join('')}`;
      CHATS[c].forEach(m=>m.read=1);return `<button class="vw-btn" data-act="back" style="margin-bottom:10px">← ${esc(c)}</button><div class="vw-msgs">${CHATS[c].map(m=>`<div class="vw-m${m[1]?' me':''}">${esc(m[0])}</div>`).join('')}${st.typing?'<div class="vw-m typing">typing…</div>':''}</div>
        <div class="vw-btns" style="margin:0 0 8px">${['On my way','Sounds good','Call me'].map(q=>`<button class="vw-btn" data-act="quick">${q}</button>`).join('')}</div><form class="vw-in" data-act="send"><input placeholder="Say or type a reply"><button class="vw-btn">Send</button></form>`}},
    cam:{t:'Camera',w:260,r:()=>`<div style="color:rgba(234,244,255,.75)">The viewfinder is your whole view. Tap the shutter, or say "take a photo".</div><div class="vw-btns"><button class="vw-btn" data-act="shoot">Capture</button><button class="vw-btn" data-act="mode">Switch mode</button></div><div class="lbl" style="margin-top:12px">The red light is on for everyone around you.</div>`},
    music:{t:'Music',w:370,r:(st)=>{const tr=TRACKS[track];st.q=st.q||'';const q=st.q.toLowerCase();
      const res=TRACKS.map((t,i)=>[t,i]).filter(([t])=>!q||(t[0]+' '+t[1]).toLowerCase().includes(q));
      return `<div class="vw-np">${thumb(tr[3],'music',1)}<div class="vw-npt"><div class="lbl">Bone conduction · L + R</div><b>${esc(tr[0])}</b><small>${esc(tr[1])}</small></div></div>
        <div class="vw-eq">${'<i></i>'.repeat(24)}</div><div class="vw-prog"><i data-live="prog"></i></div>
        <div class="vw-btns" style="justify-content:center;margin:6px 0 12px"><button class="vw-btn" data-act="prev">⏮</button><button class="vw-btn on" data-act="play">${playing?'Pause':'Play'}</button><button class="vw-btn" data-act="next">⏭</button></div>
        <label class="vw-search">${svg('search')}<input data-in="musq" placeholder="Search songs and artists" value="${esc(st.q)}"></label>
        <div class="vw-scroll" data-lenis-prevent>
        ${q?`<div class="lbl vw-sec">Results · ${res.length}</div>`:`<div class="lbl vw-sec">Made for you</div><div class="vw-hs vw-cards" data-lenis-prevent>${MIXES.map((m,i)=>`<button class="vw-card" data-act="mix" data-i="${i}">${thumb(m[2],'music',1)}<b>${esc(m[0])}</b><small>${m[1].length} songs · ${esc(TRACKS[m[1][0]][1])}</small></button>`).join('')}</div>
        <div class="lbl vw-sec">Browse</div><div class="vw-hs vw-chips" data-lenis-prevent>${GENRES.map(g=>`<button class="vw-genre" style="background:linear-gradient(135deg,rgba(${g[1]},.55),rgba(${g[1].map(v=>v*.3)},.5))" data-act="genre" data-g="${g[0]}">${g[0]}</button>`).join('')}</div>
        <div class="lbl vw-sec">Up next</div>`}
        ${(q?res:queue.map(i=>[TRACKS[i],i])).map(([t,i])=>`<button class="vw-row vw-trk${i===track?' cur':''}" data-act="pick" data-i="${i}">${thumb(t[3],i===track&&playing?'music':'play')}<span class="vw-rt">${esc(t[0])}<br><small>${esc(t[1])}</small></span><span class="vw-rd">${Math.floor(t[2]/60)}:${pad2(t[2]%60)}</span></button>`).join('')||'<div class="vw-empty">No songs match.</div>'}
        </div>`}},
    health:{t:'Health',w:300,r:()=>`<div class="lbl">From the clasp sensors</div><div class="vw-hr"><div><div class="vw-big" data-live="hr">72</div><small>bpm</small></div><svg viewBox="0 0 120 40"><polyline data-live="ecg" fill="none" stroke="#ff5a4a" stroke-width="1.5" points=""/></svg></div><div class="vw-row"><span>Steps</span><b>4,218</b></div><div class="vw-row"><span>Posture</span><b>Head down 22%</b></div><div class="vw-row"><span>Screen time</span><b>1 h 12 m</b></div>`},
    weather:{t:'Weather',w:280,r:()=>`<div class="vw-big">14°</div><div style="margin:6px 0 12px">Light rain from 10:20</div>${[['11:00','13°','Rain'],['13:00','15°','Clouds'],['16:00','16°','Clear']].map(r=>`<div class="vw-row"><span>${r[0]}</span><span>${r[2]}</span><b>${r[1]}</b></div>`).join('')}`},
    calendar:{t:'Today',w:300,r:()=>`${[['08:30','Coffee · Jonas','Orbit, Halcyon St'],['12:30','Market run','Sector 4'],['18:00','Maya\'s studio','Mercer Ave']].map(r=>`<div class="vw-row"><span>${r[1]}<br><small>${r[2]}</small></span><b>${r[0]}</b></div>`).join('')}`}};
  const DOCK=['nav','tr','msg','cam','music','health'];
  $('#vxDock').innerHTML=DOCK.map(k=>`<button class="vx-app" data-app="${k}">${svg(k)}<em>${APPS[k].t}</em>${unread[k]?`<span class="bdg">${unread[k]}</span>`:''}</button>`).join('');
  $$('#vxDock .vx-app').forEach(b=>b.addEventListener('click',()=>toggleApp(b.dataset.app)));
  $$('.vx-wg').forEach(b=>b.addEventListener('click',()=>openApp(b.dataset.open)));

  /* ---------- windows ---------- */
  const wins={};let zTop=10,spawn=0;
  const SLOTS=[.5,.18,.82];const narrow=()=>vx.clientWidth<820;
  function layout(){const r=vx.getBoundingClientRect();const open=Object.values(wins).sort((a,b)=>a.order-b.order);const n=open.length;
    const pos=n===1?[.5]:n===2?[.3,.7]:[.18,.5,.82];
    open.forEach((w,i)=>{if(w.moved)return;const ww=w.el.offsetWidth||340;w.el.style.left=clamp(r.width*pos[Math.min(i,pos.length-1)]-ww/2,16,r.width-ww-16)+'px';w.el.style.top=Math.max(70,r.height*.16)+'px'})}
  let order=0;
  function openApp(k){if(!APPS[k])return;if(wins[k]){front(wins[k].el);return}
    if(narrow())Object.keys(wins).forEach(closeApp);
    const keys=Object.keys(wins);if(keys.length>=3){const old=keys.map(q=>wins[q]).sort((a,b)=>a.order-b.order)[0];closeApp(old.k)}
    const A=APPS[k],el=document.createElement('div');el.className='vw glass';el.dataset.k=k;const r0=vx.getBoundingClientRect();el.style.cssText=`width:${A.w}px;left:${r0.width/2-A.w/2}px;top:${Math.max(70,r0.height*.16)}px`;
    el.innerHTML=`<div class="vw-h">${svg(k)}<b>${A.t}</b><button aria-label="Close">×</button></div><div class="vw-b"></div>`;$('#vxWins').appendChild(el);
    const st={el,k,state:{},order:order++};wins[k]=st;render(k);front(el);
    el.querySelector('.vw-h button').addEventListener('click',e=>{e.stopPropagation();closeApp(k)});el.addEventListener('pointerdown',()=>front(el));drag(el);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&b.tagName!=='FORM')act(k,b.dataset.act,b)});
    el.addEventListener('input',e=>{const t=e.target;if(t.dataset.in==='navq'||t.dataset.in==='musq'){st.state.q=t.value;if(t.dataset.in==='navq')st.state.cat='All';rerender(k)}});
    el.addEventListener('wheel',e=>{const hs=e.target.closest('.vw-hs');if(hs&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){hs.scrollLeft+=e.deltaY;e.preventDefault()}e.stopPropagation()},{passive:false});
    el.addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input');if(i.value.trim())sendMsg(st.state.chat,i.value.trim());});
    if(k==='cam'){vx.classList.add('camui','camon')}if(k==='msg'){unread.msg=0;badge()}
    sync();requestAnimationFrame(layout)}
  function closeApp(k){const w=wins[k];if(!w)return;w.el.classList.add('closing');setTimeout(()=>w.el.remove(),250);delete wins[k];requestAnimationFrame(layout);if(k==='cam'){vx.classList.remove('camui');if(!camVid)vx.classList.remove('camon')}sync()}
  function toggleApp(k){wins[k]?closeApp(k):openApp(k)}
  function render(k){const w=wins[k];if(w)w.el.querySelector('.vw-b').innerHTML=APPS[k].r(w.state)}
  function front(el){el.style.zIndex=++zTop}
  function sync(){vx.classList.toggle('busy',Object.keys(wins).length>0);$$('#vxDock .vx-app').forEach(b=>b.classList.toggle('open',!!wins[b.dataset.app]))}
  function badge(){$$('#vxDock .vx-app').forEach(b=>{const n=unread[b.dataset.app];let e=b.querySelector('.bdg');if(n){if(!e){e=document.createElement('span');e.className='bdg';b.appendChild(e)}e.textContent=n}else if(e)e.remove()})}
  function drag(el){const h=el.querySelector('.vw-h');let d=null;h.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;d={x:e.clientX-el.offsetLeft,y:e.clientY-el.offsetTop};el.classList.add('drag');const w=Object.values(wins).find(q=>q.el===el);if(w)w.moved=1;h.setPointerCapture(e.pointerId)});
    h.addEventListener('pointermove',e=>{if(!d)return;const r=vx.getBoundingClientRect();el.style.left=clamp(e.clientX-d.x,0,r.width-el.offsetWidth)+'px';el.style.top=clamp(e.clientY-d.y,50,r.height-60)+'px'});h.addEventListener('pointerup',()=>{d=null;el.classList.remove('drag')})}
  function act(k,a,b){const st=wins[k]&&wins[k].state;
    if(a==='go'){const p=PLACES[+b.dataset.i];startRoute([p[0],p[2],p[3]])}
    if(a==='cat'){st.cat=b.dataset.c;rerender(k)}
    if(a==='pick'){track=+b.dataset.i;tpos=0;playing=true;rerender(k)}
    if(a==='mix'){const m=MIXES[+b.dataset.i];queue=m[1].concat(TRACKS.map((_,i)=>i).filter(i=>!m[1].includes(i)));track=m[1][0];tpos=0;playing=true;rerender(k);assist(`Playing <b>${esc(m[0])}</b>.`)}
    if(a==='genre'){st.q='';const g=b.dataset.g;assist(`Shuffling <b>${esc(g)}</b>.`);track=(Math.random()*TRACKS.length)|0;tpos=0;playing=true;rerender(k)}
    if(a==='endroute'){route=null;vx.classList.remove('nav');$('#vxAR').innerHTML='';render('nav')}
    if(a==='scan')scan();
    if(a==='chat'){st.chat=b.dataset.n;render(k);scrollMsgs()}
    if(a==='back'){st.chat=null;render(k)}
    if(a==='quick')sendMsg(st.chat,b.textContent);
    if(a==='shoot')shoot();if(a==='mode')toggleMode();
    if(a==='play'){playing=!playing;rerender('music')}if(a==='next'){nextTrack(1)}if(a==='prev'){nextTrack(-1)}}
  function nextTrack(d){const qi=queue.indexOf(track);track=queue[(qi+d+queue.length)%queue.length];tpos=0;rerender('music')}
  // re-render but keep scroll positions + input focus
  function rerender(k){const w=wins[k];if(!w)return;const sc=w.el.querySelector('.vw-scroll'),y=sc?sc.scrollTop:0;const hs=[...w.el.querySelectorAll('.vw-hs')].map(e=>e.scrollLeft);
    const ae=document.activeElement,inKey=ae&&ae.dataset&&ae.dataset.in,cp=inKey?ae.selectionStart:0;render(k);
    const sc2=w.el.querySelector('.vw-scroll');if(sc2)sc2.scrollTop=y;w.el.querySelectorAll('.vw-hs').forEach((e,i)=>e.scrollLeft=hs[i]||0);
    if(inKey){const ni=w.el.querySelector(`[data-in="${inKey}"]`);if(ni){ni.focus();ni.setSelectionRange(cp,cp)}}}
  function scrollMsgs(){const m=wins.msg&&wins.msg.el.querySelector('.vw-msgs');if(m)m.scrollTop=m.scrollHeight}
  function sendMsg(n,t){if(!n)return;CHATS[n].push([t,1]);const st=wins.msg.state;render('msg');scrollMsgs();
    setTimeout(()=>{st.typing=1;if(wins.msg&&st.chat===n){render('msg');scrollMsgs()}},700);
    setTimeout(()=>{st.typing=0;const rs=REPLIES[n];CHATS[n].push([rs[Math.random()*rs.length|0],0]);if(wins.msg&&st.chat===n){render('msg');scrollMsgs()}else toast('msg',n,CHATS[n][CHATS[n].length-1][0])},2200)}
  addEventListener('resize',()=>requestAnimationFrame(()=>{layout();if(route)pathGeom()}));
  /* ---------- AR: route chevrons, scan pins ---------- */
  function startRoute(d){route={n:d[0],st:(d[1]||'Halcyon St').split(' · ')[0],left:d[2],total:d[2]};vx.classList.add('nav');
    $('#vxAR').innerHTML=`<svg class="vx-path" id="vxPath" viewBox="0 0 1000 1000" preserveAspectRatio="none"><defs><linearGradient id="vxpg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8cc8ff" stop-opacity=".55"/><stop offset=".7" stop-color="#8cc8ff" stop-opacity=".18"/><stop offset="1" stop-color="#8cc8ff" stop-opacity="0"/></linearGradient></defs><polygon id="vxRib" fill="url(#vxpg)"/><polyline id="vxEdgeL" fill="none" stroke="#bfe3ff" stroke-opacity=".55" stroke-width="2"/><polyline id="vxEdgeR" fill="none" stroke="#bfe3ff" stroke-opacity=".55" stroke-width="2"/><g id="vxChevs"></g></svg>
      <div class="vx-pin glass" id="vxPinD"><b>${esc(d[0])}</b><span data-live="pin">${fmtD(d[2])} · turn right</span></div><div class="vx-turn" id="vxTurn">↱</div>`;
    pathGeom();render('nav');assist(`Route set to <b>${esc(d[0])}</b>. Follow the path on the road.`)}
  // ground path in screen space: from your feet, curving right to the turn near the horizon
  let PTS=[];
  function bez(t,a,b,c,d){const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d}
  function pathGeom(){const W=vx.clientWidth,H=vx.clientHeight;const hz=.62;PTS=[];const N=40;
    for(let i=0;i<=N;i++){const t=i/N;const x=bez(t,.5,.5,.53,.66),y=bez(t,1.04,.84,hz+.07,hz+.035);
      // depth: perspective width shrinks toward horizon
      const depth=(y-hz)/(1.04-hz);const w=.004+.17*Math.pow(clamp(depth,0,1),1.15);PTS.push({x,y,w,t})}
    const L=[],Rr=[];for(let i=0;i<PTS.length;i++){const p=PTS[i],q=PTS[Math.min(i+1,PTS.length-1)],o=PTS[Math.max(i-1,0)];let dx=q.x-o.x,dy=q.y-o.y;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const nx=-dy,ny=dx;
      L.push([(p.x+nx*p.w)*1000,(p.y+ny*p.w*.35)*1000]);Rr.push([(p.x-nx*p.w)*1000,(p.y-ny*p.w*.35)*1000]);p.dx=dx;p.dy=dy}
    const f=a=>a.map(v=>v[0].toFixed(1)+','+v[1].toFixed(1)).join(' ');
    $('#vxRib').setAttribute('points',f(L.concat(Rr.slice().reverse())));$('#vxEdgeL').setAttribute('points',f(L));$('#vxEdgeR').setAttribute('points',f(Rr));
    const e=PTS[PTS.length-1];const pin=$('#vxPinD');pin.style.left=(e.x*100)+'%';pin.style.top=((e.y-.06)*100)+'%';const tn=$('#vxTurn');tn.style.left=(e.x*100)+'%';tn.style.top=((e.y-.015)*100)+'%'}
  function drawChevs(T){const g=$('#vxChevs');if(!g||!PTS.length)return;let h='';const n=9;
    for(let i=0;i<n;i++){const t=((i/n)+(T*.18))%1;const k=Math.min(PTS.length-1,Math.floor(t*(PTS.length-1)));const p=PTS[k];if(p.y<.6)continue;
      const s=p.w*1000*.55,a=Math.atan2(p.dy*.35,p.dx);const op=Math.min(1,t*6)*Math.min(1,(1-t)*4);
      // chevron lying flat on the road: squash vertically by depth
      const cx=p.x*1000,cy=p.y*1000,sq=.35+.15*(p.w/.17);
      const pts=[[-.55,-.25],[0,-.75],[.55,-.25]].map(([u,v])=>{const X=u*s,Y=v*s*sq;return [cx+X*Math.cos(a)-Y*Math.sin(a)*0,cy+Y]});
      h+=`<polyline points="${pts.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="none" stroke="#dff0ff" stroke-opacity="${(op*.95).toFixed(2)}" stroke-width="${Math.max(1.5,s*.12).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`}
    g.innerHTML=h}
  function scan(){const ar=$('#vxAR');const s=document.createElement('div');s.className='vx-scan';ar.appendChild(s);setTimeout(()=>s.remove(),1300);
    setTimeout(()=>{const pins=[['Halcyon Noodle Bar','4.8 ★ · 6 min wait',30,46],['LUMEN SODA','Ad · tap to hide',68,34],['Bus 14','Arrives in 3 min',78,58]];
      pins.forEach(([b,t,x,y],i)=>setTimeout(()=>{const p=document.createElement('div');p.className='vx-pin glass';p.style.left=x+'%';p.style.top=y+'%';p.innerHTML=`<b>${b}</b><span>${t}</span>`;ar.appendChild(p);setTimeout(()=>{p.style.transition='opacity .5s';p.style.opacity=0;setTimeout(()=>p.remove(),500)},6000)},i*180))},900)}
  /* ---------- camera ---------- */
  let camVid=false,vidT=0;
  function toggleMode(){camVid=!camVid;$('#vxMode').textContent=camVid?'Video':'Photo';$('#vxShut').classList.toggle('vid',camVid);if(!camVid){$('#vxRT').textContent='';vidT=0}}
  function shoot(){if(!cc.cam){assist('Camera is switched off in the control centre.');return}
    if(camVid){vidT=vidT?0:performance.now();if(!vidT)$('#vxRT').textContent='';return}
    const f=$('#vxFlash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');
    const c=document.createElement('canvas');c.width=160;c.height=160;c.getContext('2d').drawImage(wc,(wc.width-wc.height)/2,0,wc.height,wc.height,0,0,160,160);
    const im=new Image();im.src=c.toDataURL('image/jpeg',.7);const roll=$('#vxRoll');roll.prepend(im);while(roll.children.length>1)roll.lastChild.remove();toast('cam','Saved','Photo added to your roll')}
  $('#vxShut').addEventListener('click',shoot);$('#vxMode').addEventListener('click',toggleMode);
  /* ---------- control centre ---------- */
  const cc={link:1,focus:0,cam:1,ads:0};
  $('#vxCCb').addEventListener('click',e=>{e.stopPropagation();vx.classList.toggle('ccon')});
  vx.addEventListener('pointerdown',e=>{if(vx.classList.contains('ccon')&&!e.target.closest('.vx-cc,#vxCCb'))vx.classList.remove('ccon')});
  const LBL={link:['Connected','Offline'],focus:['On','Off'],cam:['Allowed','Off'],ads:['On','Off']};
  $$('.vx-tg').forEach(b=>b.addEventListener('click',()=>{const t=b.dataset.t;cc[t]=cc[t]?0:1;b.classList.toggle('on',!!cc[t]);b.querySelector('span').textContent=LBL[t][cc[t]?0:1];
    if(t==='cam'&&!cc.cam){closeApp('cam')}if(t==='focus')assist(cc.focus?'Focus on. Only Jonas and Maya can reach you.':'Focus off.')}));
  const tintR=$('#vxTintR'),briR=$('#vxBriR'),volR=$('#vxVolR');
  const applyTint=()=>{const v=+tintR.value;$('#vxTintV').textContent=v+'%';$('#vxTint').style.background=`rgba(4,16,40,${.05+v/100*.85})`};
  const applyBri=()=>{const v=+briR.value;$('#vxBriV').textContent=v+'%';vx.style.setProperty('--bri',v/100)};
  tintR.addEventListener('input',applyTint);briR.addEventListener('input',applyBri);volR.addEventListener('input',()=>$('#vxVolV').textContent=volR.value+'%');applyTint();applyBri();
  /* ---------- notifications ---------- */
  function toast(ic,b,t,open,ad){if(cc.focus&&ad)return;if(ad&&cc.ads)return;const el=document.createElement('div');el.className='vt glass'+(ad?' ad':'');el.innerHTML=`${svg(ic)}<div><b>${esc(b)}</b><span>${esc(t)}</span></div>`;
    el.addEventListener('click',()=>{if(open)open();el.classList.add('out');setTimeout(()=>el.remove(),300)});$('#vxToasts').prepend(el);
    setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),300)},6500);const all=$('#vxToasts').children;while(all.length>3)all[all.length-1].remove()}
  const FEED=[()=>{CHATS.Maya.push(['Studio opening is Saturday!',0]);unread.msg=(unread.msg||0)+1;badge();toast('msg','Maya','Studio opening is Saturday!',()=>{openApp('msg');wins.msg.state.chat='Maya';render('msg')})},
    ()=>toast('tag','LUMEN SODA','20% off at the kiosk ahead. Glance to buy.',null,1),()=>toast('weather','Rain in 10 min','Your route has cover on Halcyon St',()=>openApp('weather')),
    ()=>toast('calendar','Coffee · Jonas','In 15 min · 6 min walk',()=>openApp('calendar')),()=>toast('tag','DREAMWELL','Live any life. First trip free.',null,1)];
  let feedI=0,feedT=0;
  /* ---------- assistant / voice ---------- */
  let asT=0;function assist(html){const a=$('#vxAssist');a.innerHTML=html;a.classList.add('on');clearTimeout(asT);asT=setTimeout(()=>a.classList.remove('on'),4200)}
  function command(q){q=q.toLowerCase().trim();if(!q)return;
    const d=DEST.find(x=>q.includes(x[0].split(' ')[0].toLowerCase()));
    if(/navigat|route|take me|directions|go to/.test(q)){if(d){openApp('nav');startRoute(d)}else{openApp('nav');assist('Where to? Pick a place on the list.')}return}
    if(/translat|what does|scan/.test(q)){openApp('tr');scan();assist('Scanning what you\'re looking at…');return}
    if(/photo|picture|capture|shoot/.test(q)){openApp('cam');setTimeout(shoot,500);return}
    if(/message|text|reply|tell/.test(q)){const n=Object.keys(CHATS).find(n=>q.includes(n.toLowerCase()));openApp('msg');if(n){wins.msg.state.chat=n;render('msg')}assist(n?`Opening your thread with <b>${n}</b>.`:'Who should I message?');return}
    if(/music|play|song/.test(q)){openApp('music');playing=true;rerender('music');assist(`Playing <b>${TRACKS[track][0]}</b> through the clasps.`);return}
    if(/heart|health|steps/.test(q)){openApp('health');return}
    if(/weather|rain/.test(q)){openApp('weather');return}
    const tm=q.match(/tint\s*(\d+)/);if(tm||/darker|tint/.test(q)){tintR.value=tm?clamp(+tm[1],0,80):Math.min(80,+tintR.value+20);applyTint();assist(`Lens tint set to <b>${tintR.value}%</b>.`);return}
    if(/close|clear|home/.test(q)){Object.keys(wins).forEach(closeApp);return}
    if(/time/.test(q)){const d2=new Date();assist(`It's <b>${pad2(d2.getHours())}:${pad2(d2.getMinutes())}</b>.`);return}
    assist(`I can navigate, translate, message, take photos, play music or change the tint. Try <b>"navigate to Orbit"</b>.`)}
  const voice=$('#vxVoice'),q=$('#vxQ');
  voice.addEventListener('submit',e=>{e.preventDefault();voice.classList.add('listen');const v=q.value;q.value='';setTimeout(()=>{voice.classList.remove('listen');command(v)},500)});
  $('#vxMic').addEventListener('click',()=>{voice.classList.add('listen');const ideas=['navigate to Halcyon','take a photo','message Jonas','translate this','play music','tint 50'];const s=ideas[Math.random()*ideas.length|0];let i=0;q.value='';
    const ty=setInterval(()=>{q.value=s.slice(0,++i);if(i>=s.length){clearInterval(ty);setTimeout(()=>{voice.classList.remove('listen');q.value='';command(s)},450)}},45)});
  /* ---------- put on / take off ---------- */
  let booted=false;
  function boot(){vx.classList.add('booting');const steps=['Fitting clasps…','Calibrating gaze…','Pairing bone audio…','Hello, Kai'];let i=0;$('#vxBootB').style.width='0';
    const nx=()=>{$('#vxBootS').textContent=steps[i];$('#vxBootB').style.width=((i+1)/steps.length*100)+'%';if(++i<steps.length)setTimeout(nx,550);else setTimeout(()=>{vx.classList.remove('booting');booted=true;if(!feedT)feedT=1},700)};nx()}
  $('#vxOn').addEventListener('click',()=>{vx.classList.add('full');document.documentElement.style.overflow='hidden';if(window.__lenis)window.__lenis.stop&&window.__lenis.stop();boot()});
  function takeOff(){vx.classList.remove('full','ccon');document.documentElement.style.overflow='';if(window.__lenis&&window.__lenis.start)window.__lenis.start()}
  $('#vxExit').addEventListener('click',takeOff);addEventListener('keydown',e=>{if(e.key==='Escape'&&vx.classList.contains('full'))takeOff()});
  /* ---------- loop ---------- */
  let vis=false,run=false,last=performance.now(),acc=0;
  new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis&&!run){run=true;last=performance.now();requestAnimationFrame(tick)}},{threshold:.05}).observe(vx);
  const greet=()=>{const h=new Date().getHours();return h<12?'Good morning, Kai':h<18?'Good afternoon, Kai':'Good evening, Kai'};
  function tick(now){if(!vis&&!vx.classList.contains('full')){run=false;return}if(curView!=='overlay'){run=false;return}
    const dt=Math.min(50,now-last);last=now;const T=now/1000;drawWorld(T,dt);
    acc+=dt;if(acc>1000){acc=0;const d=new Date();const tm=pad2(d.getHours())+':'+pad2(d.getMinutes());$('#vxTime').textContent=tm;$('#vxClock').textContent=tm;$('#vxDate').textContent=d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});$('#vxGreet').textContent=greet();
      feedT+=1;if(feedT>7){feedT=1;FEED[feedI++%FEED.length]()}}
    if(route){drawChevs(T);route.left=Math.max(0,route.left-dt*.012);const et=$('[data-live="eta"]',vx);if(et)et.textContent=Math.max(1,Math.round(route.left/80))+' min walk · follow the path on the road';const e=$('[data-live="dist"]',vx);if(e)e.textContent=fmtD(Math.round(route.left));const p=$('[data-live="pin"]',vx);if(p)p.textContent=fmtD(Math.round(route.left))+' · '+(route.left<1?'arrived':'turn right');
      if(route.left<=0){assist(`You've arrived at <b>${esc(route.n)}</b>.`);route=null;vx.classList.remove('nav');$('#vxAR').innerHTML='';render('nav')}}
    if(playing){tpos+=dt/1000;if(tpos>=TRACKS[track][2]){nextTrack(1)}}if(wins.music){const pr=$('[data-live="prog"]',vx);if(pr)pr.style.width=(tpos/TRACKS[track][2]*100)+'%';$$('.vw-eq i',vx).forEach((b,i)=>b.style.height=(playing?6+Math.abs(Math.sin(T*6+i*.7)*Math.sin(T*2.3+i))*34:4)+'px')}
    if(wins.health){const hr=72+Math.round(Math.sin(T*.5)*3);const e=$('[data-live="hr"]',vx);if(e)e.textContent=hr;const pl=$('[data-live="ecg"]',vx);if(pl){let pts='';for(let x=0;x<=120;x+=2){const ph=((x/120*3+T*1.2)%1);const y=20-(ph<.04?-2:ph<.07?16:ph<.1?-6:ph<.3?0:ph<.4?3*Math.sin((ph-.3)*31):0);pts+=x+','+y.toFixed(1)+' '}pl.setAttribute('points',pts)}}
    if(camVid&&vidT){const s=Math.floor((now-vidT)/1000);$('#vxRT').textContent='● REC '+pad2(Math.floor(s/60))+':'+pad2(s%60)}
    requestAnimationFrame(tick)}
  window.__vosKick=()=>{if(vis&&!run){run=true;last=performance.now();requestAnimationFrame(tick)}};
  setTimeout(()=>{if(!feedT)feedT=1},3000);
})();

/* ===== Start: fade in text blocks and wake both render loops ===== */
(function(){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
  document.querySelectorAll('#v-overlay .reveal').forEach(el=>io.observe(el));
  const go=()=>{POV.kick();window.__vosKick&&window.__vosKick()};
  go();addEventListener('load',go);
})();
})();
