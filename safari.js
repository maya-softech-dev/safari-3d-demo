import * as T from 'three';
import {createTerrain, trail, bearing} from './terrain.js';
import {createTruck} from './truck.js';
import {createRunner} from './runners.js';
export {createField} from './field-src.js';
const clamp=x=>Math.min(1,Math.max(0,x));
function smooth(a,b,x){
  const t=clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
const mix=(a,b,t)=>a+(b-a)*t;

function tracks(scene) {
  const dust=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffc979,transparent:true,opacity:.113,depthWrite:false}),128);
  const m=new T.Object3D();
  dust.frustumCulled=false;
  scene.add(dust);
  return (truckX,catX,catZ,preyX,preyZ,speed,hunting)=>{
    dust.count=hunting?128:80;
    for(let i=0;i<128;i++){
      const car=i<80;
      const n=car?truckX:(i<104?catX:preyX);
      const t=(i*.61732+n*.17)%1;
      const x=n-(car?1.3:.41)-t*(car?6:2.9);
      const z=car?trail(x)+(i%2?1:-1)*(.86+t*.53):i<104?catZ:preyZ;
      const r=Math.sin(t*3.14)*(car?.36:.11)*(.6+Math.cos(i*42)*.39)*smooth(0,4,n)*speed;
      m.scale.set(r*1.58,r,r);
      m.position.set(x,.075+t*t*(car?1.45:.55)+r*.5,z+Math.sin(i*283)*t*.6);
      m.updateMatrix();dust.setMatrixAt(i,m.matrix);
    }
    dust.instanceMatrix.needsUpdate=true;
  };
}

function workshop(scene) {
  const root=new T.Group();
  const m=new T.MeshBasicMaterial({color:0xffedb5,transparent:true,opacity:.72,depthWrite:false});
  for(let r of [3.48,3.54,3.85]){
    const ring=new T.Mesh(new T.RingGeometry(r,r+.018,144),m);
    ring.rotation.x=-Math.PI/2;
    root.add(ring);
  }
  const marks=new T.InstancedMesh(new T.BoxGeometry(.019,.01,.17),m,80);
  const d=new T.Object3D();
  for(let j=0;j<80;j++){
    d.rotation.y=j*Math.PI/40;
    d.scale.z=j%5?.45:1.58;
    d.position.set(Math.sin(d.rotation.y)*3.69,0,Math.cos(d.rotation.y)*3.69);
    d.updateMatrix();marks.setMatrixAt(j,d.matrix);
  }
  root.add(marks);
  root.position.y=.018;scene.add(root);
  return p=>{root.visible=p<.35;root.rotation.y=p*5.4;m.opacity=.65*(1-smooth(.24,.35,p))};
}

