import {
  Color, DoubleSide, GLSL3, Matrix4, InstancedMesh, RawShaderMaterial, SkinnedMesh, Vector3,
  type BufferGeometry, type IUniform, type Material, type Mesh, type Side, type Texture,
} from 'three'
import type { Chunk } from '../core/assets.ts'
import { stableId } from '../core/random.ts'
import type { SiteDef } from '../core/site.ts'
import { pigment } from '../travel/shapes.ts'
import { lookGLSL } from './look.ts'
import { climateOf, lookOf, looks, matterUniforms, stuffOf } from './matter.ts'
import { scenery } from './realms/scenery.ts'
import { octGLSL, plainLit, varyings, vertexShader, visibility } from './shaders.ts'
import type { FrameUniforms } from './uniforms.ts'

export type Drawable = Mesh<BufferGeometry, Material>

export interface MaterialContext {
  site: SiteDef
  object: Drawable
  chunk?: Pick<Chunk,'name'|'offset'|'layers'>
  textures: ReadonlyMap<string, Texture>
  uniforms: FrameUniforms & Record<string, IUniform>
  depth: string
}

export interface Description {
  vertex: string // void deform(inout vec3 p, inout vec3 normal, inout vec3 flow)
  surface: string // vec3 surface() in linear light
  alpha?: string
  objectId?: string
  side: Side
  discard: string // bool clipped()
  colourOnly?: boolean // a second paint for a part of another mesh
  inside?: boolean // seen from within: its far corners must not pass for hidden
}
export type MaterialFactory = (ctx: MaterialContext) => Description

export const plain: MaterialFactory = ({ object }) => ({
  vertex: 'void deform(inout vec3 p, inout vec3 n, inout vec3 t) {}',
  surface: plainLit,
  side: object.material.side,
  discard: 'bool clipped() { return false; }',
})

export class SurfaceMaterial extends RawShaderMaterial {
  visibility: RawShaderMaterial
  caster: RawShaderMaterial
  mobile: boolean
  seen: boolean // in the visibility pass
  coverage: string
  previous?: Matrix4

