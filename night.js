import * as T from 'three';

// Inertial sky coordinates keep the stars fixed as the lens pans toward camp.
export const nightShader = `
uniform float night;
uniform float seconds;
uniform vec3 lunar;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float stars(vec2 uv,float density,float scale,float chance){
  vec2 cell=floor(uv*density);
  float id=hash(cell);
  vec2 where=fract(uv*density)-.2-.6*vec2(hash(cell-51.),hash(cell+33.));
  float l=length(where)/density;
  float r=scale*(.47+.8*hash(cell+18.));
  float core=1.-smoothstep(0.,r,l);
  float halo=.12*exp(-l*1.7/r);
  return step(chance,id)*(core+halo)*(.72+.28*sin(seconds*(.8+id)+id*651.));
}
vec3 afterDark(vec3 d, vec3 sunlit){
  vec2 coord=vec2(atan(d.x,-d.z),asin(d.y));
  float altitude=smoothstep(0.,.46,d.y);
  vec3 sky=mix(vec3(.205,.102,.115),vec3(.015,.046,.116),smoothstep(0.,.21,d.y));
  sky=mix(sky,vec3(.0035,.009,.04),altitude);
  vec2 cloud=mat2(.78,-.62,.62,.78)*coord;
  float f=noise(cloud*14.)*.5+noise(cloud*36.)*.28+noise(cloud*98.)*.15+noise(cloud*237.)*.07;
  float belt=exp(-pow(abs(cloud.y-.23+f*.12)*10.,2.));
  sky+=vec3(.07,.085,.145)*belt*f*f*2.;
  float points=stars(coord,49.,.0014,.78)+stars(coord,22.,.0021,.84)+stars(coord,103.,.00089,.87-belt*.11);
  sky+=vec3(.92,.94,1.)*points*smoothstep(.07,.23,d.y);
  float dist=length(d-lunar);
  float disk=1.-smoothstep(.030,.0315,dist);
  float shade=smoothstep(.027,.0285,length(d-normalize(lunar+vec3(.014,.009,0.))));
  sky+=vec3(.24,.34,.47)*(.115*exp(-dist*9.)+.6*exp(-dist*35.));
  sky=mix(sky,vec3(.032,.065,.122)+vec3(1.,.912,.685)*shade,disk);
  // Preserve the ridges of the sunset panorama below the stars.
  float ridge=smoothstep(.035,.20,d.y+sunlit.r*.07);
  vec3 mountains=vec3(.018,.028,.06)+sunlit*vec3(.18,.21,.36);
  vec3 dusk=mix(mountains,sky,ridge);
  vec3 twilight=mix(sunlit,vec3(.29,.096,.139)+sunlit*.35,altitude*4.*night*(1.-night));
  return mix(twilight,dusk,night);
}
`;

function haloTexture(){
  const size=64, data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4;
    const r=Math.hypot((x+.5)/size-.5,(y+.5)/size-.5)*2;
    data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=Math.round(255*Math.max(0,1-r)**3);
  }
  const tex=new T.DataTexture(data,size,size,T.RGBAFormat);
  tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

