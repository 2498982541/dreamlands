import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, ExternalTexture, FloatType, Group, Matrix4, InstancedBufferGeometry, InstancedInterleavedBuffer,
  InterleavedBufferAttribute, Mesh, MeshBasicMaterial, RGBAFormat, Vector3, type Object3D, type Texture,
} from 'three'
import { unitLimit } from '../core/assets.ts'
import type { SiteDef } from '../core/site.ts'
import type { MaterialFactory } from '../render/material.ts'
import { short } from '../core/mesh.ts'
import { materials } from '../render/material-layout.ts'
import type { Resources } from '../render/resources.ts'
import { realmGLSL } from '../render/realms/index.ts'
import { loadBinary } from '../stream/binary.ts'
import { bodyStart, count, packed, words } from './forest-layout.ts'
import { farCards, habit, individuals, kindNames, sprayOf, tuftEnd, type Kind } from './kinds.ts'
import { row } from './rows.ts'
import { leafSide, sprays } from './sprays.ts'

export async function leafTexture(gpu:Resources) {
  const data=new Uint8Array(await loadBinary('/flora/leaves.bin')), {renderer,queue}=gpu
  const gl=renderer.getContext() as WebGL2RenderingContext, target=gl.TEXTURE_2D_ARRAY, levels=Math.log2(leafSide)+1
  const handle=gl.createTexture(), texture=new ExternalTexture(handle)
  await queue.schedule(0,()=>{
    renderer.state.bindTexture(target,handle)
    gl.texStorage3D(target,levels,gl.RGBA8,leafSide,leafSide,sprays.length)
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(target,wrap,gl.CLAMP_TO_EDGE)
    renderer.state.unbindTexture()
  })
  const jobs=[]
  for(let l=0,at=0;l<levels;l++) {
    const side=leafSide>>l, step=Math.floor(unitLimit/(side*side*4))
    for(let i=0;i<sprays.length;i+=step) {
      const n=Math.min(step,sprays.length-i), from=at, bytes=n*side*side*4
      at+=bytes
      jobs.push(queue.schedule(bytes,()=>{
        renderer.state.bindTexture(target,handle)
        renderer.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
        renderer.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
        gl.texSubImage3D(target,l,0,0,i,side,side,n,gl.RGBA,gl.UNSIGNED_BYTE,data.subarray(from,from+bytes))
        renderer.state.unbindTexture()
      }))
    }
  }
  await Promise.all(jobs)
  const release=queue.reserve('textures',data.length)
  gpu.keep(()=>{ gl.deleteTexture(handle); release() })
  return texture as Texture
}

