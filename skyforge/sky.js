import * as T from '../assets/three.module.min.js'
import {rand,noise,mix} from './land.js'

export function atmosphere(scene) {
  const fog=scene.fog=new T.Fog(0xb8e7fa,25,75)
  const day=new T.Color(0xb8e7fa),night=new T.Color(0x445885)
  const uniforms={light:{value:1},horizon:{value:day.clone()}}
  const dome=new T.Mesh(new T.SphereGeometry(220,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
    uniform float light;
    uniform vec3 horizon;
    void main(){
      vec3 d=normalize(v);
      float h=smoothstep(-.08,.56,d.y);
      vec3 high=mix(vec3(.009,.012,.076),vec3(.044,.38,.94),light);
      vec3 c=mix(horizon,high,sqrt(h));
      vec3 sun=normalize(vec3(.71,.48,-1.));
      float a=clamp(dot(d,sun),0.,1.);
      c+=vec3(1.,.74,.37)*pow(a,18.)*.55*light;
      vec2 q=abs(d.xy+d.z*vec2(.71,.48));
      if(max(q.x,q.y)<.058)c=vec3(1.9,1.7,1.26);
      vec3 star=floor(d*235.);
      float f=fract(sin(dot(star,vec3(74.,58.,39.)))*4375.);
      if(f>.998&&d.y>.03)c+=vec3(1.,1.,.9)*(1.-light);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  dome.renderOrder=-10;dome.frustumCulled=false
  scene.add(dome)
  const m=new T.Matrix4(),color=new T.Color()
  const box=new T.BoxGeometry()
  const clouds=new T.InstancedMesh(box,new T.MeshBasicMaterial({fog:false}),400)
  const hills=new T.InstancedMesh(box,new T.MeshBasicMaterial({fog:false}),600)
  let ct=0,ht=0
  function stamp(mesh,n,x,y,z,w,h,l,c){
    x+=.001*n;z+=.0006*n
    m.makeScale(w,h,l).setPosition(x,y,z)
    mesh.setMatrixAt(n,m);mesh.setColorAt(n,color.set(c))
  }
  for(let i=0;i<56;i++){
    const x=rand(i,9)*240-120,z=rand(i,8)*240-120,y=26+rand(i,12)*33
    for(let j=0;j<5;j++){
      const w=6+rand(i,j)*13,h=1+Math.floor(rand(i,j,1)*5)
      stamp(clouds,ct++,x+j*4,y+h/2+j*.045+i*.002,z+Math.floor(rand(j,i)*7),w,h,7+rand(j,4)*7,j%3===0?0xe3f5ff:0xfffdf3)
    }
  }
  for(let i=0;i<260;i++){
    const a=i*Math.PI*2/260
    const x=Math.sin(a)*97,z=Math.cos(a)*97
    const y=8+i*.00015+noise(x/26,z/26,6)*41+noise(x/8,z/8,10)*10
    stamp(hills,ht++,x,y*.5-10,z,5,y+30,5,y>38?0x96bde0:0x83bfd9)
    if(y>35)stamp(hills,ht++,x,y+7.46,z,5.11,5,5.11,0xe3f3ff)
  }
  clouds.count=ct;hills.count=ht
  scene.add(clouds,hills)
  return (p,t,light,vr,under)=>{
    dome.position.copy(p)
    hills.position.set(p.x,5,p.z)
    clouds.position.copy(p);clouds.rotation.y=t*.0025
    fog.color.copy(night).lerp(day,light)
    if(under)fog.color.set(0x2f9eac)
    uniforms.horizon.value.copy(fog.color)
    uniforms.light.value=light
    fog.near=under?.6:vr?19:30
    fog.far=under?12:vr?46:74
    for(const mesh of [clouds,hills])mesh.material.color.setRGB(mix(.18,1,light),mix(.24,1,light),mix(.48,1,light))
  }
}
