import { Color, MathUtils } from 'three'
import type { FrameId } from '../core/frames.ts'
import type { MaterialFactory } from '../render/material.ts'
import type { FrameUniforms } from '../render/uniforms.ts'
import type { Journey } from '../travel/journey.ts'
import { pigment, Shapes } from '../travel/shapes.ts'

const hues: Record<FrameId,number> = {
  surface:0xffd2af,underworld:0x263347,threshold:0x423047,moon:0x220f23,void:0x0c1029,sunset:0xf49f7a,
}

export function sky() {
  const dome = new Shapes()
  dome.oval(0xffffff,[0,0,0],[30000,30000,30000],40)
  const firmament = dome.mesh('firmament')
  const night = { value:0 }, stars = { value:0 }, ink = new Color()
  const factory: MaterialFactory = ctx => {
    const mat = pigment(ctx)
    ctx.uniforms.night = night
    ctx.uniforms.starLight = stars
    mat.surface = `uniform mat4 viewMatrix;
      uniform vec3 uHorizon;
      uniform float night, starLight;
      float hash(vec3 p) {
        p=fract(p*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float stars(vec3 p) {
        vec3 cell=floor(p);
        float h=hash(cell);
        float r=length(fract(p)-.5);
        return step(.89,h)*exp(-r*r*90.)*(.5+2.*h);
      }
      vec3 surface(){
        vec3 d=transpose(mat3(viewMatrix))*normalize(vView);
        float h=abs(d.y);
        vec3 day=mix(uHorizon,vec3(.045,.27,.7),smoothstep(0.,.63,h));
        vec3 space=uHorizon*(1.-.68*h)+vec3(.032,.019,.078)*exp(-6.*abs(d.x+.49*d.z));
        float light=stars(d*138.)+.4*stars(d*223.);
        return mix(day,space+vec3(.86,.88,1.)*light*starLight,night);
      }`
    return mat
  }
  function set(u: FrameUniforms,j: Journey) {
    if (j.route.id==='kadath' && j.segment.frame==='surface') {
      firmament.visible = false
      return
    }
    const parts = j.route.segments
    const a = Math.floor(j.light), b = Math.ceil(j.light)
    const horizon = u.uHorizon.value
    horizon.setHex(hues[parts[a].frame]).lerp(ink.setHex(hues[parts[b].frame]),j.light-a)
    const id = j.route.id
    const west = id==='black-galley'
    if (id==='night-gaunts') horizon.setHex(0x19213a)
    if (west) horizon.setHex(0x181e42).lerp(ink.setHex(hues.void),MathUtils.smoothstep(j.light,1,2))
    if (id==='kadath' || id==='cats') horizon.setHex(0x130f29)
    if (id==='leap') horizon.setHex(0x0c1029).lerp(ink.setHex(hues.sunset),MathUtils.smoothstep(j.progress,.39,.85))
    if (id==='sunken-city') horizon.setHex(0x154162)
    if (id==='leng-slide') horizon.setHex(0x332334)
    night.value = 1
    u.uStarlit.value = +west
    stars.value = west || id==='cats' || id==='kadath' || id==='leap' ? 1 : 0
    const brightness = west ? .43 : .29
    u.uDirect.value.setHex(0xffe1ce).multiplyScalar(brightness)
    u.uAmbient.value.setHex(0xabc4ff).multiplyScalar(.52+brightness*.42)
    u.uSun.value.set(.44,.68,.53).normalize()
    u.uHazeDistance.value = west ? 540+4800*MathUtils.smoothstep(j.light,1,2) : id==='cats' || id==='kadath' || id==='leap' ? 6000 : 299
  }
  return { dome:firmament,factory,set }
}