const full=15, falloff=1.6, middle=24, hedged=38, distant=66, thinner=108, sparse=190, end=2400
const small=kindNames.map(k=>!!habit(k).tuft), hedges=kindNames.map(k=>!!habit(k).hedge)
async function open(gpu:Resources) {
  const [buffer,leaves]=await Promise.all([loadBinary('/flora/trees.bin'),leafTexture(gpu)])
  const head=new Uint32Array(buffer,0,words.head), sizes=new Float32Array(buffer,4*words.head,words.sizes)
  const steps=new Uint32Array(buffer,4*(words.head+words.sizes),words.steps)
  const cards=new DataTexture(new Float32Array(buffer,4*(words.head+words.sizes+words.steps),words.far),farCards*3,count,RGBAFormat,FloatType)
  // Every kind has its row. Together they are more than one upload.
  const stride=farCards*12, step=Math.floor(unitLimit/(stride*4))
  for(let y=0;y<count;y+=step) {
    const n=Math.min(step,count-y)
    for(let j=y;j<y+n;j++) cards.addUpdateRange(j*stride,stride)
    await gpu.texture(cards,n*stride*4)
  }
  gpu.keep(()=>cards.dispose())
  const bodies:(BufferGeometry|undefined)[]=[]
  function body(id:number) {
    if(bodies[id]) return bodies[id]
    const [at,n,indices]=head.subarray(id*4), g=new BufferGeometry(), a=packed(n,buffer,bodyStart+at)
    g.setAttribute('position',new BufferAttribute(a.position,4,true))
    g.setAttribute('centre',new BufferAttribute(a.centre,4,true))
    g.setAttribute('uv',new BufferAttribute(a.uv,2))
    g.setAttribute('normal',new BufferAttribute(a.normal,4,true))
    g.setAttribute('look',new BufferAttribute(a.look,4,true))
    g.setIndex(new BufferAttribute(new Uint16Array(buffer,bodyStart+at+n*packed.stride,indices),1))
    return bodies[id]=g
  }
  const table=(f:(k:Kind)=>number)=>kindNames.map(k=>new Color(f(k)))
  const uniforms={
    leaves:{value:leaves},cards:{value:cards},
    leafDark:{value:table(k=>habit(k).leaf[0])},leafLight:{value:table(k=>habit(k).leaf[1])},
    barkInk:{value:table(k=>habit(k).bark)},accent:{value:table(k=>habit(k).accent??habit(k).leaf[1])},
    spray:{value:kindNames.map(sprayOf)},through:{value:kindNames.map(k=>habit(k).shine??1)},
    reach:{value:kindNames.map(k=>habit(k).tuft ? tuftEnd : end)},
    many:{value:kindNames.map(k=>habit(k).cards)},
  }
  return {sizes,steps,body,uniforms,quads:quads(farCards)}
}
type Library=Awaited<ReturnType<typeof open>>
const libraries=new WeakMap<Resources,Promise<Library>>()
export function library(gpu:Resources) {
  if(!libraries.has(gpu)) libraries.set(gpu,open(gpu))
  return libraries.get(gpu)!
}

// Between thirty and a hundred metres a crown fills enough of the picture to show its
// single sprays, so more of them stay there.
const rich=(r:number)=>{ const s=(a:number,b:number)=>{ const t=Math.max(0,Math.min(1,(r-a)/(b-a))); return t*t*(3-2*t) }; return 1+.62*s(18,42)*(1-s(84,175)) }
export const kept=(range:number)=>Math.min(1,(full/range)**falloff*rich(range))