export function safari(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(42,1,.04,205);
  const truck=createTruck(),cat=createRunner('cheetah'),prey=createRunner('gazelle');
  scene.add(truck.group,cat.group,prey.group);
  const light=createTerrain(scene), dust=tracks(scene), rings=workshop(scene);
  const look=new T.Vector3(),offset=new T.Vector3();
  let w,h,lastTime,rolling=0;
  // Road and scenery repeat at 96 metres, so a visitor can watch any shot
  // for as long as they want. Scroll controls the lens and the stage of pursuit.
  const path=(q,lag=0)=>{
    const k=q-lag;
    return 9+.95*Math.sin(.26*k)+1.25*Math.tanh(1.6*Math.sin(.20944*k))+.38*Math.cos(k*.43);
  };
  function runAnimal(runner,d,origin,lag,phase,hop){
    const z=path(d,lag);
    const tangent=(path(d+.35,lag)-path(d-.35,lag))/.7;
    const turn=(path(d+1.4,lag)-2*z+path(d-1.4,lag))/1.96;
    runner.group.position.set(d-origin,.015+hop,z);
    runner.group.rotation.set(Math.max(-.38,Math.min(.38,turn*2.3)),-Math.atan(tangent),0,'YXZ');
    runner.update(phase,turn,hop);
  }
  return function render(p,guide,px,py,time,night=0,arrival=0) {
    if(canvas.clientWidth!==w||canvas.clientHeight!==h){
      w=canvas.clientWidth;h=canvas.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2200000/(w*h))));
      renderer.setSize(w,h,false);camera.aspect=w/h;
    }
    const tall=w/h<1.03, aspect=w/h;
    const assemble=smooth(.015,.302,p);
    const drive=clamp((p-.3)/.7);
    const speed=smooth(.29,.41,p)*(1-smooth(.92,1,p));
    const dt=lastTime?clamp((time-lastTime)*24)/24:0;
    lastTime=time;
    if(p<.285)rolling=0;
    rolling+=dt*(5.7+.65*Math.sin(rolling*.31))*speed;
    const travel=rolling+smooth(.295,.51,p)*12+smooth(.51,.95,p)*13+guide*30;
    const origin=Math.floor(travel/96)*96;
    const x=travel-origin, z=trail(x),r=bearing(x);
    truck.group.position.set(x,.018+speed*.02*Math.sin(travel*3.3),z);
    truck.group.rotation.y=r;
    truck.update(assemble,travel,time);
    rings(p);

    const run=clamp((p-.48)/.52);
    const lead=-11+smooth(.45,.70,p)*17+smooth(.65,.88,p)*12;
    const preyTrack=travel+lead+3.5+.38*Math.sin(travel*.47);
    const gap=3.28-1.20*Math.sin(travel*.265-.8)-.46*Math.cos(travel*.52)+smooth(.864,.97,p)*6.5;
    const catTrack=preyTrack-gap;
    const cx=catTrack-origin,gx=preyTrack-origin;
    const cz=path(catTrack,.94),gz=path(preyTrack);
    cat.group.visible=prey.group.visible=p>.41&&p<1.03;
    if(cat.group.visible){
      const catPhase=catTrack/5.22+.056*Math.sin(catTrack*.44);
      const phase=preyTrack/4.05+.043*Math.sin(preyTrack*.32);
      const bound=Math.max(0,Math.cos(phase*Math.PI*2))**2*(.08+.26*Math.max(0,Math.cos(phase*Math.PI*.5)));
      runAnimal(cat,catTrack,origin,.94,catPhase,0);
      runAnimal(prey,preyTrack,origin,0,phase,bound);
    }
    dust(x,cx,cz,gx,gz,speed,cat.group.visible);

    // Start high above the build, orbit it and slip into a tracking shot.
    const dive=smooth(-.115,.042,p);
    const orbit=smooth(-.10,.345,p);
    const rear=smooth(.315,.408,p);
    const side=smooth(.548,.66,p);
    const hunt=smooth(.56,.68,p);
    const escape=smooth(.867,1.03,p);
    const focus=hunt*(1-escape);
    let az= -.84+orbit*(2*Math.PI+1.66)-2.98*rear+2.24*side;
    az+=(-.45+.79*Math.sin(run*Math.PI)+.08*Math.sin(travel*.21))*focus;
    let elev=1.47-.99*dive-.28*assemble+.035*rear-.065*side;
    let distance=mix(24,mix(10.65,6.8,assemble),dive)+2.05*rear+1.1*side;
    let ty=mix(2.02,1.25,assemble);
    let scrollOffset=0;
    // The lens drops from the vehicle to paw height, pulls ahead, then rises above the trees.
    const chaseDist=6.48+1.15*(gap-2.2)+.52*Math.abs(cz-gz);
    distance=mix(distance,chaseDist,focus);
    elev=mix(elev,.085+.14*(1-smooth(.2,.45,run))+.032*Math.cos(run*Math.PI*2),focus);
    ty=mix(ty,.8,focus);
    const tx=mix(x,cx+(gx-cx)*.46,focus),tz=mix(z,cz*.52+gz*.48,focus);
    look.set(tx,ty,tz);
    const lift=smooth(.9,1.06,p);
    elev+=lift*.97;
    distance+=lift*9;
    az+=lift*1.36;
    if(guide>0){
      const drop=smooth(0,.19,guide);
      const home=smooth(.67,.9,guide);
      elev=mix(elev,.11,drop);
      distance=mix(distance,8.4,drop)+home*4;
      az+=guide*3.15;
      az=mix(az,Math.PI*4+.29,home);
      look.y-=home*.18;
      look.z-=home*1.25;
    }
    
    const widthFit=Math.max(1,(1.09+.035*focus)/aspect);
    distance*=widthFit;
    const opening=1-smooth(.30,.39,p);
    if(!tall) {
      scrollOffset=.177*opening;
      distance*=1+(.13+.4*clamp((1.52-aspect)/.49))*opening;
    }
    else {look.y+=distance*.091*opening;distance*=1+.085*opening}
    if(!tall && guide>0)scrollOffset=.14*smooth(.69,.94,guide)-.235*smooth(.12,.32,guide)*(1-smooth(.55,.76,guide));
    az+=px*.085;
    elev+=py*.038;
    offset.set(Math.sin(az)*Math.cos(elev),Math.sin(elev),Math.cos(az)*Math.cos(elev)).multiplyScalar(distance);
    camera.position.copy(look).add(offset);
    let campFov=42;
    if(arrival>0){
      const finish=x+(1-guide)*30, groundZ=trail(finish);
      const retreat=Math.min(1.53,Math.max(1.08,1.4/aspect));
      // Widen the camera on portrait displays instead of crossing through nearby trees.
      campFov=2*Math.atan(Math.tan(21*Math.PI/180)*Math.max(1,1.4/(aspect*retreat)))*180/Math.PI;
      const range=(11.8-2.1*night)*retreat;
      const pan=1.45*(1-night)+.33*px;
      const targetX=finish-(tall?.18:.41);
      camera.position.lerp(new T.Vector3(targetX+pan,1.87+.065*py,groundZ+range),arrival);
      look.lerp(new T.Vector3(targetX,1.75+range*night*.116,groundZ-.68),arrival);
      scrollOffset*=1-arrival;
    }
    // Fly in through the open passenger side, just above the door and
    // below the canvas. Turn the lens towards the road while entering.
    const approach=smooth(.379,.427,p)*(1-smooth(.51,.566,p));
    const seat=smooth(.415,.462,p)*(1-smooth(.48,.525,p));
    if(approach>0){
      const inCab=(a,b,c)=>new T.Vector3(a,b,c).applyQuaternion(truck.group.quaternion).add(truck.group.position);
      const rideY=1.81+.012*Math.sin(time*5.7);
      const seatZ=mix(-3.45,-.396,seat);
      camera.position.lerp(inCab(.136,rideY,seatZ),approach);
      const view=smooth(.427,.472,p)*(1-smooth(.474,.522,p));
      const target=inCab(.29+view*7.35,1.57-.56*view,-.31);
      look.lerp(target,approach);
    }
    camera.fov=mix(42+seat*29,campFov,arrival);
    camera.lookAt(look);
    camera.rotateZ(.033*Math.sin(drive*18)*speed+.11*(1-dive));
    camera.setViewOffset(w,h,-w*scrollOffset,0,w,h);
    camera.updateProjectionMatrix();
    light(camera,look.x,look.z,guide,x+(1-guide)*30,focus,night,time);
    renderer.render(scene,camera);
  };
}
