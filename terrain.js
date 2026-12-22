import * as T from 'three';
import {nightShader,firelight} from './night.js';

export function trail(x){return 1.65*Math.sin(x*Math.PI/12)-.42*Math.sin(x*Math.PI/6)}
export function bearing(x){return -Math.atan((trail(x+.1)-trail(x-.1))*5)}
const color=new T.Color(),v=new T.Vector3(),vec=(x,y,z)=>new T.Vector3(x,y,z);
const mix=(a,b,t)=>a+(b-a)*t;
let seed=62430;
const rnd=()=>((seed=seed*16807%2147483647)/2147483647),num=(a,b)=>mix(a,b,rnd());
const pick=a=>a[Math.floor(rnd()*a.length)];
const cube=new T.BoxGeometry().toNonIndexed(),chunk=new T.DodecahedronGeometry(1,0),small=new T.IcosahedronGeometry(1,0);
const pole=new T.CylinderGeometry(.72,1,1,7).toNonIndexed();
const up=vec(0,1,0),q=new T.Quaternion();
class Batch{
  constructor(){this.p=[];this.c=[]}
  add(geo,x,y,z,w,h,d,tint,rotation=0){
    const attr=geo.attributes.position;
    if(typeof rotation==='number')q.setFromAxisAngle(up,rotation);
    else q.copy(rotation);
    color.set(tint);
    for(let i=0;i<attr.count;i++){
      v.fromBufferAttribute(attr,i);v.x*=w;v.y*=h;v.z*=d;v.applyQuaternion(q);
      this.p.push(v.x+x,v.y+y,v.z+z);
      this.c.push(color.r,color.g,color.b);
    }
  }
  triangle(a,b,c,col){
    this.p.push(...a,...b,...c);
    color.set(col);
    for(let i=0;i<3;i++)this.c.push(color.r,color.g,color.b);
  }
  branch(a,b,r,col){
    const center=a.clone().lerp(b,.5), delta=b.clone().sub(a);
    this.add(pole,center.x,center.y,center.z,r,delta.length(),r,col,new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
  }
  flush(scene,shadow=false,unlit=false){
    if(!this.p.length)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    if(!unlit) geo.computeVertexNormals();
    const Material=unlit?T.MeshBasicMaterial:T.MeshLambertMaterial;
    const m=new T.Mesh(geo,new Material({vertexColors:true,side:T.DoubleSide}));
    m.castShadow=shadow;m.receiveShadow=true;
    scene.add(m);this.p=[];this.c=[];
    return m;
  }
}

function acacia(b,x,y,z,h){
  const bark=pick([0x583622,0x604033,0x482b1e]);
  const leaves=pick([[0x888633,0x595e25,0x6f782d],[0x385526,0x505820,0x667d29],[0x565324,0x7e7429,0x9c8c32]]);
  const root=vec(x,y-.25,z),angle=num(0,6);
  const fork=vec(x+.09*h*Math.cos(angle),y+.42*h,z+.09*h*Math.sin(angle));
  const joint=root.clone().lerp(fork,.42).add(vec(-h*.05,0,h*.03));
  b.branch(root,joint,.051*h,bark);b.branch(joint,fork,.044*h,bark);
  for(let i=0;i<6;i++){
    const a=angle+i*2.4,spread=i===0?0:num(.24,.6);
    const end=vec(x+Math.cos(a)*spread*h,y+h*(1-spread*.48+num(-.06,.03)),z+Math.sin(a)*h*spread);
    const mid=fork.clone().lerp(end,.61).add(vec(0,-.09*h,0));
    b.branch(fork,mid,h*.026,bark);
    b.branch(mid,end,h*.018,bark);
    const w=num(.23,.39)*h;
    b.add(chunk,end.x,end.y,end.z,w,h*.112,w*.95,pick(leaves),a);
    for(let j=0;j<4;j++){
      const pt=end.clone().add(vec(w*num(-.85,.85),num(-.045,.06)*h,w*num(-.7,.7)));
      if(j<2)b.branch(mid,pt,h*.011,bark);
      b.add(small,pt.x,pt.y,pt.z,w*.63,num(.055,.125)*h,w*.62,pick(leaves),a+j);
    }
  }
}

function height(x,z){
  const dz=Math.abs(z-trail(x));
  return Math.min(1,Math.max(0,(dz-(z>0?30:15))/18))*(1.25*Math.sin(x*Math.PI/12+z*.08)+1.05*Math.cos(z*.28-x*Math.PI/24)+1.45);
}
function makeLand(scene){
  const b=new Batch(),sand=[0xc58047,0xd99554,0xc37c43,0xd48d4e],grasses=[0xd49a3c,0xc88935,0xe1ae4d,0xc28732,0xcb9638,0xd69835,0xc5943a];
  const nodes=[-100,-75,-55,-40,-32,-26,-22,-18,-15,-12,-10,-8,-6,-4,-3,-2.75,-2.5,-1.2,-.85,-.5,.5,.85,1.2,2.5,2.75,3,4,6,8,10,12,15,18,22,26,32,40,55,75,100];
  function strip(x){
    return nodes.map(d=>{
      const z=trail(x)+d+num(-.08,.08)*(Math.abs(d)>4?7:1);
      return [x,height(x,z)+num(-.027,.002),z];
    });
  }
  const stripSeed=seed;
  let prev=strip(-96);
  for(let x=-94;x<=232;x+=2){
    if(x%96===2)seed=stripSeed*16807%2147483647;
    const row=strip(x);
    for(let j=0;j<nodes.length-1;j++){
      const d=Math.abs(nodes[j]+nodes[j+1])*.5;
      const tone=()=>d<1.2&&d>.5?pick([0xbc733d,0xbb733d,0xb56b38]):d<2.65?pick(sand):pick(grasses);
      b.triangle(prev[j],row[j+1],row[j],tone());b.triangle(prev[j],prev[j+1],row[j+1],tone());
    }
    prev=row;
  }
  const ground=b.flush(scene);
  const earth=ground.geometry;
  const pos=earth.attributes.position;
  const uv=[];
  for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/3.3,pos.getZ(i)/3.3);
  earth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const tex=new T.TextureLoader().load('assets/sand.webp');
  tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
  tex.anisotropy=4;
  ground.material.map=tex;
  ground.material.color.setRGB(1.37,1.76,2.92);
  // Interpolate across the shoulder of the road so the turf meets the track softly.
  const pigments=earth.attributes.color;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),r=Math.abs(z-trail(x));
    const t=T.MathUtils.smoothstep(r,2.4,5.1);
    const base=new T.Color().fromBufferAttribute(pigments,i);
    base.lerp(new T.Color(0x967038).multiplyScalar(.84+.14*Math.sin(2*z+x*.7)),t);
    pigments.setXYZ(i,base.r,base.g,base.b);
  }
  const tufts=new T.TextureLoader().load('assets/grass.webp');
  tufts.colorSpace=T.SRGBColorSpace;
  const tuftMaterial=new T.MeshBasicMaterial({map:tufts,alphaTest:.46,side:T.DoubleSide,color:0xffc97c});
  const acaciaPhoto=new T.TextureLoader().load('assets/acacia.webp');
  acaciaPhoto.colorSpace=T.SRGBColorSpace;
  const trees=new T.MeshBasicMaterial({map:acaciaPhoto,side:T.DoubleSide,alphaTest:.47});
  // Thin out the high grasses beside the parked vehicle and the hearths.
  const clearing={value:new T.Vector3(0,0,0)};
  tuftMaterial.onBeforeCompile=shader=>{
    shader.uniforms.clearing=clearing;
    shader.vertexShader='uniform vec3 clearing;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 gap=abs(instanceMatrix[3].xz-clearing.xy);
      float trim=(1.-smoothstep(5.5,8.5,gap.x))*(1.-smoothstep(4.,7.,gap.y));
      transformed.y-=(position.y+.52)*trim*clearing.z*.96;
    `);
  };
  const leaf=new T.PlaneGeometry(1,1);
  const nearTrees=[];
  const d=new T.Object3D();
  for(let k=-3;k<=8;k++){
    seed=458200+((k+4)%4)*379;
    const plant=new T.InstancedMesh(leaf,tuftMaterial,2200);
    for(let i=0;i<plant.count;i++){
      const x=24*k+rnd()*24;
      const dz=(rnd()>.54?1:-1)*(2.55+Math.pow(rnd(),1.6)*17);
      const z=trail(x)+dz;
      const h=num(.23,.96)*(z>5&&z<15?.2:1);
      d.scale.set(h*num(1.85,3.65),h,1);
      d.position.set(x,height(x,z)+h*.43-.02,z);
      d.rotation.set(num(-.23,.23),rnd()*3.14,0);
      d.updateMatrix();
      plant.setMatrixAt(i,d.matrix);
      plant.setColorAt(i,new T.Color().setScalar(num(.28,1.08)));
    }
    scene.add(plant);
    const x0=k*24;
    for(let i=0;i<160;i++){
      const x=x0+rnd()*24,dist=(rnd()<.5?-1:1)*(2.6+Math.pow(rnd(),1.6)*24);
      const z=trail(x)+dist,y=height(x,z)-.03;
      const size=num(.10,.29)*(z>5&&z<15?.22:1);
      const tone=pick([0xca983c,0xd49c32,0x986325,0xd99925,0xd6b947,0xf5c95d,0xd39427,0xbb7c21,0x998733]);
      for(let j=0;j<5;j++){
        const dx=num(-.21,.21),dz=num(-.21,.21);
        b.triangle([x+dx-.046,y,z+dz],[x+dx+.046,y,z+dz+.03],[x+dx*1.7,y+size*num(.47,1.3),z+dz*1.5],tone);
      }
    }
    for(let i=0;i<260;i++){
      const x=x0+rnd()*24,z=trail(x)+num(-3,3),s=num(.01,.08);
      b.triangle([x-s,.009,z],[x,.009,z+s*.48],[x+s,.009,z-.01],pick([0xb87948,0xad6132,0xe4a765]));
    }
    b.flush(scene,false,false);
    for(let i=0;i<82;i++){
      const x=x0+rnd()*24,dist=(rnd()>.5?1:-1)*num(3.6,31);
      if(dist>0&&dist<15)continue;
      const z=trail(x)+dist,s=num(.08,.53),y=height(x,z);
      b.add(small,x,y,z,s*1.2,s*.8,s,pick([0x75432a,0x8a6246,0xa56e48,0xab743e,0x97764a]),x);
    }
    b.flush(scene,true);
    for(let i=0;i<10;i++){
      // Keep the portrait tracking camera clear of the foreground trees.
      const x=x0+rnd()*24,z=trail(x)+(rnd()>.5?num(40,62):-num(21,56));
      const h=num(3.5,8.6);
      const m=new T.Mesh(leaf,trees);
      m.position.set(x,height(x,z)+h*.44,z);
      m.scale.set(h*num(1.4,2.05)*(i%2?-1:1),h,1);
      scene.add(m);nearTrees.push(m);
    }
  }
  const dry=new T.Color().setRGB(1.37,1.76,2.92), cool=new T.Color().setRGB(.34,1.09,2.3);
  const straw=new T.Color(0xffd894),olive=new T.Color(0x769e72);
  const blueGrass=new T.Color(0x404270),blueTree=new T.Color(0x4b5a80),white=new T.Color(0xffffff);
  return (cam,focus,night,end,home)=>{
    clearing.value.set(end,trail(end),T.MathUtils.smoothstep(home,.4,.7));
    
    for(const tree of nearTrees)tree.rotation.y=Math.atan2(cam.position.x-tree.position.x,cam.position.z-tree.position.z);
    ground.material.color.copy(dry).lerp(cool,focus);
    tuftMaterial.color.copy(straw).lerp(olive,focus).lerp(blueGrass,night);
    trees.color.copy(white).lerp(blueTree,night);
  };
}

function camp(scene){
  const b=new Batch();
  function tent(x,z,size){
    const wood=0x5b3a21;
    for(let j of [-1,1]){
      for(let k of [-1,1]){
        b.branch(vec(x+j*size,0,z+k*size),vec(x,1.5*size,z+k*size),.052*size,wood);
      }
      const a=[x+j*size,.06,z-size],aa=[x+j*size,.06,z+size];
      const c=[x,size*1.5,z-size],cc=[x,size*1.5,z+size];
      b.triangle(a,aa,c,0xa4662a);b.triangle(c,aa,cc,0xc98a3b);
      b.triangle([x+j*size*.43,.04,z+size],aa,cc,0xf2b955);
    }
    b.triangle([x-size,0,z-size],[x+size,0,z-size],[x,size*1.5,z-size],wood);
    b.branch(vec(x,1.5*size,z-size),vec(x,1.5*size,z+size+.4),.055*size,wood);
  }
  const z=trail(136);
  tent(131,z-7.4,2.7);tent(139,z-6.4,2.1);
  acacia(b,136.7,0,z-9,7.2);acacia(b,144,0,z-4,6);
  for(let j=0;j<=18;j++){
    const x=127+j,z=trail(136)-2.9;
    if(j%6===0)b.branch(vec(x,0,z),vec(x,3.55,z),.09,0x4e3523);
    const center=vec(x,3.55-Math.sin((j%6)*Math.PI/6)*.45,z);
    if(j<18)b.branch(center,vec(x+1,3.55-Math.sin(((j+1)%6)*Math.PI/6)*.45,z),.018,0x472413);
    b.add(chunk,x,center.y-.105,z,.105,.14,.105,0xffeb9e);
  }
  return b.flush(scene,true);
}

function sky(scene){
  const hemi=new T.HemisphereLight(0xfff4ed,0xffbf9f,1.37);
  scene.add(hemi);
  const sun=new T.DirectionalLight(0xffdda8,3.05);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-12,top:12,near:1,far:65});
  sun.shadow.normalBias=.021;sun.shadow.bias=-.0002;
  scene.add(sun,sun.target);
  const panorama=new T.TextureLoader().load("assets/horizon.webp");
  panorama.colorSpace=T.SRGBColorSpace;
  panorama.wrapS=T.MirroredRepeatWrapping;
  const dome=new T.Mesh(new T.SphereGeometry(170,48,32),new T.ShaderMaterial({
    uniforms:{panorama:{value:panorama},night:{value:0},seconds:{value:0},lunar:{value:vec(.19,.235,-1).normalize()}},side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D panorama;
      ${nightShader}
      void main(){
        vec3 d=normalize(dir);
        float u=acos(clamp(-d.x*.987688-d.z*.156434,-1.,1.))/3.14159265;
        float v=clamp(d.y*1.45+.044,0.,1.);
        vec3 c=texture2D(panorama,vec2(u,v)).rgb;
        c=mix(vec3(.61,.275,.105),c,smoothstep(-.052,.013,d.y));
        if(night>0.)c=afterDark(d,c);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(dome);
  scene.fog=new T.FogExp2(0xe69b52,.013);
  const sunDay=new T.Color(0xffdda8),sunNight=new T.Color(0x8fbfff);
  const hazeDay=new T.Color(0xe69b52),hazeNight=new T.Color(0x435078);
  const skyDay=hemi.color.clone(),skyNight=new T.Color(0x9aafff);
  const groundDay=hemi.groundColor.clone(),groundNight=new T.Color(0x665579);
  const u=dome.material.uniforms;
  return (cam,x,z,night,time)=>{
    u.night.value=night;u.seconds.value=time;
    const portrait=T.MathUtils.smoothstep(cam.aspect,.48,1.05);
    u.lunar.value.set(-.20*cam.aspect-.086*portrait,mix(.47,.339,portrait),-1).normalize();
    sun.intensity=mix(3.05,.46,night);
    sun.color.copy(sunDay).lerp(sunNight,night);
    hemi.intensity=mix(1.37,.74,night);
    hemi.color.copy(skyDay).lerp(skyNight,night);
    hemi.groundColor.copy(groundDay).lerp(groundNight,night);
    scene.fog.color.copy(hazeDay).lerp(hazeNight,night);
    dome.position.copy(cam.position);
    sun.position.set(x-10,12,z-9);sun.target.position.set(x,0,z);
  };
}
export function createTerrain(scene){
  const update=sky(scene);
  const plant=makeLand(scene);
  const tents=camp(scene);
  const fill=new T.DirectionalLight(0xfff3ed,.99);
  fill.position.set(4,3,6);
  scene.add(fill);
  const lightCamp=firelight(scene);
  return (cam,x,z,home,end,focus,night,time)=>{
    plant(cam,focus,night,end,home);
    update(cam,x,z,night,time);
    fill.intensity=mix(.99,.16,night);
    lightCamp(time,night,end,trail(end));
    tents.visible=home>.26;
    tents.position.set(end-134,0,trail(end)-trail(136));
  };
}
