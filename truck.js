import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// World units are metres. X points towards the bonnet. Build each piece around
// its real mounting point so a single transform can lift and turn it.
export function createTruck() {
  const group = new THREE.Group();
  const V = THREE.Vector3, half = Math.PI / 2, pi = Math.PI, sides = [-1,1];
  const paint=0x536342, edge=0x758058, trim=0x333f2f, canvas=0xd6b47a,
    ivory=0xffedb7, ochre=0xe0a044, tyre=0x191c1c, tread=0x232628,
    black=0x101314, steel=0x454c4b, alloy=0x9ca59e, leather=0x965027,
    seam=0x543323, red=0xc4311d;
  const satin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.69,metalness:.09});
  const rubber=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});
  const glass=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.15,side:THREE.DoubleSide,transparent:true,opacity:.08,depthWrite:false});
  const beam=new THREE.MeshStandardMaterial({vertexColors:true,emissive:0xffce82,emissiveIntensity:.52,roughness:.15});
  const parts=[], rollers=[];
  let current;
  function part(name,x,y,z,from,to,offset,angles) {
    const pivot=new V(x,y,z), node=new THREE.Group();
    node.name=name;
    group.add(node);
    current={node,pivot,from,to,offset:new V(...offset),angles,batches:new Map()};
    parts.push(current);
    return node;
  }
  function piece(color,geometry,x,y,z,rotation,mat=satin) {
    if(geometry.index)geometry=geometry.toNonIndexed();
    if(rotation?.isQuaternion)geometry.applyQuaternion(rotation);
    else if(rotation) geometry.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)));
    geometry.translate(x-current.pivot.x,y-current.pivot.y,z-current.pivot.z);
    geometry.deleteAttribute('uv');
    const c=new THREE.Color(color), colors=new Float32Array(geometry.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3){colors[i]=c.r;colors[i+1]=c.g;colors[i+2]=c.b;}
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    if(!current.batches.has(mat))current.batches.set(mat,[]);
    current.batches.get(mat).push(geometry);
  }
  const box=(c,x,y,z,w,h,d,r=0,rot,mat)=>piece(c,r?new RoundedBoxGeometry(w,h,d,1,r):new THREE.BoxGeometry(w,h,d),x,y,z,rot,mat);
  const cyl=(c,x,y,z,r,len,axis='y',n=16,mat)=>piece(c,new THREE.CylinderGeometry(r,r,len,n),x,y,z,axis==='z'?[half,0,0]:axis==='x'?[0,0,half]:null,mat);
  function rod(c,from,to,r=.02,n=8) {
    const a=new V(...from),b=new V(...to),dir=b.clone().sub(a),q=new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),dir.clone().normalize());
    piece(c,new THREE.CylinderGeometry(r,r,dir.length(),n),...a.lerp(b,.5).toArray(),q);
  }
  function lamp(x,y,z,r,c=ivory){
    cyl(black,x,y,z,r,.108,'x',20);
    cyl(alloy,x+.055,y,z,r*.86,.02,'x',20);
    cyl(c,x+.07,y,z,r*.72,.016,'x',20,beam);
  }
  // The custom door wordmark is geometry, readable from either side.
  function lettering(x,y,z,k) {
    const A=[[0,0,.32,1],[.32,1,.64,0],[.12,.37,.52,.37]];
    const strokes=[
      [[.6,1,.1,1],[.1,1,0,.87],[0,.87,0,.6],[0,.6,.6,.4],[.6,.4,.6,.12],[.6,.12,.5,0],[.5,0,0,0]],
      A, [[0,0,0,1],[0,1,.56,1],[0,.52,.46,.52]], A,
      [[0,0,0,1],[0,1,.48,1],[.48,1,.6,.87],[.6,.87,.6,.61],[.6,.61,.48,.5],[.48,.5,0,.5],[.25,.5,.63,0]],
      [[0,0,0,1]]
    ];
    const scale=.139;
    strokes.forEach((letter,i)=>letter.forEach(([a,b,c,d])=>{
      const start=[0,.85,1.76,2.52,3.42,4.32][i];
      const p=u=>x+k*(start+u-2.16)*scale;
      rod(ivory,[p(a),y+b*scale,z],[p(c),y+d*scale,z],.012,6);
    }));
  }
  // Chassis, transfer case, prop shaft, springs and axle carriers.
  part('Ladder frame',0,.45,0,0,1,[0,0,0],[0,0,0]);
  for(const k of sides){
    box(steel,0,.465,.53*k,4.43,.15,.1);
    box(black,0,.55,.58*k,4.36,.055,.095);
    box(steel,k*2.19,.565,0,.16,.145,1.97,.028);
    box(black,k*2.19,.627,0,.167,.036,1.93,.014);
    for(const side of sides){
      box(tyre,k*2.19,.552,side*.96,.19,.167,.16,.035);
      box(red,k*2.22,.46,side*.57,.08,.1,.044,.018);
      cyl(steel,k*1.39,.44,side*.46,.066,.43,'z');
      for(let i=0;i<5;i++)cyl(i%2?black:ochre,k*1.39,.37+i*.057,side*.56,.085,.036);
    }
    cyl(black,k*1.39,.44,0,.104,1.52,'z');
    cyl(steel,k*1.39,.44,0,.173,.35,'z');
    cyl(alloy,k*1.39,.44,0,.19,.055,'z');
    box(steel,k*.61,.445,0,.14,.13,1.17);
  }
  cyl(black,0,.435,0,.073,2.95,'x');
  box(steel,.76,.51,0,.62,.34,.56,.07);
  box(black,-.56,.505,.22,.9,.255,.52,.04);
  cyl(steel,-1.23,.36,-.37,.072,1.63,'x');
  cyl(black,-1.95,.36,-.37,.055,.63,'x');
  // Off-road wheels share the same geometry, including lugs and staggered treads.
  const wheel = part('Front wheel',1.39,.453,.874,.1,.52,[.39,.34,1.74],[.05,.42,.26]);
  const wx=1.39,wy=.453,wz=.874;
  cyl(tyre,wx,wy,wz,.427,.274,'z',32,rubber);
  for(const k of sides){
    piece(tread,new THREE.TorusGeometry(.344,.075,8,32),wx,wy,wz+k*.083,null,rubber);
    piece(tyre,new THREE.TorusGeometry(.297,.02,5,32),wx,wy,wz+k*.138,null,rubber);
    cyl(steel,wx,wy,wz+k*.143,.244,.035,'z',24);
    cyl(canvas,wx,wy,wz+k*.15,.226,.035,'z',24);
    cyl(trim,wx,wy,wz+k*.172,.106,.049,'z');
    cyl(alloy,wx,wy,wz+k*.199,.07,.025,'z');
    for(let i=0;i<8;i++){
      const a=i*pi*.25,dx=Math.cos(a),dy=Math.sin(a);
      cyl(black,wx+dx*.168,wy+dy*.168,wz+k*.168,.035,.01,'z',8);
      cyl(ivory,wx+dx*.089,wy+dy*.089,wz+k*.2,.013,.016,'z',6);
    }
    for(let n=0;n<30;n++){
      const a=(n+k*.14)*pi/15;
      box(tread,wx+Math.cos(a)*.433,wy+Math.sin(a)*.433,wz+k*.075,.039,.067,.158,0,[0,0,a,'ZXY'],rubber);
    }
  }
  function finish(p){
    for(const [material,geometries] of p.batches){
      const mesh=new THREE.Mesh(mergeGeometries(geometries),material);
      mesh.castShadow=material!==glass; mesh.receiveShadow=true;
      p.node.add(mesh);
    }
    p.batches.clear();
  }
  finish(current);
  rollers.push(wheel);
  for(const [k,s] of [[-1,1],[1,-1],[-1,-1]]){
    const lag=(k<0?.075:0)+(s<0?.04:0);
    const node=part('All-terrain wheel',k*1.39,.453,s*.874,.1+lag,.52+lag,[k*.39,.34,s*1.74],[.05*s,.42*k,.26*k]);
    wheel.children.forEach(mesh=>node.add(mesh.clone()));
    rollers.push(node);
  }
  const spare=part('Spare wheel',-2.268,1.29,-.18,.44,.79,[-.43,1.12,0],[0,.3,-.14]);
  const spareMount=wheel.clone();
  spareMount.rotation.y=-half;
  spareMount.scale.setScalar(.95);
  spare.add(spareMount);

  // Tub and clamshell bonnet. Raised arches leave clearance for suspension.
  part('Body tub',0,.875,0,.02,.44,[0,.79,0],[0,-.09,.037]);
  box(trim,0,.637,0,4.2,.138,1.34,.036);
  box(paint,-.04,.814,0,4.17,.302,1.36,.043);
  box(black,-.33,.944,0,3.51,.063,1.57);
  box(paint,1.452,1.044,0,1.39,.466,1.403,.032);
  box(trim,1.44,1.299,0,1.343,.056,1.359,.024);
  box(paint,1.44,1.348,0,1.37,.086,1.413,.045);
  box(edge,1.29,1.393,0,.986,.045,.846,.022);
  box(paint,-2.029,1.102,0,.128,.92,1.824,.034);
  box(trim,-2.125,1.197,0,.08,.727,1.26,.026);
  box(black,-2.143,1.339,-.158,.164,.205,.225);
  box(paint,-.04,.804,0,1.6,.401,1.758,.039);
  for(const k of sides){
    // Fender caps and wheel arches
    for(const end of sides){
      const x=end*1.39;
      box(paint,x,1.088,k*.819,1.34,.149,.414,.053);
      box(trim,x,1.019,k*1.006,.873,.068,.088,.02);
      for(const side of sides){
        rod(trim,[x+.426*side,1.024,k*1.007],[x+.588*side,.825,k*1.007],.043);
        rod(trim,[x+.588*side,.825,k*1.007],[x+.598*side,.623,k*1.007],.04);
      }
      box(tyre,x-.532,.491,k*.84,.044,.403,.343,0,[0,0,-.12]);
    }
    box(paint,2.036,.889,k*.764,.208,.493,.412,.038);
    box(paint,-2.017,.906,k*.764,.161,.502,.391,.032);
    box(paint,-1.579,1.348,k*.863,.93,.39,.155,.033);
    box(canvas,-1.584,1.48,k*.948,.867,.083,.024);
    box(steel,-1.537,1.561,k*.87,1.008,.054,.157,.023);
    box(red,-2.116,1.244,k*.779,.055,.187,.146,.021);
    box(ochre,-2.116,1.384,k*.779,.057,.082,.146,.015);
    box(trim,-.013,.59,k*.947,1.537,.077,.276,.03);
    for(let j=0;j<3;j++) box(alloy,-.017,.634,k*(.917+j*.057),1.498,.012,.021);
    box(paint,.773,1.13,k*.824,.162,.466,.208,.028);
    box(black,.863,1.197,k*.936,.065,.192,.042);
    for(let j=0;j<5;j++)box(steel,1.004+j*.065,1.242,k*.711,.034,.092,.025,0,[0,0,.11]);
    // Front combi lamps and bull bar
    lamp(2.14,.941,k*.763,.135);
    cyl(ochre,2.161,1.087,k*.91,.046,.047,'x');
    rod(steel,[2.285,.579,k*.531],[2.284,1.172,k*.531],.043);
    rod(steel,[2.26,.95,k*.531],[2.25,.95,k*.977],.025);
    rod(steel,[2.25,.95,k*.977],[2.217,.601,k*.983],.023);
    lamp(2.274,.759,k*.325,.101);
  }
  box(black,2.145,1,0,.068,.559,1.143,.025);
  for(let n=0;n<10;n++)box(steel,2.19,.768+n*.052,0,.037,.022,1.11);
  for(const k of sides)box(alloy,2.169,.98,.588*k,.05,.57,.041);
  rod(steel,[2.285,1.172,-.532],[2.285,1.172,.532],.043);
  box(ivory,2.303,.603,0,.025,.103,.44,.012);
  box(trim,2.31,1.176,0,.05,.099,.307,.022);
  box(ivory,2.337,1.176,0,.012,.039,.21);
  // Recovery can and rear ladder
  box(ochre,-2.168,1.164,.593,.149,.506,.322,.031);
  for(const k of sides)rod(seam,[-2.248,.973,.593-k*.118],[-2.248,1.36,.593+k*.118],.017);
  box(trim,-2.253,1.08,.593,.03,.039,.345);
  box(black,-2.188,1.439,.68,.081,.061,.088);

  // Open sides. The two low doors release individually, along with the rear safety rails.
  for(const k of sides){
    part('Half door',.234,1.12,k*.89,.38,.79,[.03,.777,k*1.417],[k*.1,k*.34,-.06]);
    box(trim,.213,1.12,k*.872,.963,.518,.133,.031);
    box(paint,.212,1.102,k*.925,.922,.485,.052,.021);
    box(canvas,.212,1.272,k*.957,.91,.078,.016);
    box(black,.21,1.383,k*.884,.974,.061,.16,.027);
    box(black,-.155,1.275,k*.979,.158,.046,.041,.01);
    box(ochre,.206,.895,k*.959,.89,.021,.017);
    for(const y of [.973,1.233])box(steel,.66,y,k*.973,.112,.055,.047);
    lettering(.202,1.007,k*.959,k);
    box(paint,-.725,1.039,k*.885,.887,.178,.108,.024);
    box(canvas,-.725,1.093,k*.944,.886,.044,.02);
    for(const y of [1.147,1.34]) rod(steel,[-1.226,y,k*.906],[-.237,y,k*.906],.029);
    rod(steel,[-.345,.81,k*.906],[-.345,1.347,k*.906],.033);
    rod(steel,[-.884,.88,k*.906],[-.884,1.347,k*.906],.033);
  }

  part('Leather seats and dash',-.39,1.34,0,.23,.64,[-.06,1.383,-.03],[-.05,.1,-.027]);
  for(let row=0;row<3;row++){
    const x=.24-.873*row,y=1.092+.109*row;
    box(steel,x,y-.137,0,.364,.233+row*.036,1.366,.034);
    for(const k of sides){
      const z=.416*k;
      box(seam,x,y,z,.521,.139,.657,.056);
      box(leather,x,y+.056,z,.54,.102,.654,.042);
      box(seam,x-.27,y+.33,z,.161,.63,.659,.07,[0,0,.105]);
      box(leather,x-.214,y+.348,z,.114,.556,.629,.053,[0,0,.105]);
      for(let i=0;i<3;i++)box(seam,x-.137-i*.013,y+.227+i*.121,z,.021,.011,.483);
      box(leather,x-.312,y+.673,z,.159,.163,.359,.058);
    }
  }
  box(black,.761,1.266,0,.302,.25,1.572,.037);
  box(steel,.586,1.256,0,.082,.146,.571,.021);
  for(let n=0;n<4;n++)cyl(n===0?red:black,.544,1.26,n*.1-.15,.034,.03,'x');
  rod(black,[.702,1.22,.418],[.496,1.402,.418],.034);
  piece(black,new THREE.TorusGeometry(.17,.018,6,24),.488,1.416,.418,[0,half,-.55,'ZYX']);
  rod(black,[.49,1.416,.25],[.49,1.416,.586],.022);

  part('Windshield and cage',-.51,1.782,0,.48,.81,[.14,1.596,.06],[.04,-.11,.055]);
  box(0x9fd9da,.716,1.846,0,.021,.89,1.631,0,[0,0,.21],glass);
  box(steel,.726,1.845,0,.05,.931,.035,0,[0,0,.21]);
  box(trim,.804,1.413,0,.131,.11,1.799,.015);
  box(trim,.616,2.284,0,.115,.084,1.805,.021);
  for(const k of sides){
    box(trim,.724,1.847,k*.841,.087,.964,.09,.02,[0,0,.21]);
    rod(black,[.843,1.458,.825*k],[.762,1.707,.185*k],.012);
    rod(steel,[.739,1.626,k*.844],[.812,1.674,k*1.069],.023);
    box(black,.818,1.718,k*1.103,.104,.229,.153,.04);
    box(alloy,.762,1.718,k*1.103,.01,.184,.11);
    for(const x of [-.252,-1.067,-1.986]){
      rod(trim,[x,1.051,k*.842],[x,2.324,k*.842],.036);
      rod(trim,[x,2.292,.842],[x,2.292,-.842],.032);
    }
    rod(trim,[-1.982,2.286,k*.842],[.63,2.286,k*.842],.037);
    rod(trim,[-1.98,1.891,k*.839],[-1.641,2.284,k*.839],.027);
  }
  // Canvas rolls, stitched hems and a tubular luggage rack
  part('Sun canopy',-.674,2.367,0,.575,.927,[0,1.941,0],[-.061,.134,.026]);
  box(seam,-.69,2.324,0,3.047,.058,1.971,.03);
  box(canvas,-.69,2.401,0,3.043,.143,1.983,.07);
  box(ivory,-.717,2.465,0,2.884,.042,1.885,.019);
  for(const k of sides){
    cyl(canvas,-.733,2.236,k*.959,.069,2.829,'x');
    for(const x of [-1.952,-1.329,-.702,-.099,.489])cyl(seam,x,2.236,k*.961,.073,.05,'x',12);
    rod(steel,[-2.073,2.615,k*.751],[.578,2.615,k*.751],.024);
    for(const x of [-2.073,-.765,.578]){
      rod(steel,[x,2.462,k*.751],[x,2.613,k*.751],.021);
      rod(steel,[x,2.487,-.751],[x,2.487,.751],.021);
    }
    for(const x of [-2.073,.578])rod(steel,[x,2.615,-.751],[x,2.615,.751],.022);
    for(const z of [.18,.484])lamp(.668,2.593,z*k,.094);
  }

  part('Expedition cargo',-1.155,2.633,0,.765,1,[-.293,2.212,0],[.024,-.199,-.014]);
  for(const k of sides){
    box(k===1?trim:seam,-1.42,2.644,k*.356,.875,.298,.592,.048);
    box(k===1?edge:leather,-1.42,2.762,k*.356,.891,.061,.606,.021);
    for(const x of [-1.688,-1.162]) box(black,x,2.655,k*.356,.045,.307,.618,.012);
    cyl(ochre,-.623,2.635,k*.299,.141,.569,'z');
    cyl(seam,-.623,2.635,k*.299,.147,.071,'z');
  }

  // The ranger settles in once the cab and steering column have locked.
  // The body and head have independent pivots so both hands stay on the rim.
  const skin=0x81462d, shirt=0xd4b071, fabric=0xa7814e, khaki=0x646241;
  const driver=part('Ranger',.24,1.2,.418,.89,1,[0,0,0],[0,0,0]);
  function round(color,x,y,z,a,b,c) {
    piece(color,new THREE.SphereGeometry(1,12,8).scale(a,b,c),x,y,z);
  }
  box(khaki,.223,1.246,.418,.217,.135,.318,.065);
  box(seam,.218,1.309,.418,.208,.052,.325,.023);
  box(shirt,.213,1.484,.418,.211,.365,.35,.079,[0,0,-.044]);
  round(shirt,.22,1.62,.418,.105,.072,.192);
  cyl(skin,.223,1.72,.418,.065,.153,'y',12);
  cyl(fabric,.22,1.687,.418,.102,.048,'y',12);
  for(const k of sides){
    const z=.418+k*.088;
    rod(khaki,[.202,1.263,z],[.49,1.198,z],.075,10);
    rod(khaki,[.495,1.198,z],[.543,1.01,z],.064,10);
    round(khaki,.49,1.198,z,.075,.067,.078);
    box(seam,.564,1.01,z,.173,.087,.127,.033);
    box(fabric,.323,1.523,z,.022,.084,.111,.011);
    box(canvas,.333,1.555,z,.011,.03,.114);
    rod(fabric,[.24,1.704,z],[.331,1.608,.418+k*.025],.022);
    const shoulder=[.211,1.602,.418+k*.171];
    const cuff=[.243,1.462,.418+k*.216];
    const elbow=[.274,1.365,.418+k*.219];
    const hand=[.535,1.493,.418+k*.143];
    round(shirt,...shoulder,.081,.075,.076);
    rod(shirt,shoulder,cuff,.079,10);
    rod(fabric,[.239,1.488,.418+k*.212],cuff,.082,10);
    rod(skin,cuff,elbow,.047,10);
    round(skin,...elbow,.048,.048,.048);
    rod(skin,elbow,hand,.041,10);
    round(skin,...hand,.048,.05,.041);
    if(k>0)rod(black,[.454,1.453,.583],[.476,1.464,.578],.046,10);
  }
  rod(black,[.224,1.668,.571],[.34,1.607,.525],.025);
  rod(black,[.34,1.607,.525],[.33,1.302,.255],.025);
  const head=part('Safari hat',.234,1.755,.418,.89,1,[0,0,0],[0,0,0]);
  round(skin,.244,1.865,.418,.111,.137,.096);
  round(skin,.292,1.791,.418,.059,.053,.071);
  round(skin,.35,1.856,.418,.023,.024,.023);
  round(black,.201,1.916,.418,.094,.103,.099);
  for(const k of sides){
    round(skin,.228,1.855,.418+k*.096,.021,.033,.016);
    box(tyre,.35,1.897,.418+k*.051,.032,.048,.09,.012,[0,k*.32,0]);
    rod(black,[.229,1.897,.418+k*.099],[.342,1.897,.418+k*.089],.007);
  }
  rod(black,[.355,1.9,.403],[.355,1.9,.433],.008);
  piece(canvas,new THREE.CylinderGeometry(.179,.18,.021,24).scale(1.12,1,1),.238,1.956,.418,[0,0,-.033]);
  piece(shirt,new THREE.CylinderGeometry(.093,.131,.106,16),.238,2.014,.418);
  cyl(seam,.238,1.988,.418,.13,.032,'y',16);
  parts.forEach(finish);
  const rangerMaterial=satin.clone();
  const arriving=satin.clone();
  arriving.transparent=true;
  for(const node of [driver,head]) node.children[0].material=rangerMaterial;
  function update(assembly,distance,time){
    for(const p of parts){
      const f=THREE.MathUtils.clamp((assembly-p.from)/(p.to-p.from),0,1);
      const loose=1-f*f*(3-2*f);
      p.node.position.copy(p.pivot).addScaledVector(p.offset,loose);
      if(p.offset.y>0) p.node.position.y+=.035*loose*Math.sin(time*1.37+p.to*9+p.pivot.z);
      p.node.rotation.set(p.angles[0]*loose,p.angles[1]*loose,p.angles[2]*loose);
    }
    for(const w of rollers) w.rotation.z-=distance/.453;
    const seated=THREE.MathUtils.smoothstep(assembly,.89,.992);
    arriving.opacity=seated;
    for(const node of [driver,head]){
      node.visible=seated>0;
      node.position.y+=.032*(1-seated);
      node.children[0].material=seated===1?rangerMaterial:arriving;
      node.children[0].castShadow=seated>.5;
    }
    const glance=THREE.MathUtils.smoothstep(distance,26,34)*(1-THREE.MathUtils.smoothstep(distance,36,41));
    head.rotation.y=-.3*glance-.026*Math.sin(distance*.39);
    head.rotation.z=-.115*(1-seated)+.015*Math.sin(distance*2.1);
  }
  update(1,0,0);
  return {group,update};
}
