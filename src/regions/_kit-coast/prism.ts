import type { SiteRuntime } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { frameToLocal, localToFrame } from '../../core/coordinates.ts'
import { sites } from '../../stream/registry.ts'
import { openSite } from '../../stream/site.ts'

export async function prism(rt:SiteRuntime,name:string) {
  const facets=await rt.use(name,ctx=>({
    ...plain(ctx),
    surface:realmGLSL+`
      uniform vec3 uDay;
      vec3 surface(){
        vec3 n=normalize(vNormal);
        if(dot(n,vView)>0.) n=-n;
        vec3 ray=normalize(vView);
        vec3 facet=reflect(ray,n)*mat3(viewMatrix);
        vec3 lunar=normalize(vec3(-uSun.x*.92,.14-.4*uSun.y,-.86));
        float moon=(.5-.5*cos(6.283185*uDay.z))*(1.-uDay.x);
        float light=max(.16,uDay.x+moon*.86);
        float glitter=pow(max(0.,dot(facet,lunar)),18.)*moon+uDay.x*pow(max(0.,dot(facet,uSun)),12.);
        float rim=pow(1.-abs(dot(n,ray)),3.);
        vec2 uv=vChart*8.;
        vec2 vein=uv*vec2(.27,.046);
        float grain=fleck(vein);
        float seam=fleck(vein*3.2+grain*1.6);
        vec3 spectrum=mix(vec3(.05,1.,.94),vec3(.95,.31,.83),smoothstep(-.79,.61,facet.z));
        vec3 crystal=mix(vColour,spectrum,.36);
        vec3 base=impasto(n,normalize(vFlow),uv,vTone,crystal,1.);
        vec3 reflected=crystal*(.51+.45*grain+.29*seam)*(.16+.79*abs(facet.y)+.86*rim);
        float fire=smoothstep(.55,.94,.62*seam+.38*grain);
        reflected+=vec3(1.,.82,.59)*(1.85*glitter+.71*fire+.13*rim);
        reflected+=moon*vec3(.36,.46,.83)*(.21+smoothstep(.56,.96,grain));
        return base*.52+light*reflected*exp(-length(vView)/1480.);
      }`,
  }))
  facets.scale.setScalar(8)
  facets.rotation.y=-rt.site.yaw
  rt.root.getObjectByName(name)!.add(facets)
  return ()=>facets.removeFromParent()
}

// The site viewer opens just one half of the harbour.
export async function harbour(rt:SiteRuntime,id:string) {
  if(new URLSearchParams(location.search).get('shot')!==rt.site.id) return ()=>{}
  const other=openSite(id,rt.gpu,rt.events)
  const view=Number(new URLSearchParams(location.search).get('view'))
  const eye=localToFrame(rt.site,rt.site.views[view].eye)
  const p=frameToLocal(rt.site,sites[id].origin)
  other.rebase(eye,1)
  await other.request(0)
  other.rebase(eye,1)
  other.root.position.set(...p)
  other.root.rotation.y=sites[id].yaw-rt.site.yaw
  rt.root.add(other.root)
  return ()=>other.dispose()
}