// Fewer leaves with distance, each as much larger as others are gone. The tree keeps
// its outline, its tone and its gaps, and no step is ever seen.
const shape=(far:boolean)=>`
in vec4 root, habit;
${far ? 'uniform highp sampler2D cards;' : 'in vec3 centre; in vec4 look;'}
uniform vec3 eyeAt,offset;
uniform float uTime,detail;
uniform float many[${kindNames.length}],reach[${kindNames.length}];
out vec4 leafy; // light within the crown, tint, leaf or bark, height
flat out int kind;
flat out vec2 own;
void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
  // A giant fills as much of the picture from further away.
  float range=distance(root.xyz+vec3(0.,4.,0.),eyeAt)/(detail*max(1.,root.w));
  int id=int(habit.y);
  kind=id/${individuals};
  float f=clamp(pow(${full}./range,${falloff})*(1.+.62*smoothstep(18.,42.,range)*(1.-smoothstep(84.,175.,range))),15./many[kind],1.);
  vec3 c; float rank,leaf,shade,tint;
  ${far ? `
    int card=int(position.z);
    vec4 a=texelFetch(cards,ivec2(card*3,id),0),b=texelFetch(cards,ivec2(card*3+1,id),0),d=texelFetch(cards,ivec2(card*3+2,id),0);
    c=a.xyz; n=d.xyz; rank=b.w;
    tint=floor(d.w*.5)/63.; shade=d.w-2.*floor(d.w*.5);
    leaf=float(card>1 || many[kind]<${habit('hawthorn').cards+1}.);
    vec3 side=normalize(cross(b.xyz,n+vec3(.01,.02,0.)));
    if(leaf==0.) side=normalize(cross(b.xyz,normalize(vec3(eyeAt.x-root.x,.01,eyeAt.z-root.z)*mat3(cos(habit.x),0.,sin(habit.x),0.,1.,0.,-sin(habit.x),0.,cos(habit.x)))));
    p=c+side*position.x*a.w+b.xyz*(position.y+.5-.38*leaf);
  ` : `
    p*=${packed.unit*short}; c=centre*${packed.unit*short};
    rank=look.x; shade=look.y; tint=look.z; leaf=look.w;
  `}
  float stay=leaf>.5 ? 1.-smoothstep(f*.8,f,rank*step(f,.999)) : 1.-smoothstep(f*1.1,f*1.5+.01,rank*step(f,.999));
  float swell=leaf>.5 ? min(6.,inversesqrt(f*.93)*mix(1.,.78,smoothstep(18.,90.,range))) : 1.;
  p=c+(p-c)*stay*swell*(1.-smoothstep(reach[kind]*.8,reach[kind],range));
  leafy=vec4(shade,tint,leaf,p.y);
  own=vec2(habit.z,habit.w);
  // The crown leans as one, the twigs tremble by themselves.
  float gust=.6+.4*sin(uTime*.013+root.x*.021+root.z*.017);
  float phase=uTime*.043+root.x*.37+root.z*.23;
  vec2 sway=vec2(sin(phase),cos(phase*.81))*p.y*p.y*(reach[kind]<100. ? .05 : .00042)*gust;
  float shiver=leaf*(1.-smoothstep(40.,90.,range))*.034*gust;
  p.xz+=sway;
  p+=n*shiver*sin(uTime*.19+tint*41.+c.y*2.1);
  mat2 turn=mat2(cos(habit.x),sin(habit.x),-sin(habit.x),cos(habit.x));
  p.xz=turn*p.xz; n.xz=turn*n.xz;
  t=normalize(cross(n,vec3(n.z,.001,-n.x)));
  vColour=vec3(1.); vChart=uv;
  ${far ? 'vUv=position.xy+.5;' : ''}
  p=root.xyz-offset+p*root.w;
}`

const coverage=`
in vec4 leafy;
flat in int kind;
flat in vec2 own;
uniform highp sampler2DArray leaves;
uniform float spray[${kindNames.length}];
vec4 drawn=vec4(.6,.5,.5,1.);
bool clipped() {
  if(leafy.z<.5) return false;
  drawn=texture(leaves,vec3(vUv,spray[kind]));
  // A leaf seen from its edge is a line that would only glitter.
  vec3 face=normalize(cross(dFdx(vView),dFdy(vView)));
  float edge=abs(dot(face,normalize(vView)));
  return drawn.a<.5+.42*(1.-smoothstep(.04,.24,edge));
}`

