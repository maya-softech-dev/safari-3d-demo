import * as THREE from 'three';

const {cos,sin,PI,hypot,atan2}=Math, TAU=2*PI;
const linear = hex => new THREE.Color(hex).toArray();
const ink=linear(0x221812), cream=linear(0xfffcf3), chalk=linear(0xfff9ea), umber=linear(0x4d3020);
const iris=linear(0xb87a36), tip=linear(0x302828), horn=linear(0x5a402c);
const ringCache={};
function circle(n){
  if(!ringCache[n]) ringCache[n]=Array.from({length:n+1},(_,i)=>[cos(i*TAU/n-PI),sin(i*TAU/n-PI)]);
  return ringCache[n];
}
// A repeatable hide, with a clean edge for the unspotted portions of the animal.
function coat(){
  const n=512, pixels=new Uint8Array(n*n*4).fill(255);
  let state=881;
  const rand=()=>((state=state*16807%2147483647)/2147483647);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    if(rand()<.075) continue;
    const x=32*i+9+rand()*14,y=32*j+9+rand()*14;
    const a=5.3+rand()*4.4,b=a*(.8+rand()*.5);
    for(let u=Math.max(1,Math.floor(x-12));u<Math.min(n-1,x+12);u++)
    for(let v=Math.max(1,Math.floor(y-13));v<Math.min(n-1,y+13);v++){
      const r=hypot((u-x)/a,(v-y)/b);
      if(r>1.05) continue;
      const tint=Math.max(0,Math.min(1,(r-.93)*8));
      const k=4*(u+v*n);
      pixels[k]=3+252*tint;pixels[k+1]=5+250*tint;pixels[k+2]=6+249*tint;
    }
  }
  const map=new THREE.DataTexture(pixels,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Each row stores horizontal reach, height and angle of the foot's long bone.
// The contact interval stays level while the hoof travels backwards under the body.
const fore=[
 [.678,.496,1.06],[.598,.284,.76],[.415,.065,.5],[.225,.048,.23],
 [-.08,.048,-.03],[-.37,.085,-.58],[-.465,.275,-1.91],[-.32,.385,-2.37],
 [-.188,.415,-2.15],[.035,.392,-1.73],[.302,.382,-.85],[.546,.435,.24]
];
const hind=[
 [-.727,.481,-1.26],[-.56,.373,-.92],[-.235,.265,-.45],[.085,.225,.38],
 [.35,.225,.86],[.475,.175,1.12],[.49,.105,1.04],[.315,.052,.83],
 [.01,.048,.45],[-.305,.048,-.09],[-.53,.17,-.64],[-.68,.37,-1.05]
];
function gait(keys,phase){
  const f=(phase-Math.floor(phase))*12, i=Math.floor(f), t=f-i;
  return keys[i].map((b,k)=>{
    const a=keys[(i+11)%12][k],c=keys[(i+1)%12][k],d=keys[(i+2)%12][k];
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a)));
  });
}

