import { Color, FrontSide, type Vector3 } from 'three'
import type { MaterialFactory } from '../material.ts'
import { stableId } from '../../core/random.ts'
import { localToFrame } from '../../core/coordinates.ts'
import { port,aran } from '../../regions/celephais/plan.ts'
import { footprints } from '../../terrain/places.ts'
import { chartGLSL, filterGLSL } from '../patterns.ts'
import { land } from '../realms/land.ts'
import { radius } from '../../terrain/clipmap.ts'
import { bind, cityClip, type Fields } from '../../terrain/shader.ts'
import regions from '../../../content/world/regions.json' with { type: 'json' }
import { edge } from './water.ts'

const [east,,south]=localToFrame(port,aran)
const summit=`vHeight>${aran[1]*.42} && distance(vUv,vec2(${east},${south}))<${footprints['mt-aran'].radius}.
  ? ${stableId('celephais/mt-aran')}u : uId`
const colours = regions.colours.flat().map(hex => new Color(parseInt(hex,16)))

export function material(eye: Vector3, fields: Fields, step: number, registered?: MaterialFactory, open = false): MaterialFactory {
  const { frame } = fields
  const [realm, palette] = regions.zones[frame].ground
  return ctx => {
    const shared = bind(fields, ctx)
    ctx.uniforms.uEye = { value: eye }
    ctx.uniforms.uStep = { value: step }
    ctx.uniforms.rocks = { value: colours }
    ctx.uniforms.uZone = { value: [+(realm === 'carved'),0,+(realm === 'sublime'),palette] }
    return {
      side: FrontSide,
      objectId:frame==='surface'?summit:undefined,
      vertex: `
        uniform vec3 uEye,uOrigin;
        uniform float uStep;
        out float vHeight;
        ${shared}
        // Preserve narrow spurs when a far cell spans the full cliff.
        float relief(vec2 p,float s) {
          float h=heightAt(p);
          if(s>=128. && p.y< -4700. && nightfall(p)>.97) {
            for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++)
              h=max(h,y(groundAt(p+vec2(i,j)*min(384.,s*.68))));
          }
          return h;
        }
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          p=floor(p*127.+.5);
          float s=uStep;
          vec2 focus=(uEye.xz-unit*.5)/s;
          vec2 centre=floor(focus), parent=centre-mod(centre,2.);
          const float r=${radius}.;
          vec2 q=clamp(centre+p.xz,parent-r,parent+r);
          vec2 side=q-parent;
          // Both SE triangles must split the diagonal at (63,63).
          if(side==vec2(r-1.,r)) q.x+=1.;
          else if(max(abs(side.x),abs(side.y))==r) q-=mod(q,2.);
          vec2 pos=q*s+unit*.5;
          // Project the enclosing view cone onto XZ. Leave a full snap apron
          // beyond the silhouette so no visible triangle uses a flat vertex.
          vec3 forward=-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
          vec2 cone=1./vec2(projectionMatrix[0].x,projectionMatrix[1].y);
          float bound=1./(1.+dot(cone,cone))-forward.y*forward.y;
          vec2 delta=pos-uEye.xz;
          if(bound>0. && dot(delta,forward.xz)+10.*s<length(delta)*sqrt(bound)){
            p=vec3(delta.x,0.,delta.y);
            return;
          }
          vec2 dist=abs(focus-q);
          float morph=smoothstep(r-21.,r-3.,max(dist.x,dist.y));
          vec2 h=mod(q,2.)*vec2(s,-s);
          // One dynamic loop keeps the shoreline filter out of fifteen
          // inlined copies of the same sampler in the D3D shader.
          float y0=0.;
          n=vec3(0.);
          vec2 d=vec2(s,0.);
          int taps=morph>0.?3:1;
          for(int i=0;i<taps;i++){
            vec2 q=pos+(i==0?vec2(0.):i==1?-h:h);
            float weight=i==0?1.-morph:.5*morph;
            float stepSize=i==0?s:2.*s;
            y0+=weight*relief(q,stepSize);
            #ifndef CAST_PASS
            vec2 delta=d*(stepSize/s);
            vec2 gradient=vec2(0.);
            for(int j=0;j<2;j++){
              gradient[j]=heightAt(q-delta)-heightAt(q+delta);
              delta=delta.yx;
            }
            n+=weight*normalize(vec3(gradient.x,2.*stepSize,gradient.y));
            #endif
          }
          #ifndef CAST_PASS
          n=normalize(n);
          vec4 attr=groundAt(pos), page=patchAt(pos);
          float kind=mod(page.z<0.?attr.z:page.z,16.);
          float angle=attr.w*(3.141593/255.);
          vec3 along=vec3(cos(angle),0.,sin(angle));
          vec3 contour=vec3(n.z,0.,-n.x);
          if(dot(contour,contour)<.0001) contour=along-n*dot(along,n);
          t=normalize(kind==1. || kind==5.?cross(n,contour):contour);
          vTangent=vec4(t,1.);
          // Signed relief at a fixed extent gives the folds their own light
          // even when the clipmap spacing changes.
          vec2 span=vec2(48.,0.);
          float mean=.25*(y(groundAt(pos-span))+y(groundAt(pos+span))+
                          y(groundAt(pos-span.yx))+y(groundAt(pos+span.yx)));
          vCurvature=clamp((y0-mean)/34.,-.5,.5);
          #endif
          vHeight=y0;
          vUv=pos;
          vChart=pos-uOrigin.xz;
          p=vec3(pos.x,y0,pos.y)-uEye;
        }`,
      discard: `
        ${chartGLSL}
        ${filterGLSL}
        in float vHeight;
        vec4 vLand,vRealm,biome;
        // Shares of beaten track, lying snow, silt and black rock at this pixel.
        float track=0.,snowy=0.,muddy=0.,black=0.;
        vec3 terrainColour;
        bool seabed=false;
        ${shared}
        ${cityClip(frame)}
        ${edge}
        uniform vec3 rocks[${colours.length}];
        uniform vec4 uZone;
        float road(vec4 b){return (b.w-128.)/7.9;}
        uniform highp sampler2D uNoise;
        vec4 grainAt(vec2 p) { return filteredNoise(uNoise,p); }
        vec4 grainAt(vec2 p,vec2 dx,vec2 dy) { return filteredNoise(uNoise,p,dx,dy); }
        // The four countries round a point and the way between them.
        ivec4 around(vec2 uv,out vec2 t) {
          ivec2 size=textureSize(uAreas,0);
          vec2 p=uv*vec2(size)-.5;
          ivec2 k=ivec2(floor(p)), a=clamp(k,ivec2(0),size-1), b=clamp(k+1,ivec2(0),size-1);
          t=smoothstep(.0,1.,fract(p));
          return 3*ivec4(round(255.*vec4(texelFetch(uAreas,a,0).b,texelFetch(uAreas,ivec2(b.x,a.y),0).b,
            texelFetch(uAreas,ivec2(a.x,b.y),0).b,texelFetch(uAreas,b,0).b)));
        }
        vec3 tint(ivec4 c,vec2 t,int kind) {
          return mix(mix(rocks[c.x+kind],rocks[c.y+kind],t.x),mix(rocks[c.z+kind],rocks[c.w+kind],t.x),t.y);
        }
        vec3 tint(vec2 uv,int kind) { vec2 t; ivec4 c=around(uv,t); return tint(c,t,kind); }
        vec4 cover(float code) {
          int k=int(mod(code,8.));
          return vec4(k==0,k==1||k==5,k==2,k==6);
        }
        vec4 paint(float code, vec3 meadow,vec3 stone,vec3 sand){
          int k=int(mod(code,8.));
          vec3 ink=k==0?meadow:k==1?stone:k==2?sand:k==3?vec3(.79,.87,1.):
            k==4?vec3(.083,.22,.183):k==5?stone*vec3(.39,.46,.67):
            k==6?meadow*vec3(.16,.51,.55):vec3(.49,.31,.16);
          return vec4(ink,mod(floor(code/16.),8.)/7.);
        }
        bool clipped(){
          vec4 attr=groundAt(vUv),page=patchAt(vUv);
          if(missing(vUv,attr) || cutAt(vUv,attr)>.5) return true;
          ${frame==='surface'? `
          if(cityHidden()) return true;
          seabed=textureSize(uEstuary,0).x>1 && cityEye.y>0. && vHeight< -.15 && distance(vUv,vec2(1056.,1744.))<810.;
          if(seabed && vHeight< -7.5) return true;`:''}
          ${frame === 'surface' ? `
          if(vUv.x<brink(vUv.y)) return true;
          vec2 uv=(vUv-edgeMin)/extent;
          float w=clamp((texture(uAreas,uv).a*255.-128.)/127.,-1.,1.);
          float palette=round(texelFetch(uAreas,ivec2(uv*vec2(textureSize(uAreas,0))),0).b*255.);
          if(vHeight<0. && vUv.y> -7900.){ w=1.; palette=${regions.zones.surface.seabed[1]}.; }
          vRealm=vec4(max(-w,0.),1.-abs(w),max(w,0.),palette);` : `
          vRealm=uZone;`}
          float code=page.z<0.?attr.z:page.z;
          if(seabed) {
            vLand=vec4(mod(code,8.),1.,attr.w*(3.141593/255.),vHeight);
            return false;
          }
          vec4 wash=grainAt(washAt(vChart)), tufts=grainAt(tuftsAt(vChart)), grit=grainAt(gritAt(vChart));
          vec2 warp=(wash.rg-.5)*5.1+(tufts.gb-.5)*2.6+(grit.ba-.5)*.68;
          float grain=grit.b+.48*tufts.g+.22*wash.r-.85;
          ${frame === 'surface' ? `
          vec2 patchUv=uv+(warp+(grainAt(warpAt(vChart)).gb-.5)*17.)/extent;
          vec2 way;
          ivec4 near=around(patchUv,way);
          vec3 meadow=tint(near,way,0), stone=tint(near,way,1), sand=tint(near,way,2);` : `
          int i=int(uZone.w)*3;
          vec3 meadow=rocks[i],stone=rocks[i+1],sand=rocks[i+2];`}
          vec2 q=(vUv-edgeMin)/unit-.5;
          ivec2 k=ivec2(floor(q));
          vec2 f=fract(q);
          vec4 a=texel(k),b=texel(k+ivec2(1,0)),c=texel(k+ivec2(0,1)),d=texel(k+1);
          float lane=mix(mix(road(a),road(b),f.x),mix(road(c),road(d),f.x),f.y);
          float width=.21+.5*length(vec2(dFdx(lane),dFdy(lane)));
          vec4 roads=mod(vec4(a.z,b.z,c.z,d.z),16.);
          bool marked=all(greaterThanEqual(roads,vec4(8.))) && all(lessThan(roads,vec4(15.)));
          float edge=abs(lane)+grain*.51;
          float roadInk=marked ? smoothstep(-width,width,3.25-edge)-smoothstep(-width,width,-3.25-edge) : 0.;
          // A page holds one kind to the metre. Wander less there than on the
          // coarse map, or a trail would lose its way, but enough to hide its cells.
          bool fine=page.z>=0.;
          if(fine) q=vUv+warp*.26+(tufts.ar-.5)*1.1+.34*sin(vUv.yx*vec2(2.7,3.1)+tufts.rg*13.)+(grit.rg-.5)*.7-.5*grain;
          else q+=warp/unit;
          k=ivec2(floor(q));
          vec2 t=fine ? fract(q) : smoothstep(.05,.95,fract(q));
          vec4 kind=fine ? vec4(patchAt(vec2(k)).z,patchAt(vec2(k+ivec2(1,0))).z,patchAt(vec2(k+ivec2(0,1))).z,patchAt(vec2(k+1)).z) :
            vec4(texel(k).z,texel(k+ivec2(1,0)).z,texel(k+ivec2(0,1)).z,texel(k+1).z);
          if(fine) kind=mix(kind,vec4(page.z),lessThan(kind,vec4(0.)));
          vec4 weights=vec4(1.-t.x,t.x,1.-t.x,t.x)*vec4(1.-t.y,1.-t.y,t.y,t.y);
          vec4 type=mod(kind,8.);
          float open=1.-roadInk;
          biome=mat4(cover(kind.x),cover(kind.y),cover(kind.z),cover(kind.w))*weights*open;
          track=max(roadInk,dot(vec4(equal(type,vec4(7.))),weights));
          snowy=dot(vec4(equal(type,vec4(3.))),weights)*open;
          muddy=dot(vec4(equal(type,vec4(4.))),weights)*open;
          black=dot(vec4(equal(type,vec4(5.))),weights)*open;
          vec4 swatch=mat4(paint(kind.x,meadow,stone,sand),paint(kind.y,meadow,stone,sand),
                           paint(kind.z,meadow,stone,sand),paint(kind.w,meadow,stone,sand))*weights;
          vLand=vec4(fine?mod(code,16.):roadInk>.5?7.:mod(code,8.),swatch.a,attr.w*(3.141593/255.),vHeight);
          vec3 ink=mix(swatch.rgb,vec3(.18,.139,.086),smoothstep(.66,1.,swatch.a)*.36);
          ink=mix(ink,vec3(.46,.31,.164),roadInk);
          terrainColour=ink*(1.+grain*.08);
          return false;
        }
        #define vColour terrainColour
      `,
      surface: (open ? '#define OPEN\n' : frame !== 'surface' ? '#define DEEP\n' : '') + (registered ? registered(ctx).surface : land),
      colourOnly: open,
    }
  }
}

export default () => ({})
