import { flock } from '../../creatures/sheep.ts'
import {
  BufferGeometry, Color, DataTexture, EqualDepth, Float32BufferAttribute, GLSL3, Mesh, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, RawShaderMaterial, type Matrix4,
  RepeatWrapping, WebGLRenderTarget, type IUniform,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { crest } from '../../regions/sentinels/rock.ts'
import { engrave } from '../../regions/onyx-path/engrave.ts'
import { beneath, under } from '../../regions/pnath/paint.ts'
import { woodcut } from '../../regions/enchanted-wood/ink.ts'
import { districtPaint } from '../../regions/celephais/wind.ts'
import { glowing } from '../../regions/bronze-gate/paint.ts'
import { evening } from '../../regions/sunset-city/paint.ts'
import { lost } from '../../regions/thalarion/pall.ts'
import { gild, gilded } from '../../regions/_kit-onyx/gilt.ts'
import { valley } from '../../regions/_kit-ulthar/paint.ts'
import { borrowed } from '../../regions/_kit-ulthar/reach.ts'
import { random } from '../../core/random.ts'
import type { RenderExtension } from '../graph.ts'
import { plain, type Description, type MaterialFactory } from '../material.ts'
import { heavens } from '../clouds/dome.ts'
import { cloudSea } from '../clouds/sea.ts'
import { composite } from '../realms/composite.ts'
import { realmGLSL, tools } from '../realms/index.ts'
import { land } from '../realms/land.ts'
import { sky } from '../realms/sky.ts'
import type { Resources } from '../resources.ts'
import { noiseSide, noiseBytes } from '../uniforms.ts'
import { screenVertex } from '../shaders.ts'

const border = `float border(float x) { return smoothstep(-80.,80.,x+8.*sin(.08*x)); }`

// Rose marble carries its darkest veins, alabaster hardly any.
const marble = `
vec3 veins(vec3 c) {
  float red=clamp((c.r-c.g)*1.7,0.,1.);
  vec2 q=mat2(.8,.6,-.6,.8)*vChart*vec2(.55,.9);
  float w=fleck(q*.6)+.5*fleck(q*2.3);
  float phase=q.y*.45+1.6*w;
  float v=mix(.16,1.-smoothstep(.0,.16,abs(fract(phase)-.5)),bandwidth(phase));
  return c*mix(vec3(1.),vec3(.52,.27,.40),v*(.12+.8*red)*(1.-smoothstep(20.,170.,length(vView))));
}`

const paint: MaterialFactory = ctx => {
  const { site, object, uniforms } = ctx
  if (ctx.chunk && (site.id==='onyx-path' || site.id==='giant-quarry') &&
      object.name!=='teeth' && object.name!=='pass') return engrave(ctx)
  if (ctx.chunk && ['enchanted-wood','deeper-slumber','cavern-flame'].includes(site.id)) return woodcut(ctx)
  if (ctx.chunk && under.has(site.id)) return beneath(ctx)
  if (object.name.startsWith('flock-')) return flock(ctx)
  const base = plain(ctx)
  if (site.id==='sentinels' && object.name.startsWith('ridge-')) return { ...base, surface:crest }
  if (object.name.startsWith('clipmap/')) return { ...base, surface: land }
  const crossing = site.id==='_lab-border'
  const tool = object.name.split('-')[0] as keyof typeof tools
  uniforms.tool = { value: tools[tool] ?? tools.rock }
  const oil = site.realm.id==='sublime' ? 'sublime' : 'impasto'
  const cut = 'carvedWithTool(n,t,vChart,vTone,vColour,1.-w,tool)'
  if (site.id.startsWith('celephais')) {
    base.surface = realmGLSL+districtPaint(ctx,base)
    return base
  }
  if (site.id.startsWith('ulthar') ? !/^(foliage|crag|sheaves)-?/.test(object.name) : ['oukranos','hlanith'].includes(site.id) && borrowed.test(object.name)) return valley(ctx,base)
  if (site.id==='bronze-gate') return glowing(ctx,base)
  if (site.id==='sunset-city' || site.id==='old-boston') return evening(ctx,base)
  if (site.id==='thalarion' && object.name==='spires') return lost(ctx,base)
  const veined = site.id==='serannian'
  const dab = oil+(veined ? '(n,t,vChart,1.,veins(vColour)*uInks[vInk],w)' : '(n,t,vChart,vTone,vColour*uInks[vInk],w)')
  const painted: Description = {
    ...base,
    vertex: crossing ? `
      out float east;
      void deform(inout vec3 p, inout vec3 n, inout vec3 t) { east=p.x; }
    ` : base.vertex,
    surface: `${realmGLSL}
      uniform vec3 tool;
      ${crossing ? 'in float east;'+border : ''}
      ${veined ? marble : ''}
      vec3 surface() {
        vec3 n=normalize(vNormal), t=normalize(vFlow);
        float w=${crossing ? 'border(east)' : site.realm.id==='carved' ? '0.' : '1.'};
        return ${crossing ? cut+'+'+dab : site.realm.id==='carved' ? cut : dab};
      }`,
  }
  return ctx.chunk && gilded.has(site.id) ? gild(ctx,painted) : painted
}

function screen(gpu: Resources, air: Record<string,IUniform>, uniforms: Record<string,IUniform>, fragment: string) {
  return new RawShaderMaterial({
    glslVersion: GLSL3, vertexShader: screenVertex, depthWrite: false, depthTest: false,
    uniforms: { ...gpu.frame, ...air, ...uniforms },
    fragmentShader: `
      precision highp float;
      precision highp int;
      in vec2 vUv;
      out vec4 frag;
      uniform mat4 cameraWorld;
      uniform int style;
      uniform float eyeX;
      ${gpu.depth}
      ${border}
      vec3 worldRay() { return mat3(cameraWorld)*normalize(fromDepth(vUv,.5)); }
      ${fragment}`,
  })
}

export default function install(gpu: Resources): RenderExtension {
  const rng = random('wind over the northern sea')
  const pixels = Uint8Array.from({ length: noiseSide**2*4 },() => rng()*256)
  const cloud = new DataTexture(pixels,noiseSide,noiseSide)
  cloud.wrapS = cloud.wrapT = RepeatWrapping
  cloud.magFilter = LinearFilter
  cloud.minFilter = LinearMipmapLinearFilter
  cloud.generateMipmaps = true
  // Bound only once it is on the card: before that every reading is empty, and the slow picture
  // of the clouds keeps what it was painted with.
  void gpu.texture(cloud,noiseBytes).then(()=>{ gpu.frame.uNoise.value = cloud })
  const style = { value: 0 }, paper = { value: new Color() }, eyeX = { value: 0 }
  const singleSample = { value: false }
  const image: IUniform = { value: null }
  const quad = new FullScreenQuad()
  const target = new WebGLRenderTarget(1,1,{ type: HalfFloatType, depthBuffer: false })
  const vault = heavens(gpu)
  // The ships of cloud in src/sky-events pass behind the same heaps.
  Object.assign(gpu.frame,vault.uniforms)
  const releaseSky = gpu.queue.reserve('geometry',36)
  const cameraWorld = { value: null as Matrix4|null }
  const ids:IUniform = { value: null }, distances:IUniform = { value: null }, vectors:IUniform = { value: null }
  // Fill untouched MSAA samples after opaque geometry, before clouds and lamps.
  const air = screen(gpu,vault.uniforms,{ style, eyeX, cameraWorld, cloud: { value: cloud } },sky)
  air.depthTest = true
  air.depthFunc = EqualDepth
  const finish = screen(gpu,vault.uniforms,{ style, eyeX, paper, image, cameraWorld, singleSample, ids, distances, vectors },composite)
  let backdrop: Mesh<BufferGeometry,RawShaderMaterial>|undefined
  let release: (() => void) | undefined
  return {
    materials: { carved: paint, impasto: paint, sublime: paint },
    passes: [vault.pass,cloudSea(gpu,{...vault.uniforms,vapour:vault.vapour}),{
      stage: 'sky',
      setSize() {},
      render(f) {
        const { site, camera } = f
        cameraWorld.value = camera.matrixWorld
        style.value = site.id==='_lab-border' ? 3 : { carved: 0, impasto: 1, sublime: 2 }[site.realm.id]
        eyeX.value = f.eye[0]-site.origin[0]
        paper.value.setHex(site.realm.paper)
        if (f.dome || !f.uniforms.uNearFar.value.y || (!site.light.sky && !f.uniforms.uLayer.value)) return
        if (!backdrop) {
          const z = camera.reversedDepth ? 0 : 1
          const geometry = new BufferGeometry()
          geometry.setAttribute('position',new Float32BufferAttribute([-1,-1,z,3,-1,z,-1,3,z],3))
          backdrop = new Mesh(geometry,air)
          backdrop.frustumCulled = false
          backdrop.renderOrder = Infinity
        }
        f.sky = backdrop
      },
      dispose() {
        cloud.dispose()
        air.dispose()
        backdrop?.geometry.dispose()
        releaseSky()
      },
    },{
      stage: 'post', screens: () => [air,finish],
      setSize(w,h) {
        release?.()
        release = undefined
        target.setSize(w,h)
      },
      render(f) {
        const { renderer, targets, camera } = f
        release ??= gpu.queue.reserve('targets',target.width*target.height*8)
        cameraWorld.value = camera.matrixWorld
        ids.value = targets.id
        distances.value = targets.distance
        vectors.value = targets.surface
        image.value = f.input
        singleSample.value = !targets.colour.samples
        quad.material = finish
        renderer.setRenderTarget(target)
        quad.render(renderer)
        return target.texture
      },
      dispose() {
        release?.()
        target.dispose()
        finish.dispose()
        quad.dispose()
      },
    }],
  }
}
