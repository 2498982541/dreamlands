import type { SiteRuntime } from '../../core/site.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { reach } from '../hatheg-kla/display.ts'

const cliff=(scale:number,deform=''):MaterialFactory=>ctx=>({...plain(ctx),
  vertex:`out vec3 rock;
    uniform vec3 uDay;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      rock=p*${scale}.;
      ${deform}
    }`,
  surface:realmGLSL+rockGLSL+`
    in vec3 rock;
    vec3 surface(){
      settle();
      vec3 g=normalize(vNormal);
      vec3 N=g*mat3(viewMatrix),lean;
      px=dFdx(rock); py=dFdy(rock);
      float fault=fleck(rock.xz*.054+rock.y*.014);
      vec3 bed=vec3(rock.x,rock.y+.12*rock.x-.065*rock.z+2.3*fault,rock.z);
      int layer=int(uMatter[0]);
      int chips=layer==${materials.lava.layer} ? ${materials.basalt.layer} : ${materials.granite.layer};
      Matter m;
      if(abs(N.y)>.73) m=laid(chips,1,bed,N,1.8,lean);
      else m=cragAt(layer,chips,bed,N,smoothstep(.51,.83,fault),lean);
      m.colour*=mix(vec3(.63,.59,.53),vec3(1.13,1.06,1.02),fault);
      vec3 n=normalize(g+mat3(viewMatrix)*lean);
      aged(m,n,g,worldAt(),99.);
      return aired(lightUp(m,n,g,normalize(vFlow),vec2(rock.x-.62*rock.z,bed.y)));
    }`,
})

export async function cliffs(rt:SiteRuntime,name:string,scale=4,deform='') {
  const group=await rt.use(name,cliff(scale,deform))
  group.scale.setScalar(scale)
  rt.root.getObjectByName(name)!.add(group)
  reach(rt,{'debris-pebble':29,'debris-stone':71,'debris-slab':190})
  return ()=>group.removeFromParent()
}