const surface=`
${realmGLSL}
uniform vec3 leafDark[${kindNames.length}],leafLight[${kindNames.length}],barkInk[${kindNames.length}],accent[${kindNames.length}];
uniform float through[${kindNames.length}];
uniform vec3 uDay;
uniform float uOwnDay;
vec3 surface() {
  settle();
  gloom=max(gloom,own.y);
  graven=0.; loaded=0.;
  vec3 n=normalize(vNormal), L=mat3(viewMatrix)*uSun, up=viewMatrix[1].xyz, ray=normalize(vView);
  float d=length(vView), shade=leafy.x;
  if(leafy.z<.5) {
    vec3 ink=barkInk[kind]*(.86+.28*own.x);
    if(dot(n,ray)>0.) n=-n;
    if(d>90.) {
      vec3 c=ink*.5*(uDirect*2.*max(0.,dot(n,L))*sunlit(vView,n)+uAmbient*mix(.25,.65,.5+.5*dot(n,up)))*shade;
      return aired(mix(c,vec3(grey(c))*.6,gloom));
    }
    Matter m=matter(${materials.oakBark.layer},vChart);
    m.colour=dyed(m.colour,meanOf(${materials.oakBark.layer}),ink*ink*.9+ink*.12,.85)*mix(.45,1.,shade);
    if(grey(ink)>.6) m.colour*=mix(1.,.25,smoothstep(.62,.72,fleck(vec2(vChart.x*9.,vChart.y*2.1)))); // birch
    // Moss climbs the side away from the sun.
    float mossy=(1.-gloom)*smoothstep(.35,.9,.6*exp(-leafy.w*.9)+.5*max(0.,dot(n*mat3(viewMatrix),vec3(-.37,0.,-.93)))*fleck(vChart*2.3)+.35*m.height-.1);
    m.colour=mix(m.colour,vec3(.085,.105,.022)*(.6+.8*m.height),mossy*.75);
    return aired(lightUp(m,bumped(m,n,normalize(vFlow)),n,normalize(vFlow),vChart));
  }
  float hue=clamp(.62*leafy.y+.38*drawn.g+.42*(own.x-.5)+.10*(shade-.5),0.,1.);
  vec3 leaf=mix(leafDark[kind],leafLight[kind],hue)*drawn.r*1.62;
  float bloom=smoothstep(.82,.95,drawn.b), wood=drawn.b>.3&&drawn.b<.62 ? 1. : 0.;
  leaf=mix(mix(leaf,barkInk[kind]*drawn.r*.7,wood),accent[kind]*drawn.r*1.2,bloom);
  float shine=sunlit(vView,n), key=dot(n,L), open=ambientShare().g;
  float lit=smoothstep(-.30,1.,key)*mix(.5,1.15,smoothstep(.12,.7,shade))*shine;
  // Against the sun a crown glows at its thin places.
  float behind=pow(max(0.,dot(ray,L)),2.5)*shine*(.25+.9*shade);
  float sky=.5+.5*dot(n,up);
  vec3 cool=uAmbient*mix(vec3(.26,.25,.17),vec3(.56,.64,.62),sky);
  vec3 c=leaf*(uDirect*2.05*lit+cool*mix(.42,1.45,shade)*open+uShadowFloor*.3);
  c+=leaf*vec3(1.35,1.25,.45)*uDirect*through[kind]*(1.-wood)*(1.5*behind+.22*max(0.,-key)*shine*shade);
  float gloss=pow(max(0.,dot(n,normalize(L-ray))),18.)*.05*shine;
  c+=uDirect*gloss*(1.-smoothstep(30.,160.,d))+uHorizon*.018*sky*shade;
  // By moonlight the eye finds no green. Lit leaves would stand out of the grey ground.
  c=mix(c,grey(c)*vec3(.82,.95,1.3),.8*uOwnDay*(1.-smoothstep(.0,.6,uDay.x)));
  if(kind==${kindNames.indexOf('lamp')}) c+=accent[kind]*bloom*(1.-smoothstep(.1,.9,uDay.x))*1.1;
  c=mix(c,vec3(grey(c))*vec3(.9,1.,.92)*.55,gloom*.85);
  return aired(eased(c));
}`

function quads(n:number) {
  const position=new Float32Array(n*12), index=new Uint16Array(n*6)
  for(let i=0;i<n;i++) {
    position.set([-.5,-.5,i,.5,-.5,i,.5,.5,i,-.5,.5,i],i*12)
    index.set([0,1,2,0,2,3].map(k=>i*4+k),i*6)
  }
  const g=new BufferGeometry().setAttribute('position',new BufferAttribute(position,3)).setIndex(new BufferAttribute(index,1))
  g.setAttribute('normal',new BufferAttribute(new Int8Array(n*16),4,true))
  g.setAttribute('uv',new BufferAttribute(new Uint8Array(n*8),2,true))
  return g
}

// Who of a card's planting still shows the picture a makeshift: a far form for a near tree, or nothing yet.
const behind=new WeakMap<Resources,Set<()=>boolean>>()
export function awaitPlants(gpu:Resources,late:()=>boolean) {
  if(!behind.has(gpu)) behind.set(gpu,new Set())
  const set=behind.get(gpu)!.add(late)
  return ()=>{ set.delete(late) }
}
export const planted=(gpu:Resources)=>![...behind.get(gpu) ?? []].some(late=>late())

