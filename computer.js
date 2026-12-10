/* The terminal is modelled in local coordinates, with +Z facing the visitor. */
(() => {
  'use strict';
  const sceneHost = document.getElementById('scene');
  const stage = document.getElementById('machine');
  const poster = document.getElementById('computer-poster');
  const controls = stage.querySelector('.scene-controls');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const T = window.THREE;
  if (!T) return;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'low-power'});
  } catch {
    return;
  }
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 2.4, -2.4, .1, 60);
  camera.position.set(5.4, 4.6, 9.2);
  camera.lookAt(.12, 1.55, .48);
  const model = new T.Group();
  scene.add(model);
  const standard = (color, roughness = .74) => new T.MeshStandardMaterial({color, roughness});
  const shell = standard(0xc5bfa4), trim = standard(0xa6a28c), edge = standard(0x817e69);
  const dark = standard(0x393d32), rubber = standard(0x252a24), ivory = standard(0xdad3b9);
  const lime = standard(0xa4c964), orange = standard(0xec8250);

  function mesh(geometry, material, parent = model) {
    const object = new T.Mesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function box(x,y,z,w,h,d,material,parent) {
    const object = mesh(new T.BoxGeometry(w,h,d),material,parent);
    object.position.set(x,y,z);
    return object;
  }
  function ring(w,h,r) {
    const pts = [];
    const corners = [[1,1],[-1,1],[-1,-1],[1,-1]];
    corners.forEach(([sx,sy], i) => {
      for (let j=0;j<=6;j++) {
        const a = (i + j/6) * Math.PI/2;
        pts.push([(w/2-r)*sx+r*Math.cos(a),(h/2-r)*sy+r*Math.sin(a)]);
      }
    });
    return pts;
  }
  // Cross sections give the casing its tapered back, moulded seams and rounded bezel.
  function casing(sections,material,x,y,parent = model) {
    const vertices=[],indices=[],uv=[];
    sections.forEach(([w,h,r,z,dy=0],i) => {
      const points = ring(w,h,r);
      points.forEach(([px,py],j) => {
        vertices.push(px,py+dy,z);
        uv.push(px/w+.5,py/h+.5);
        if (i === 0) return;
        const prev = (i-1)*points.length, next = i*points.length, k=(j+1)%points.length;
        indices.push(prev+j,prev+k,next+k,prev+j,next+k,next+j);
      });
    });
    const n=ring(1,1,.1).length, end=(sections.length-1)*n;
    for(let j=1;j<n-1;j++) indices.push(0,j+1,j,end,end+j,end+j+1);
    const geometry=new T.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    const item=mesh(geometry,material,parent);
    item.position.set(x,y,0);
    return item;
  }
  // A separate ring surface leaves the recessed glass visible.
  function lip(outer,inner,y,material) {
    const a=ring(...outer.slice(0,3)), b=ring(...inner.slice(0,3));
    const pos=[],idx=[];
    for(let i=0;i<a.length;i++) pos.push(...a[i],outer[3]);
    for(let i=0;i<b.length;i++) pos.push(...b[i],inner[3]);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length,n=a.length;
      idx.push(i,j,n+j,i,n+j,n+i);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    mesh(geo,material).position.y=y;
  }
  function decal(text,x,y,z,w,h,color='#393e34',background=null) {
    const c=document.createElement('canvas');c.width=640;c.height=80;
    const ctx=c.getContext('2d');
    if(background){ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height);}
    ctx.fillStyle=color;ctx.font='bold 54px monospace';ctx.textBaseline='middle';ctx.fillText(text,8,43,624);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
    const label=mesh(new T.PlaneGeometry(w,h),m);
    label.position.set(x,y,z);label.castShadow=false;
    return label;
  }
  function cable(points,r,material) {
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(new T.TubeGeometry(curve,60,r,7,false),material);
  }
  function slab(x,y,z,w,d,h,r,material) {
    const obj=casing([[w-.05,d-.05,r,-h/2],[w,d,r,-h/2+.035],[w,d,r,h/2-.035],[w-.06,d-.06,r,h/2]],material,0,0);
    obj.rotation.x=-Math.PI/2;obj.position.set(x,y,z);
    return obj;
  }
  slab(0,.095,-.02,2.77,2.08,.18,.15,rubber);
  casing([[2.38,2.63,.21,-1.17,-.06],[2.49,2.75,.2,-1.10,-.05],[2.93,3.12,.16,.43],[2.95,3.14,.16,.55]],trim,0,1.75);
  casing([[2.94,3.13,.15,.53],[2.96,3.14,.16,.61]],edge,0,1.75);
  casing([[2.96,3.14,.15,.605],[3.00,3.17,.16,.68],[3.00,3.17,.16,.94],[2.97,3.14,.17,1.005],[2.91,3.08,.16,1.035]],shell,0,1.75);

  const sy=2.18;
  lip([2.72,2.06,.18,1.038],[2.58,1.94,.17,1.076],sy,ivory);
  lip([2.58,1.94,.17,1.076],[2.34,1.68,.16,1.043],sy,edge);
  lip([2.34,1.68,.16,1.043],[2.27,1.62,.15,1.051],sy,rubber);
  const screen=document.createElement('canvas');screen.width=560;screen.height=400;
  const ctx=screen.getContext('2d'),texture=new T.CanvasTexture(screen);
  texture.colorSpace=T.SRGBColorSpace;
  const glassMat=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  const screenPts=ring(2.27,1.62,.15),vertices=[0,0,1.067],uvs=[.5,.5],faces=[];
  screenPts.forEach(([x,y],i)=>{vertices.push(x,y,1.051);uvs.push(x/2.27+.5,y/1.62+.5);faces.push(0,i+1,(i+1)%screenPts.length+1);});
  const glassGeo=new T.BufferGeometry();
  glassGeo.setIndex(faces);glassGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));glassGeo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));glassGeo.computeVertexNormals();
  mesh(glassGeo,glassMat).position.y=sy;

  // The bezel, floppy drive, power lamp and vents are separate physical details.
  casing([[1.00,.19,.035,1.035],[1.00,.19,.035,1.05]],edge,.76,.83);
  box(.76,.845,1.058,.90,.055,.018,rubber);box(1.10,.76,1.075,.15,.042,.055,trim);
  for(let i=0;i<3;i++) box(-1.19+i*.065,.90,1.047,.045,.15,.011,[orange,lime,edge][i]);
  decal('AL SYSTEMS',-.63,.90,1.05,.78,.115);
  decal('PERSONAL COMPUTER',-.73,.73,1.05,1.03,.065);
  box(-1.16,.44,1.048,.12,.046,.018,dark);
  box(-1.16,.44,1.060,.075,.017,.008,new T.MeshBasicMaterial({color:0xbcff6d}));
  for(let i=0;i<12;i++){
    const z=-.73+i*.092;
    const x=1.31+(z+.73)*.145;
    const vent=box(x,2.61,z,.022,.47,.038,dark);vent.rotation.y=-.13;
  }
  for(let i=0;i<13;i++) box(-.82+i*.14,3.25,.28,.075,.016,.32,edge);
  box(0,1.65,-1.186,1.6,.54,.025,dark);
  const back=decal('AL / 01',0,1.65,-1.205,.98,.22,'#dcdfc1');back.rotation.y=Math.PI;

  // One instanced mesh per colour keeps the individual keys inexpensive to render.
  slab(-.24,.135,1.98,3.25,1.30,.22,.105,trim);
  slab(-.24,.218,1.97,3.24,1.31,.13,.10,shell);
  slab(-.24,.278,1.96,3.00,1.03,.08,.07,dark);
  const keygroups=new Map(), presses=[];
  function key(x,z,width,material){
    if(!keygroups.has(material)) keygroups.set(material,[]);
    keygroups.get(material).push([x,z,width]);
    presses.push([x,z,width]);
  }
  for(let row=0;row<4;row++){
    const lengths=[[1,1,1,1,1,1,1,1,1,1,1,2],[1.35,1,1,1,1,1,1,1,1,1,1,1.65],[1.65,1,1,1,1,1,1,1,1,1,2.35],[1.3,1.1,1.1,5.5,1.3,1.3,1.4]][row];
    let start=-1.70;
    lengths.forEach((units,i)=>{
      const width=units*.219;
      key(start+width/2,1.58+row*.24,width-.022,row===0&&i===0?orange:row===3&&i===3?lime:(units>1.2?trim:ivory));
      start+=width;
    });
  }
  const keyShape=new T.CylinderGeometry(.59,.69,.095,4,1);keyShape.rotateY(Math.PI/4);
  const transform=new T.Object3D();
  keygroups.forEach((items,material)=>{
    const keys=new T.InstancedMesh(keyShape,material,items.length);
    items.forEach(([x,z,w],i)=>{transform.position.set(x,.368,z);transform.scale.set(w,1,.221);transform.updateMatrix();keys.setMatrixAt(i,transform.matrix);});
    keys.castShadow=true;keys.receiveShadow=true;model.add(keys);
  });
  const legendCanvas=document.createElement('canvas');legendCanvas.width=1200;legendCanvas.height=420;
  const legends=legendCanvas.getContext('2d');legends.fillStyle='#494a3e';legends.font='bold 24px monospace';legends.textAlign='center';
  const chars=[...'1234567890-','DEL','TAB',...'QWERTYUIOP','↵','CAPS',...'ASDFGHJKL','↵','CTRL','◆','ALT','','ALT','◆','CTRL'];
  presses.forEach(([x,z],i)=>legends.fillText(chars[i]||'',(x+1.77)/3.08*1200,(z-1.43)/1.03*420+6));
  const legendTex=new T.CanvasTexture(legendCanvas);legendTex.colorSpace=T.SRGBColorSpace;
  const keyText=mesh(new T.PlaneGeometry(3.08,1.03),new T.MeshBasicMaterial({map:legendTex,transparent:true,depthWrite:false}));
  keyText.rotation.x=-Math.PI/2;keyText.position.set(-.23,.418,1.945);keyText.castShadow=false;
  slab(1.94,.10,1.55,.52,.85,.18,.19,edge);
  slab(1.94,.195,1.55,.53,.84,.16,.19,shell);
  slab(1.94,.274,1.38,.32,.30,.075,.04,trim);
  cable([[1.94,.16,1.16],[2.06,.047,.82],[2.32,.047,.43],[2.22,.047,.03],[1.72,.06,-.27],[1.28,.28,-.42]],.024,edge);
  cable([[-1.24,.16,1.38],[-1.55,.09,1.22],[-1.68,.06,.93],[-1.42,.22,.65]],.031,rubber);

  scene.add(new T.HemisphereLight(0xfff7df,0x545d48,1.75));
  const light=new T.DirectionalLight(0xffedcb,3.45);
  light.position.set(-3.5,7.8,5.4);light.castShadow=true;
  Object.assign(light.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:20});
  light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.018;light.shadow.bias=-.00035;
  scene.add(light);
  const rim=new T.DirectionalLight(0xcbe6b4,1.1);rim.position.set(4,3,-3);scene.add(rim);
  // Soft contact shadows stay inside the stage at every angle.
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
  const shade=shadowCanvas.getContext('2d');
  const gradient=shade.createRadialGradient(64,64,7,64,64,62);
  gradient.addColorStop(0,'rgba(0,0,0,.70)');gradient.addColorStop(.55,'rgba(0,0,0,.46)');gradient.addColorStop(1,'rgba(0,0,0,0)');
  shade.fillStyle=gradient;shade.fillRect(0,0,128,128);
  const shadowInk=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,toneMapped:false});
  function contactShadow(x,z,width,depth){
    const shadow=mesh(new T.PlaneGeometry(width,depth),shadowInk);
    shadow.rotation.x=-Math.PI/2;shadow.position.set(x,-.012,z);shadow.castShadow=false;shadow.receiveShadow=false;
  }
  contactShadow(.1,0,4.9,3.4);contactShadow(-.2,2,4.4,1.9);contactShadow(1.95,1.55,1.05,1.38);

  let display=0,phase=0;
  const displays=['Globe','Console','Terrain'];
  function drawGlobe(){
    const project=(lon,lat)=>{
      const x=Math.cos(lat)*Math.cos(lon+phase),y=Math.sin(lat),z=Math.cos(lat)*Math.sin(lon+phase);
      const yy=y*.97-z*.243,zz=y*.243+z*.97;
      return [280+92*(x*.95-yy*.3),177-92*(x*.3+yy*.95),zz];
    };
    function trace(points){
      let pen=false;ctx.beginPath();
      for(const [lon,lat] of points){const [x,y,z]=project(lon,lat);if(z<0){pen=false;continue;}if(!pen)ctx.moveTo(x,y);else ctx.lineTo(x,y);pen=true;}
      ctx.stroke();
    }
    ctx.lineWidth=2.1;ctx.strokeStyle='#a6e889';
    for(let i=0;i<16;i++) trace(Array.from({length:61},(_,j)=>[i*Math.PI/8,-Math.PI/2+j*Math.PI/60]));
    for(let i=-3;i<=3;i++) trace(Array.from({length:101},(_,j)=>[j*Math.PI/50,i*Math.PI/8]));
    ctx.beginPath();ctx.arc(280,177,92,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#77aa63';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(280,177,137,31,-.32,0,Math.PI*2);ctx.stroke();
  }
  function drawScreen(){
    const grad=ctx.createRadialGradient(270,160,18,280,190,335);
    grad.addColorStop(0,'#29452f');grad.addColorStop(.6,'#193728');grad.addColorStop(1,'#09221b');
    ctx.fillStyle=grad;ctx.fillRect(0,0,560,400);
    ctx.strokeStyle='#58875c';ctx.lineWidth=1;
    ctx.strokeRect(19,20,522,358);
    ctx.fillStyle='#a3d789';ctx.font='17px monospace';ctx.textAlign='left';ctx.fillText('LAKRA OS',37,49);
    ctx.textAlign='right';ctx.fillText(displays[display].toUpperCase(),521,49);
    ctx.fillRect(33,62,492,1);
    if(display===0){
      drawGlobe();ctx.textAlign='center';ctx.fillStyle='#cdf99d';ctx.font='bold 38px monospace';ctx.fillText('HELLO, WORLD.',280,331);
    }else if(display===1){
      ctx.textAlign='left';ctx.font='22px monospace';ctx.fillStyle='#c4f398';
      ['> whoami','  Abhimanyu Lakra','','> current_focus','  AI evaluation','','> location','  London, UK'].forEach((line,i)=>ctx.fillText(line,44,103+i*30));
    }else{
      ctx.lineWidth=1.8;ctx.strokeStyle='#a7df83';
      for(let row=0;row<21;row++){
        ctx.beginPath();
        for(let col=0;col<=70;col++){
          const x=col/70,y=row/20,peak=Math.exp(-((x-.48)**2/.064+(y-.46)**2/.16));
          const height=peak*(1+.19*Math.sin(x*18+y*12+phase));
          const px=55+x*444,py=104+y*189-height*109;
          if(!col)ctx.moveTo(px,py);else ctx.lineTo(px,py);
        }
        ctx.stroke();
      }
      ctx.textAlign='center';ctx.fillStyle='#cdf99d';ctx.font='bold 32px monospace';ctx.fillText('SIGNAL TERRAIN',280,334);
    }
    ctx.fillStyle='rgba(5,23,15,.17)';for(let y=0;y<400;y+=4)ctx.fillRect(0,y,560,1.3);
    texture.needsUpdate=true;
  }
  let visible=true,frame=0,yaw=0,target=0,lastTime=0,screenTime=0,dirty=true;
  function schedule(){
    if(!frame && visible && !document.hidden) frame=requestAnimationFrame(update);
  }
  function update(now){
    frame=0;
    const dt=Math.min(60,now-lastTime||16);lastTime=now;
    if(Math.abs(target-yaw)>.001){
      yaw=reduced.matches?target:yaw+(target-yaw)*(1-Math.exp(-dt/75));
      model.rotation.y=yaw;renderer.shadowMap.needsUpdate=true;dirty=true;
    }
    if(dirty){renderer.render(scene,camera);dirty=false;}
    if(Math.abs(target-yaw)>.001)schedule();
  }
  function resize(){
    const w=sceneHost.clientWidth,h=sceneHost.clientHeight;if(!w||!h)return;
    const viewHeight=Math.max(4.65,5.95*h/w);
    camera.left=-viewHeight*w/h/2;camera.right=-camera.left;camera.top=viewHeight/2;camera.bottom=-camera.top;camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);dirty=true;schedule();
  }
  function rotateBy(delta){target+=delta;dirty=true;schedule();}
  const status=document.getElementById('scene-status');
  document.getElementById('spin').addEventListener('click',()=>rotateBy(-Math.PI/6));
  document.getElementById('display').addEventListener('click',()=>{
    display=(display+1)%displays.length;drawScreen();dirty=true;schedule();status.textContent=displays[display]+' display';
    sceneHost.setAttribute('aria-label','Interactive retro computer, '+displays[display].toLowerCase()+' display. Use left and right arrow keys to rotate.');
  });
  let drag=null;
  sceneHost.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,angle:target};sceneHost.setPointerCapture(e.pointerId);sceneHost.classList.add('dragging');
  });
  sceneHost.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    target=drag.angle+(e.clientX-drag.x)*.012;dirty=true;schedule();
  });
  function release(){drag=null;sceneHost.classList.remove('dragging');}
  sceneHost.addEventListener('lostpointercapture',release);
  sceneHost.addEventListener('pointercancel',release);
  sceneHost.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotateBy(e.key==='ArrowLeft'?-.28:.28);}
    if(e.key==='Home'){e.preventDefault();target=0;dirty=true;schedule();}
  });
  sceneHost.tabIndex=0;sceneHost.title='Drag to rotate, or use the left and right arrow keys';
  sceneHost.setAttribute('aria-label','Interactive retro computer with a green wireframe globe. Use the left and right arrow keys to rotate.');
  sceneHost.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden','true');
  drawScreen();resize();renderer.render(scene,camera);
  poster.hidden=true;controls.hidden=false;sceneHost.classList.add('ready');
  const watch=new ResizeObserver(resize);watch.observe(sceneHost);
  const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();});
  view.observe(sceneHost);
  document.addEventListener('visibilitychange',schedule);
  // Render the little phosphor globe at eight frames per second only while it is visible.
  const pulse=setInterval(()=>{
    if(!visible||document.hidden||reduced.matches||display===1)return;
    screenTime+=.125;phase=screenTime*.27;drawScreen();dirty=true;schedule();
  },125);
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();clearInterval(pulse);view.disconnect();watch.disconnect();
    cancelAnimationFrame(frame);visible=false;renderer.domElement.hidden=true;poster.hidden=false;controls.hidden=true;
    sceneHost.classList.remove('ready');sceneHost.removeAttribute('tabindex');sceneHost.removeAttribute('title');sceneHost.setAttribute('aria-label','Retro personal computer');
  });
})();
