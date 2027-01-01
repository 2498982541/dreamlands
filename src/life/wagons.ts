import { Group, ShapeUtils, Vector2 } from 'three'
import type { Vec3 } from '../core/frames.ts'
import { Shapes, tau } from '../travel/shapes.ts'
import { freight } from './luggage.ts'

const oak=0x66331e, iron=0x382427, gilt=0xefad46, bone=0xffdda1, kohl=0x1d1925, clay=0xc4522a
const colours=[0x227074,0x963540,0x4f4978,0x97472a]
const names=['cat','hawk','ram','lion']
type P=[number,number]

// A relief sunk into each flank. The figures stride in profile with their faces turned out.
function carving(m:Shapes,side:number,kind:number) {
  function panel(colour:number,depth:number,points:P[]) {
    const p=points.map(([x,y])=>new Vector2(x,y))
    const point=(i:number,h:number):Vec3=>[side*(.801+h),1.174+p[i].y,p[i].x]
    const triangles=ShapeUtils.triangulateShape([ ...p ],[])
    for(const [a,b,c] of triangles) m.grid(1,1,colour,(u,v)=>point(v?c:u?b:a,depth))
    for(let j=0;j<p.length;j++) m.grid(1,1,colour,(u,v)=>point((j+u)%p.length,depth-.032*v))
  }
  function jewel(colour:number,h:number,x:number,y:number,w:number,r:number) {
    panel(colour,h,Array.from({length:12},(_,i)=>[x+Math.cos(tau*i/12)*w,y+Math.sin(tau*i/12)*r]))
  }
  const skin=kind===0?kohl:kind===1?bone:kind===2?0xe19354:0xe7a43e
  for(const s of [-1,1]) {
    const mirror=(p:P[])=>p.map(([x,y]):P=>[x*s,y])
    panel(clay,.04,mirror([[.01,.73],[.17,.71],[.24,.59],[.55,.49],[.84,.84],[.89,.78],[.63,.36],[.51,.35],[.14,.47]]))
    panel(gilt,.059,mirror([[.67,.65],[.73,.71],[.82,.63],[.76,.56]]))
    panel(bone,.067,mirror([[.83,.81],[.855,.97],[.9,.87],[1.04,.93],[.99,.83],[.86,.75]]))
    panel(clay,.038,mirror([[.02,.24],[.19,.28],[.34,.019],[.48,-.022],[.47,-.063],[.26,-.063]]))
  }
  panel(clay,.062,[[-.26,.64],[-.08,.74],[-.06,.91],[.06,.91],[.08,.74],[.26,.64],[.116,.41],[-.116,.41]])
  panel(bone,.08,[[-.126,.45],[.126,.45],[.42,.14],[.21,.071],[-.28,.15]])
  panel(gilt,.093,[[-.14,.43],[.14,.43],[.21,.35],[-.18,.35]])
  panel(0x2e9395,.085,[[-.27,.71],[0,.66],[.27,.71],[.17,.573],[0,.522],[-.17,.573]])
  jewel(gilt,.099,0,.668,.082,.083)
  if(kind===0) {
    panel(kohl,.102,[[-.22,1.204],[-.078,1.134],[.08,1.134],[.22,1.204],[.184,1.02],[.21,.953],[.08,.816],[-.08,.816],[-.21,.953],[-.184,1.02]])
    for(const s of [-1,1])panel(clay,.116,[[.179*s,1.15],[.095*s,1.093],[.164*s,1.05]])
  } else if(kind===1) {
    panel(bone,.102,[[-.24,.78],[-.17,1.056],[-.08,1.165],[.102,1.148],[.254,1.057],[.181,.962],[.072,.948],[.101,.792],[-.058,.842]])
    panel(gilt,.124,[[.23,1.065],[.358,1.014],[.326,.891],[.273,.96],[.11,.966]])
    panel(kohl,.128,[[-.147,1.052],[.05,1.115],[.183,1.06],[.057,.987],[-.073,.854],[-.046,1.009]])
    jewel(gilt,.145,.045,1.057,.05,.034)
    jewel(kohl,.163,.06,1.055,.022,.025)
    return
  } else {
    if(kind===2) {
      for(const s of [-1,1]) {
        const horn:P[]=[]
        for(const f of [1,-1]) for(let i=0;i<=16;i++) {
          const u=f===1?i/16:1-i/16,a=u*5.1+.75,r=.252-.16*u+f*(.068-.057*u)
          horn.push([s*(.264-r*Math.cos(a)),.965+r*Math.sin(a)])
        }
        panel(bone,.116,horn)
      }
    } else {
      panel(0xa4381d,.083,Array.from({length:36},(_,i)=>{
        const a=tau*i/36,r=i%2?.274:.355
        return [r*Math.cos(a),.99+r*Math.sin(a)]
      }))
      for(const s of [-1,1]) jewel(gilt,.102,s*.186,1.095,.068,.076)
    }
    panel(skin,.119,[[-.187,1.082],[-.13,1.166],[.13,1.166],[.187,1.082],[.146,.92],[.055,.773],[-.055,.773],[-.146,.92]])
    jewel(bone,.133,0,.887,.109,.076)
  }
  for(const s of [-1,1]) {
    panel(kind? kohl:gilt,.148,[[.033*s,.974],[.087*s,1.041],[.161*s,1.047],[.111*s,.98]])
    panel(kind?gilt:kohl,.159,[[.089*s,.976],[.107*s,1.033],[.082*s,1.031]])
  }
  panel(kind?kohl:clay,.163,[[-.059,.927],[0,.866],[.059,.927]])
}

