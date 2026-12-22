import { WebGLRenderer, PerspectiveCamera, Scene, BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, Points, DoubleSide } from 'three';

// Coordinates use the initial view height as one unit at z = -1.
// A dolly through the grass sends nearby blades past the lens first.
export function createField(canvas) {
  const renderer = new WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
  const scene=new Scene(), camera=new PerspectiveCamera(53.13,1,.02,5);
  const clock={value:0}, density={value:1};
  let width,height;
  const blades = new BufferGeometry(), pollen = new BufferGeometry();
  const stems = new ShaderMaterial({
    side:DoubleSide, uniforms:{time:clock},
    vertexShader:`
      uniform float time;
      attribute vec3 params;
      varying vec3 tint;
      void main(){
        vec3 v=position;
        float f=params.x;
        float sway=sin(v.x*13.+time*1.1)+.38*sin(time*2.8+v.z*20.);
        v.x+=.009*sway*f*f;
        tint=mix(vec3(.029,.039,.016),vec3(.26,.155,.043),params.y*(.38+.62*f));
        tint+=pow(f,6.)*vec3(.285,.134,.016)*params.z;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
    fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`
  });
  const glow=new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:clock,density},
    vertexShader:`
      uniform float time,density;
      attribute float phase;
      varying float opacity;
      void main() {
        vec3 v=position;
        v.x+=.042*sin(time*.33+phase)+.013*cos(time*.7+phase*.5);
        v.y+=.028*sin(time*.42+phase*.44);
        vec4 mv=modelViewMatrix*vec4(v,1.);
        opacity=(.38+.28*cos(time*1.12+phase))*(1.-smoothstep(-.10,.28,v.y/(-v.z)));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((1.8+sin(phase))*density/(-mv.z),1.,15.);
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){float d=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(1.,.8,.4,(1.-smoothstep(.045,.5,d))*opacity);}
    `
  });
  const grass=new Mesh(blades,stems), dust=new Points(pollen,glow);
  grass.frustumCulled=dust.frustumCulled=false;
  scene.add(grass,dust);
  function layout(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    density.value=Math.min(1.6,devicePixelRatio);
    renderer.setPixelRatio(density.value);
    renderer.setSize(width,height,false);
    const ratio=width/height;
    camera.aspect=ratio;
    camera.updateProjectionMatrix();
    const xyz=[],attributes=[],indices=[],dustXYZ=[],phases=[];
    let seed=5841;
    const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
    for(let i=0;i<1100*ratio;i++){
      const edge=.33+rand()*.78;
      const depth=.37+rand()*.54;
      const x=(rand()>.5?1:-1)*edge*.5*ratio;
      const base=-.515-.08*rand();
      const len=(.025+.28*Math.pow(edge,2.15))*(.25+rand()*.92);
      const width=.0006+Math.pow(rand(),3)*.004;
      const curve=(rand()-.5)*len*1.4;
      const hue=rand()**3,light=rand()**3;
      for(let j=0;j<=6;j++){
        const t=j/6, k=xyz.length/3;
        for(const sign of [-1,1]){
          const u=x+curve*(.28*t+.72*t*t)+sign*width*(1.-t*t);
          xyz.push(u*depth,(base+len*t)*depth,-depth+.01*t);
          attributes.push(t,hue,light);
        }
        if(j)indices.push(k-2,k-1,k,k-1,k,k+1);
      }
    }
    blades.setAttribute('position',new Float32BufferAttribute(xyz,3));
    blades.setAttribute('params',new Float32BufferAttribute(attributes,3));
    blades.setIndex(indices);
    for(let i=0;i<190*ratio;i++){
      const depth=.3+rand()*1.25;
      dustXYZ.push((rand()-.5)*ratio*depth,(rand()*.83-.5)*depth,-depth);
      phases.push(rand()*160);
    }
    pollen.setAttribute('position',new Float32BufferAttribute(dustXYZ,3));
    pollen.setAttribute('phase',new Float32BufferAttribute(phases,1));
  }
  return {render(p,x,y,time){
    if(width!==canvas.clientWidth||height!==canvas.clientHeight)layout();
    clock.value=time;
    camera.position.set(-x*.014,y*.007-p*.072,-p*.52);
    camera.rotation.y=.022*Math.sin(p*Math.PI);
    renderer.render(scene,camera);
  }};
}