// All body sections are longitudinal ring sweeps. The first pose builds the
// topology, pigment and UVs once. Each later pose updates only the ring vertices.
export function createRunner(kind){
  const cat=kind==='cheetah',group=new THREE.Group();
  const fur=linear(cat?0xffb53d:0xbc5823), back=linear(cat?0xea8821:0x833510);
  const belly=linear(cat?0xffefca:0xfffefa), light=linear(cat?0xffcd71:0xe79046);
  const geometry=new THREE.BufferGeometry();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.81,map:cat?coat():null});
  material.fog=false;
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Low sunlight catches the back and upper outline of each running animal.
      float fresnel=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.0);
      float rim=fresnel*smoothstep(-.28,.7,normal.y-normal.x*.53);
      outgoingLight=outgoingLight*1.28+vec3(1.32,.78,.26)*rim;
      #include <opaque_fragment>
    `);
  };
  const mesh=new THREE.Mesh(geometry,material);
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh); group.name=kind;
  const indices=[],colors=[],uvs=[],initial=[];
  let data=initial,cursor=0,cold=true;
  // A row is [x,y,z,profile radius,lateral radius,optional colour].
  function tube(rows,paint,n=10,dots=0){
    const trig=circle(n);
    let distance=0;
    for(let j=0;j<rows.length;j++){
      const p=rows[j],a=rows[j-1]||p,b=rows[j+1]||p;
      const [x,y,z,r,w=r]=p;
      let tx=b[0]-a[0],ty=b[1]-a[1];
      const length=hypot(tx,ty)||1;
      tx/=length;ty/=length;
      if(cold) distance+=hypot(x-a[0],y-a[1],z-a[2]);
      for(let k=0;k<=n;k++){
        const [c,s]=trig[k];
        if(cold){
          const color=p[5]||(typeof paint==='function'?paint(j,c,s):paint);
          colors.push(...color);
          if(dots){
            uvs.push(.16+distance/.93,dots*k/n);
          } else uvs.push(.001,.001);
          if(j && k<n){
            const hi=cursor/3,lo=hi-n-1;
            indices.push(lo,lo+1,hi,hi,lo+1,hi+1);
          }
        }
        data[cursor++]=x-r*ty*c;data[cursor++]=y+r*tx*c;data[cursor++]=z+w*s;
      }
    }
  }
  function smooth(rows){
    const result=[];
    for(let i=0;i<rows.length-1;i++){
      const a=rows[i-1]||rows[i],b=rows[i],c=rows[i+1],d=rows[i+2]||c;
      result.push(b);
      const half=[];
      for(let k=0;k<5;k++)half.push((9*(b[k]+c[k])-a[k]-d[k])/16);
      result.push(half);
    }
    result.push(rows[rows.length-1]);
    return result;
  }
  function oval(x,y,z,a,b,d,color){
    const rows=[];
    for(let i=0;i<=6;i++){
      const t=i*PI/6;
      rows.push([x-a*cos(t),y,z,b*sin(t),d*sin(t)]);
    }
    tube(rows,color,10);
  }
  function update(phase,turn=0,hop=0){
    cursor=0;
    const t=TAU*phase, stride=cos(t), lift=cos(t*2+.2), pitch=sin(t+.08);
    const swing=cat?.087:.026;
    const hipX=-(cat?.322:.327)-swing*stride;
    const shoulderX=(cat?.318:.33)+swing*stride;
    const y=(cat?.727:.78)+lift*(cat?.065:.082);
    const hip=y+.025+pitch*.053,shoulder=y-.024-pitch*.054;
    const arched=(cat?.082:.018)*(1-stride);
    const mid=y+arched;
    const flank=(j,c)=>{
      j=j/2;
      if(cat) return c<-.6?belly:c<-.32?light:c>.6?back:fur;
      if(j===1||j===2) return c<.12?cream:fur;
      return c<-.38?chalk:c<-.02 && j<9?ink:c>.7?back:fur;
    };
    tube(smooth([
      [hipX-.138,hip-.012,0,0,0],[hipX-.117,hip-.01,0,.089,.063],
      [hipX-.076,hip,0,.135,.097],[hipX,hip,0,.15,.121],
      [hipX*.65,hip*.54+mid*.46,0,.126,.108],
      [hipX*.26,mid-.006,0,.125,.101],
      [.032,mid-.034,0,.152,.124],
      [shoulderX*.52,(mid+shoulder)*.5-.032,0,.173,.146],
      [shoulderX*.84,shoulder,0,.194,.147],
      [shoulderX+.035,shoulder+.006,0,.165,.123],
      [shoulderX+.104,shoulder+.022,0,.113,.09],
      [shoulderX+.15,shoulder+.031,0,0,0]
    ]),flank,28,cat?1:0);

    // A counterbalancing tail trails the rotation of the pelvis.
    if(cat){
      const tail=[];
      let x=hipX-.068,h=hip+.033;
      for(let i=0;i<=32;i++){
        const f=i/32;
        const direction=-.46+.57*f+.29*sin(t-.7-3*f)+.15*sin(f*7);
        x-=.03*cos(direction);h+=.03*sin(direction);
        const r=i===32?0:.027+.016*(1-f)+.008*sin(f*PI*2);
        const pigment=i>29?cream:i>17 && (i%4)<2?ink:fur;
        tail.push([x,h,.11*sin(phase*PI-f*3)*f-turn*1.45*f*f,r,r,pigment]);
      }
      tube(tail,fur,10,.22);
    }else{
      const x=hipX-.076;
      tube([[x,hip+.06,0,.023],[x-.058,hip+.035,0,.027],[x-.125,hip-.045,0,.026],
        [x-.142,hip-.15+.046*sin(t),.03*sin(t),0]],ink,8);
    }

    for (const side of [-1,1]) for(const rear of [true,false]){
      const sign=rear?1:-1;
      const stagger=side*(cat?.046:.02)*(rear?1:-1);
      const [reach,clearance,angle]=gait(rear?hind:fore,phase+stagger+(rear?(cat?-.048:-.097):0));
      const ax=rear?hipX:shoulderX,ay=rear?hip:shoulder;
      const az=side*(rear?.092:.098);
      const footX=ax+reach*(cat?1:.83)+hop*(rear?-.62:.57),footY=Math.max(.048,clearance+hop*.37);
      const cannon=cat?(rear?.207:.177):.268;
      const ankleX=footX-cannon*sin(angle),ankleY=footY+cannon*cos(angle);
      const dx=ankleX-ax,dy=ankleY-ay,d=hypot(dx,dy);
      const upper=cat?.305:.283,lower=cat?.317:.291;
      const along=Math.min(d*.52,(upper*upper-lower*lower+d*d)/(2*d));
      const offset=sign*Math.sqrt(Math.max(.0002,upper*upper-along*along));
      const kx=ax+(dx*along-dy*offset)/d,ky=ay+(dy*along+dx*offset)/d;
      const kz=az*1.24;
      const r=rear?.095:.078;
      const paw=cat?.024:.015;
      const thigh=cat?fur:rear?light:fur;
      tube(smooth([[ax,ay+.078,az,0,0],
        [ax,ay+.045,az,r*.81,r*.65],[ax,ay,az,r*1.04,r*.85],
        [ax*.64+kx*.36,ay*.64+ky*.36,kz,r,r*.72],
        [kx*.84+ax*.16,ky*.84+ay*.16,kz,r*.63,r*.56],
        [kx,ky,kz,r*.46,r*.44],[kx+dx*.04,ky+dy*.04,kz,0,0]
      ]),thigh,12,cat?.49:0);
      const shin=cat?.042:.029;
      tube([[kx,ky+.025,kz,0],[kx,ky,kz,shin*1.15],
        [kx*.7+ankleX*.3,ky*.7+ankleY*.3,kz,shin],
        [kx*.28+ankleX*.72,ky*.28+ankleY*.72,kz,shin*.61],
        [ankleX,ankleY,kz,paw*1.32],[ankleX+(ankleX-kx)*.06,ankleY+(ankleY-ky)*.06,kz,0]
      ],cat?light:rear?cream:light,10,cat?.27:0);
      oval(kx,ky,kz,shin*1.08,shin*1.12,shin*1.06,thigh);
      oval(ankleX,ankleY,kz,paw*1.33,paw*1.38,paw*1.29,cat?light:cream);
      const shank=cat?light:cream;
      tube([[ankleX-.02*sin(angle),ankleY+.02*cos(angle),kz,0],
        [ankleX,ankleY,kz,paw*1.22],
        [(ankleX+footX)*.5,(ankleY+footY)*.5,kz,paw*.86],
        [footX,footY,kz,paw],[footX+.01*sin(angle),footY-.01*cos(angle),kz,0]
      ],shank,8,cat?.19:0);
      const toeBend=Math.max(0,Math.min(1,(footY-.06)*7));
      const toe=toeBend*(Math.max(-1.96,angle-1.28));
      const toeX=footX+cos(toe)*(cat?.044:.029),toeY=footY+sin(toe)*.036-.017;
      const pad=cat?.031:.021;
      oval(footX,footY,kz,pad,pad,pad,cat?light:tip);
      tube([[footX-.015*cos(toe),footY-.015*sin(toe),kz,0],[footX,footY,kz,pad,pad*1.13],
        [toeX,toeY,kz,pad,pad*1.13],[toeX+.017*cos(toe),toeY+.017*sin(toe),kz,pad*.75],[toeX+.023*cos(toe),toeY+.023*sin(toe),kz,0]
      ],cat?belly:tip,10);
    }

    const hx=shoulderX+(cat?.324:.274),hy=shoulder+(cat?.102:.285)+.04*pitch-.027*lift+hop*.23;
    const neckX=(shoulderX+hx)*.5, neckY=(shoulder+hy)*.5+.042;
    tube([[shoulderX-.068,shoulder+.055,0,0],
      [shoulderX,shoulder+.055,0,.105,.112],
      [neckX,neckY,0,cat?.104:.083,cat?.095:.069],
      [hx-.06,hy+.011,0,cat?.092:.066,.061],[hx,hy,0,.063,.052],
      [hx+.037,hy,0,0]
    ],(j,c)=>c<-.3?belly:c>.8?back:fur,16,cat?.63:0);
    function head(rows,paint,n=10,dots=0){
      for(const p of rows){p[0]+=hx;p[1]+=hy}
      tube(rows,paint,n,dots);
    }
    if(cat){
      head([[-.119,0,0,0],[-.083,.001,0,.082,.076],[-.039,.008,0,.108,.097],
        [.01,.006,0,.11,.103],[.062,.001,0,.09,.091],[.099,-.018,0,.063,.062],
        [.137,-.035,0,.041,.055],[.157,-.034,0,.023,.041],[.16,-.034,0,0]
      ],(j,c)=>c<-.34?cream:j>4?light:fur,22,0);
      oval(hx+.152,hy-.016,0,.018,.015,.038,ink);
      oval(hx+.102,hy-.066,0,.044,.021,.047,cream);
    }else{
      head([[-.082,0,0,0],[-.06,0,0,.077,.065],[0,.003,0,.102,.081],
        [.06,0,0,.078,.065],[.12,-.037,0,.056,.051],[.165,-.061,0,.038,.041],
        [.191,-.066,0,.02,.028,ink],[.198,-.067,0,0]
      ],(j,c)=>c<-.24?chalk:c<.22?umber:c<.53?cream:fur,24);
      oval(hx+.179,hy-.052,0,.02,.017,.036,ink);
    }
    for(const s of [-1,1]){
      const ex=cat?.062:.035,ey=cat?.026:.022,ez=cat?.091:.072;
      oval(hx+ex,hy+ey,s*ez,.023,.016,.011,ink);
      oval(hx+ex+.003,hy+ey,s*(ez+.005),.013,.012,.008,iris);
      oval(hx+ex+.006,hy+ey,s*(ez+.01),.007,.009,.005,ink);
      oval(hx+ex+.01,hy+ey+.004,s*(ez+.013),.004,.004,.003,chalk);
      if(cat){
        oval(hx-.016,hy+.03,.099*s,.009,.008,.005,ink);
        oval(hx-.038,hy+.002,.096*s,.007,.006,.005,ink);
        oval(hx-.012,hy-.003,.098*s,.006,.007,.005,ink);
        oval(hx+.017,hy+.063,.089*s,.007,.006,.005,ink);
        oval(hx+.024,hy+.01,.098*s,.006,.007,.005,ink);
        oval(hx+.006,hy+.106,.025*s,.008,.005,.007,ink);
        oval(hx+.035,hy+.099,.011*s,.006,.004,.006,ink);
        oval(hx+.122,hy-.026,.059*s,.003,.002,.002,ink);
        oval(hx+.115,hy-.019,.059*s,.003,.002,.002,ink);
        head([[.067,.023,.089*s,.007],[.081,.002,.078*s,.008],
          [.092,-.016,.073*s,.007],[.103,-.042,.06*s,.006],[.119,-.057,.053*s,0]
        ],ink,7);
        head([[.089,-.059,.057*s,.003],[.125,-.056,.054*s,.003],[.147,-.049,.043*s,.002]],ink,6);
        oval(hx-.053,hy+.083,s*.061,.039,.043,.031,ink);
        oval(hx-.051,hy+.089,s*.08,.028,.027,.016,back);
        oval(hx-.068,hy+.101,s*.084,.012,.012,.012,cream);
      }else{
        head([[-.019,.053,s*.043,.016],[-.076,.087,s*.079,.034,.023],
          [-.126,.112,s*.122,.028,.019],[-.175,.131+.014*sin(t),s*.146,0]
        ],back,10);
        const hornRows=[];
        for(let i=0;i<=26;i++){
          const f=i/26;
          const rad=(.024+(i%2)*.004)*(1-f**1.5);
          hornRows.push([-.024-.171*f+.09*f**4,.073+.31*f,.041*s+.041*s*f,rad,rad,i%2?horn:tip]);
        }
        head(hornRows,tip,10);
      }
    }
    if(cold){
      data=new Float32Array(initial);
      geometry.setAttribute('position',new THREE.BufferAttribute(data,3).setUsage(THREE.DynamicDrawUsage));
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
      geometry.setIndex(indices);
      geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.67,0),1.85);
      initial.length=colors.length=indices.length=uvs.length=0;
      cold=false;
    }
    geometry.attributes.position.needsUpdate=true;
    geometry.computeVertexNormals();
  }
  update(0);
  return {group,update};
}