function wagon(kind:number) {
  const rim=new Shapes(),wood=new Shapes(),cloth=new Shapes(),frieze=new Shapes(),trim=new Shapes()
  const dye=colours[kind]
  for(const z of [-.93,.93]){
    wood.rod(iron,[-1,.56,z],[1,.56,z],.096)
    for(const s of [-1,1]) {
      const tyre=[[.443,-.055],[.536,-.065],[.56,-.039],[.56,.039],[.536,.065],[.443,.055],[.443,-.055]]
      rim.grid(20,6,(_,v)=>v>.18&&v<.64?iron:v>.66?gilt:oak,(u,v)=>{
        const [r,x]=tyre[Math.round(v*6)]
        return [s*(.96+x),.56+r*Math.cos(tau*u),z+r*Math.sin(tau*u)]
      })
      for(let j=0;j<10;j++) {
        const a=j*tau/10
        rim.rod(j%2?oak:0xa36b35,[s*.966,.56,z],[s*.966,.56+.475*Math.cos(a),z+.475*Math.sin(a)],.038,.029,4)
      }
      rim.rod(gilt,[s*.88,.56,z],[s*1.082,.56,z],.131,.093,8)
      rim.oval(iron,[s*1.086,.56,z],[.054,.094,.094],6)
    }
  }
  for(const s of [-1,1]) {
    wood.grid(1,1,dye,(u,v)=>[s*.789,.76+1.778*v,(u-.5)*2.863])
    wood.grid(1,1,oak,(u,v)=>[(u-.5)*1.597,.76+1.778*v,s*1.43])
    for(const y of [.75,.923,2.49]) wood.rod(oak,[s*.777,y,-1.555],[s*.777,y,1.555],.098)
    for(const y of [1.03,2.443]) trim.rod(gilt,[s*.811,y,-1.46],[s*.811,y,1.46],.035)
    for(const z of [-1.441,1.441]) {
      wood.rod(oak,[s*.771,.68,z],[s*.806,2.647,z],.092,.063,8)
      trim.oval(gilt,[s*.806,2.69,z],[.103,.146,.103],8)
      trim.rod(gilt,[s*.815,.83,z],[s*.815,1.02,z],.104)
      trim.rod(gilt,[s*.815,2.27,z],[s*.815,2.5,z],.098)
    }
    for(const z of [-1.267,1.267]) {
      trim.rod(gilt,[s*.812,1,z],[s*.812,2.485,z],.04)
      for(let i=0;i<4;i++) trim.oval(bone,[s*.832,1.226+.335*i,z],[.041,.072,.067],5)
    }
    wood.rod(oak,[s*.641,.69,1.28],[s*.48,1.291,3.443],.066,.045)
    const arch=(u:number)=>Math.sin(Math.PI*u)
    cloth.grid(14,1,dye,(u,v)=>[(u-.5)*1.826,2.5+v*.644*arch(u),s*1.456])
    for(const y of [.78,2.49]) wood.rod(oak,[-.87,y,1.46*s],[.87,y,1.46*s],.081)
    carving(frieze,s,kind)
  }
  for(let j=0;j<9;j++) cloth.grid(14,3,j%2?dye:j===4?gilt:0xe6b979,(u,v)=>{
    const f=Math.PI*u,a=(j+v)/9
    return [-.96*Math.cos(f),2.47+Math.sin(f)*(.69+.042*Math.cos(a*8*Math.PI))-.08*Math.sin(Math.PI*a),3.22*(a-.5)]
  })
  for(const z of [-1.61,1.61]) trim.grid(16,4,gilt,(u,v)=>[
    -(.956+.038*Math.sin(v*tau))*Math.cos(Math.PI*u),2.47+(.719+.038*Math.sin(v*tau))*Math.sin(Math.PI*u),z+.038*Math.cos(v*tau)])
  const m=freight('wagon-'+names[kind],[[wood,'oak'],[cloth,'canvas'],[rim,'timber',true],[trim,'bronze'],[frieze,'lacquer']])
  return m
}
export async function wagons(turn:()=>Promise<void>){
  const root=new Group(), carts:ReturnType<typeof wagon>[]=[]
  for(let j=0;j<names.length;j++) {
    await turn()
    carts.push(wagon(j))
  }
  root.add(...carts)
  return {root,carts}
}