  constructor(ctx: MaterialContext, factory: MaterialFactory) {
    const { object, chunk, uniforms } = ctx
    const description = factory(ctx)
    if (chunk?.layers) {
      description.side=DoubleSide
      if (ctx.site.realm.id!=='carved') uniforms.uInks.value=[0xfffafa,0xfff5dd,0xefffff].map(c=>new Color(c))
    }
    // Route factories wrap pigment to animate cloth or replace the sky and wake.
    // Only the unchanged surface can take the realm inks.
    if (ctx.site.id === 'traveller' && description.surface === pigment(ctx).surface)
      description.surface = scenery(ctx).surface
    const { vertex, side, discard, alpha, colourOnly, inside } = description
    let { surface } = description
    // A place in plain daylight takes the short program, unless its own paint sets the realm.
    if (surface.includes(lookGLSL) && lookOf(ctx.site)==='bright' && !/\b(gloom|graven|loaded)\s*\*?=[^=]/.test(surface.replace(lookGLSL,'')))
      surface = '#define OPEN\n'+surface
    if (/\b(discard|gl_FragDepth|gl_SampleMask)\b/.test(surface))
      throw new Error('Coverage belongs in the shared discard chunk')
    const defines = {
      PACKED: !!chunk, USE_INSTANCING: object instanceof InstancedMesh,
      VARIATION: !!chunk && object instanceof InstancedMesh, USE_SKINNING: object instanceof SkinnedMesh,
    }
    const rigid=!!uniforms.pose || object.parent?.name==='boat' ||
      ctx.site.id==='traveller' && !object.name.startsWith('cover-') && !uniforms.poses
    const water=object.name==='ocean' || object.name==='rivers' || object.name==='pools' || object.name==='oil'
    const motion=water ? `velocity=${object.name==='rivers' ? 't' : 'vec3(-.36,0.,.19)'}*((uPreviousTime-uTime)*.43/30.);` : ''
    const moving=rigid || object.name.startsWith('cover-') || !!motion || uniforms.motion || uniforms.poses
    const common = { glslVersion: GLSL3, vertexShader: vertexShader(vertex,motion), side, uniforms, defines }
    const coverage = `precision highp float;
      precision highp int;
      ${octGLSL}
      ${varyings}
      ${discard}
    `
    const house=object.name.includes('house-') && ctx.site.id.startsWith('celephais')
    if(house) uniforms.uInterval={value:new Float32Array([0,1])}
    // The visibility pass knows what is nearest. What lies behind that and behind all four
    // neighbours shows at most through a hairline crack. It keeps its place there, with a
    // flat colour instead of its matter. The land is cut away and
    // the sky fills in. Water is no cover, one looks through it.
    const land=object.name.startsWith('clipmap/'), sheet=surface.includes('uBehind')
    const gated=!alpha && !sheet && !inside // water has taken all sixteen textures already
    const cover=`
      uniform highp sampler2D uCover;
      uniform vec3 uDim;
      bool concealed=false;
      void behind() {
        ivec2 i=ivec2(gl_FragCoord.xy), e=textureSize(uCover,0)-1;
        float z=.998*(-vView.z)-.01, d=texelFetch(uCover,i,0).r;
        if(d==0. || z<=d || (floatBitsToUint(d)&1u)==1u) return;
        vec4 a=vec4(texelFetch(uCover,max(i-ivec2(1,0),ivec2(0)),0).r,texelFetch(uCover,min(i+ivec2(1,0),e),0).r,
          texelFetch(uCover,max(i-ivec2(0,1),ivec2(0)),0).r,texelFetch(uCover,min(i+ivec2(0,1),e),0).r);
        concealed=all(greaterThan(a,vec4(0.))) && all(lessThan(a,vec4(z)));
      }`
    const main = (colour:boolean) => `
      ${house ? 'uniform vec2 uInterval;' : ''}
      void main() {
        ${colour ? 'behind();' : ''}
        if(${colour && land ? 'concealed || ' : ''}clipped()) { discard; return; } // a discard alone goes on to the end
        ${house ? `
        float t=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(t<uInterval.x || t>=uInterval.y) discard;` : ''}
        outputSurface();
      }`
    // Blending leaves the share of clouds, foam and mist in the picture's alpha.
    super({ ...common, transparent:!!alpha, depthWrite:!alpha, forceSinglePass:true, fragmentShader: coverage + surface + (gated ? cover : '') + `
      out vec4 frag;
      void outputSurface() { ${!gated ? 'vec3 c=surface();' : `vec3 c=vColour*uDim; if(!concealed) c=surface();`} frag = vec4(c,${alpha ?? '0.'}); }
    ` + main(gated) })
    this.coverage = coverage
    this.mobile=rigid || !!uniforms.poses || object instanceof SkinnedMesh
    this.caster = new RawShaderMaterial({ ...common, side: DoubleSide, colorWrite: false,
      visible: !alpha && !water && !colourOnly && !['brink','sea','still-water','yath','firmament'].includes(object.name),
      defines:{...defines,CAST_PASS:true},
      fragmentShader: coverage + 'void outputSurface() {}' + main(false) })
    if(rigid) uniforms.previousModel={value:this.previous=new Matrix4()}
    this.seen = !alpha && !colourOnly
    this.visibility = new RawShaderMaterial({ ...common, visible:this.seen,
      defines:{...defines,MOTION_PASS:!!moving,RIGID:rigid,CURRENT_TIME:water},
      fragmentShader: coverage + visibility(description.objectId,sheet) + main(false) })
  }

  override dispose() {
    this.visibility.dispose()
    this.caster.dispose()
    super.dispose()
  }
}

export function meshUniforms(frame: FrameUniforms, site: SiteDef, object: Drawable, chunk?: Pick<Chunk,'name'|'offset'|'layers'>) {
  const [a,b,c = b] = site.realm.inks
  const look = lookOf(site), { damp,moss,dust,snow,soot } = climateOf(site)
  const name = chunk?.name ?? object.name
  return {
    ...frame,
    ...matterUniforms(stuffOf(site,name)),
    uLook: { value: looks.indexOf(look) },
    uAge: { value: [damp,moss,dust,snow] },
    uSoot: { value: soot },
    uId: { value: stableId(site.id + '/' + name) },
    uOffset: { value: chunk ? new Vector3(...chunk.offset) : new Vector3() },
    uTint: { value: 'color' in object.material ? object.material.color : new Color() },
    uShadowFloor: { value: site.realm.shadowFloor },
    uInks: { value: [new Color(a), new Color(b), new Color(c)] },
    uInkCount: { value: site.realm.inks.length },
  }
}