// All trees of one place or of the open land. Rows arrive from outside, the stand
// decides which form each one takes.
export async function stand(gpu:Resources,site:SiteDef,parent:Object3D,moving:boolean) {
  // Counted from the call on: a stand that is still opening shows nothing at all.
  let late=()=>true
  const arrived=awaitPlants(gpu,()=>late())
  const lib=await library(gpu)
  const eye=new Vector3(), offset=new Vector3(), lifetime=new AbortController()
  const uniforms={...lib.uniforms,eyeAt:{value:eye},offset:{value:offset},detail:{value:1}}
  const factory=(far:boolean):MaterialFactory=>ctx=>{
    Object.assign(ctx.uniforms,uniforms)
    return {side:DoubleSide,vertex:shape(far),discard:coverage,surface}
  }
  function batch(name:string,source:BufferGeometry,far:boolean,size:number,order:number) {
    const geometry=new InstancedBufferGeometry()
    geometry.setIndex(source.index)
    for(const [key,a] of Object.entries(source.attributes)) geometry.setAttribute(key,a)
    const data=new InstancedInterleavedBuffer(new Float32Array(size*row),row)
    geometry.setAttribute('root',new InterleavedBufferAttribute(data,4,0))
    geometry.setAttribute('habit',new InterleavedBufferAttribute(data,4,4))
    geometry.instanceCount=0
    const mesh=new Mesh(geometry,new MeshBasicMaterial())
    mesh.name='cover-'+name
    mesh.renderOrder=order // the nearest leaves first, they hide the rest
    mesh.frustumCulled=false
    mesh.visible=false
    let ready=false, pending=false, dirty=false, used=0
    const upload=gpu.mesh(mesh,{site,factory:factory(far),signal:lifetime.signal}).then(material=>{
      ready=true
      if(order>1) material.caster.visible=false
    })
    const list:number[]=[]
    function flush(rows:Float32Array) {
      if(!ready || pending) { dirty=true; return }
      dirty=false
      used=Math.min(size,list.length)
      if(!used) { mesh.visible=false; return }
      const to=data.array as Float32Array
      for(let i=0;i<used;i++) for(let k=0,a=i*row,b=list[i];k<row;k++) to[a+k]=rows[b+k]
      pending=true
      void gpu.queue.schedule(used*row*4,()=>{
        data.addUpdateRange(0,used*row)
        data.needsUpdate=true
        geometry.instanceCount=used
        mesh.visible=true
        pending=false
      },lifetime.signal,true)
    }
    parent.add(mesh)
    return {mesh,geometry,list,flush,upload,get ready() { return ready },get dirty() { return dirty },get pending() { return pending }}
  }
  type Batch=ReturnType<typeof batch>
  const batches:Batch[]=[]
  const near:(Batch|undefined)[]=[], half:(Batch|undefined)[]=[]
  const farGeometry=lib.quads
  const mid=batch('middle',farGeometry,true,moving?900:300,1), thin=batch('thin',farGeometry,true,moving?1500:400,2), far=batch('far',farGeometry,true,moving?12000:900,3)
  far.geometry.setDrawRange(0,20*6)
  thin.geometry.setDrawRange(0,76*6)
  mid.geometry.setDrawRange(0,174*6)
  batches.push(mid,thin,far)
  await Promise.all([mid.upload,thin.upload,far.upload])
  function build(id:number) {
    const source=lib.body(id), name=kindNames[id>>2]+'-'+id%individuals
    const small=!!habit(kindNames[id>>2]).tuft, hedge=!!habit(kindNames[id>>2]).hedge
    near[id]=batch(name,source,false,small ? 500 : hedge ? 90 : 24,-5)
    batches.push(near[id])
    if(small || hedge) return
    half[id]=batch(name+'-half',source,false,80,-3)
    batches.push(half[id])
    half[id].geometry.setDrawRange(0,lib.steps[id*65+Math.ceil(64*Math.min(1,kept(middle-6)))])
  }
  // visit hands over the rows that may be in the picture, the nearest first.
  function update(rows:Float32Array,at:Vector3,shift:Vector3,visit:(take:(j:number)=>void)=>void) {
    eye.copy(at)
    offset.copy(shift)
    const detail=uniforms.detail.value=gpu.quality.lodScale
    for(const b of batches) b.list.length=0
    visit(j=>{
      const x=rows[j]-at.x,y=rows[j+1]+4-at.y,z=rows[j+2]-at.z, r=Math.sqrt(x*x+y*y+z*z)/(detail*Math.max(1,rows[j+3]))
      if(r>end) return
      const id=rows[j+5]
      if(r<distant+20 && !near[id]) build(id)
      if(small[id>>2]) {
        if(r<tuftEnd && near[id]?.ready && near[id].list.length<500) near[id].list.push(j)
        return
      }
      const close=near[id], some=half[id], hedge=hedges[id>>2]
      if(r<(hedge ? hedged : middle) && close?.ready && close.list.length<(hedge ? 90 : 24)) close.list.push(j)
      else if(r<distant && some?.ready && some.list.length<80) some.list.push(j)
      else (r<thinner ? mid : r<sparse ? thin : far).list.push(j)
    })
    for(const b of batches) b.flush(rows)
  }
  function show(visible:boolean) {
    for(const b of batches) b.mesh.visible=visible && b.geometry.instanceCount>0
  }
  late=()=>batches.some(b=>!b.ready || b.dirty || b.pending)
  return {update,show,eye,offset,sizes:lib.sizes,
    get waiting() { return batches.some(b=>b.dirty || !b.ready) },
    // Something that was held back can be drawn now.
    get due() { return batches.some(b=>b.dirty && b.ready && !b.pending) },
    dispose() {
      arrived()
      lifetime.abort()
      for(const b of batches) {
        b.mesh.removeFromParent()
        gpu.queue.retire(b.mesh.material)
        // The shapes stay with the library, only the rows were this stand's own.
        for(const key of Object.keys(b.geometry.attributes)) if(key!=='root' && key!=='habit') b.geometry.deleteAttribute(key)
        b.geometry.setIndex(null)
        gpu.queue.retire(b.geometry)
      }
    }}
}
export type Stand=Awaited<ReturnType<typeof stand>>