export function firelight(scene) {
  const group=new T.Group();
  scene.add(group);
  const glow=haloTexture(),bulbs=new T.Group();
  const flare=(parent,x,y,z,w,h,col)=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
    sprite.position.set(x,y,z);sprite.scale.set(w,h,1);
    parent.add(sprite);return sprite;
  };
  group.add(bulbs);
  const glass=new T.MeshBasicMaterial({color:0xffecad});
  const globe=new T.SphereGeometry(.091,10,7);
  for(let j=0;j<=18;j++){
    const x=j-7,y=3.445-Math.sin(j%6*Math.PI/6)*.45;
    const bulb=new T.Mesh(globe,glass);
    bulb.position.set(x,y,-2.90);
    bulbs.add(bulb);
    flare(bulbs,x,y,-2.84,1.04,1.04,0xff8c23);
  }
  const tents=[];
  for(const [x,z] of [[-3,-6.6],[5,-5.8]]){
    const lamp=new T.PointLight(0xff9928,0,6,1.55);
    lamp.position.set(x,1.28,z);group.add(lamp);
    tents.push(lamp);
  }
  const hearths=[];
  const stoneGeom=new T.DodecahedronGeometry(1,0);
  const stoneMat=new T.MeshStandardMaterial({color:0x574337,flatShading:true});
  const bark=new T.MeshStandardMaterial({color:0x331808,flatShading:true});
  const endMat=new T.MeshStandardMaterial({color:0xad4d1e,emissive:0x992100});
  const logGeom=new T.CylinderGeometry(.087,.10,1.03,9);
  for(const [x,z,size] of [[-3.64,1.35,1.08],[3.74,-1.22,.82]]){
    const pit=new T.Group();
    group.add(pit);pit.position.set(x,.022,z);pit.scale.setScalar(size);
    for(let j=0;j<15;j++){
      const angle=j*Math.PI*2/15;
      const rock=new T.Mesh(stoneGeom,stoneMat);
      rock.position.set(Math.cos(angle)*.68,.095,Math.sin(angle)*.68);
      rock.rotation.set(j,j*1.66,0);
      rock.scale.set(.175,.135+.04*Math.cos(j),.17);
      pit.add(rock);
    }
    for(let j=0;j<6;j++){
      const angle=j*Math.PI/3;
      const log=new T.Mesh(logGeom,[bark,endMat,endMat]);
      log.position.set(.19*Math.cos(angle),.163+.033*j,.19*Math.sin(angle));
      log.rotation.set(1.28,angle,0,'YXZ');
      pit.add(log);
    }
    const light=new T.PointLight(0xff761e,0,7,1.72);
    light.position.set(0,1.02,0);pit.add(light);
    const plume=new T.Group();pit.add(plume);
    // Curved tapered tongues with independent, travelling tip displacement.
    const flame=new T.Mesh(new T.CylinderGeometry(.013,.19,1,9,9,true),new T.ShaderMaterial({
      side:T.DoubleSide,transparent:true,depthWrite:false,
      uniforms:{t:{value:0}},
      vertexShader:`uniform float t;
        varying float v;
        void main(){
          v=position.y+.5;
          float a=float(gl_InstanceID)*2.4;
          float beat=t*(5.5+sin(a))+a-v*4.;
          float s=.5+.4*cos(a*1.3);
          vec3 p=position;
          p.xz*=1.+.75*sin(v*3.14);
          p.xz+=vec2(cos(a),sin(a))*s*.39;
          p.x+=v*v*(.135*sin(beat)+.115*sin(beat*1.7)+.106);
          p.z+=v*v*(.141*cos(beat));
          p.y=.19+v*(1.3-.84*s+.17*sin(beat)+.105*cos(beat*1.7));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`varying float v;
        void main(){
          vec3 c=mix(vec3(1.,.97,.43),vec3(1.,.49,.025),smoothstep(.16,.62,v));
          c=mix(c,vec3(1.,.16,.009),smoothstep(.43,.95,v));
          gl_FragColor=vec4(c,1.-smoothstep(.36,1.,v));
        }`
    }));
    const tongues=new T.InstancedMesh(flame.geometry,flame.material,12);
    tongues.frustumCulled=false;plume.add(tongues);
    const bloom=flare(plume,0,.74,.36,3.65,3.3,0xff5906);
    const sparks=new T.BufferGeometry();
    const coords=new T.Float32BufferAttribute(new Float32Array(36*3),3);
    sparks.setAttribute('position',coords);
    const motes=new T.Points(sparks,new T.PointsMaterial({color:0xffb749,size:.028,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    motes.frustumCulled=false;plume.add(motes);
    hearths.push({plume,flame,light,bloom,coords,size});
  }
  return (time,night,end,z)=>{
    group.visible=night>.005;
    if(!group.visible)return;
    group.position.set(end,0,z);
    const ignition=T.MathUtils.smoothstep(night,.09,.63);
    bulbs.visible=night>.28;
    for(const lamp of tents)lamp.intensity=night*16;
    hearths.forEach(({plume,flame,light,bloom,coords,size},index)=>{
      const t=time+index*4.78;
      const intensity=1+.117*Math.sin(t*8.67)+.09*Math.sin(t*17.3)+.063*Math.sin(t*13.71);
      plume.scale.setScalar(ignition);
      light.intensity=32*size*intensity*ignition;
      bloom.material.opacity=.65*intensity;
      flame.material.uniforms.t.value=t;
      for(let i=0;i<coords.count;i++){
        const a=(i*.618+t*(.34+.12*Math.cos(i)))%1;
        const y=a*(1.4+Math.sin(i*39)*.7);
        coords.setXYZ(i,.18*Math.cos(i*76+3*a)+.24*y*y,.39+y,.32*Math.sin(i*17+a*5));
      }
      coords.needsUpdate=true;
    });
  };
}