// The trees of a built place. The bake leaves their rows in a picture of floats.
const gardens=new WeakMap<Object3D,()=>void>()
export async function grove(gpu:Resources,site:SiteDef,root:Object3D,rows:Float32Array,every:(update:()=>void)=>()=>void) {
  clearGrove(root)
  const own=new Group(), at=new Vector3(), last=new Vector3(Infinity,0,0), none=new Vector3()
  own.name='grove'
  // Beside the detail of the site, not in it: its loaders walk through all that lies there.
  root.parent!.add(own)
  let over=false, release=()=>{}
  gardens.set(root,()=>{ over=true; release(); own.removeFromParent() })
  const trees=await stand(gpu,site,own,false)
  if(over) return trees.dispose()
  const stop=every(()=>{
    own.visible=root.visible
    if(!root.visible || !root.parent!.visible) return
    at.set(0,0,0).applyMatrix4(inverse.copy(own.matrixWorld).invert())
    trees.eye.copy(at)
    if(last.distanceToSquared(at)<16 && !trees.waiting) return
    last.copy(at)
    trees.update(rows,at,none,take=>{ for(let j=0;j<rows.length;j+=row) if(rows[j+3]) take(j) })
  })
  release=()=>{ stop(); trees.dispose() }
}
// The plants stand beside the detail of a site and must go with it.
export function clearGrove(root:Object3D) {
  gardens.get(root)?.()
  gardens.delete(root)
}
const inverse=new Matrix4()
