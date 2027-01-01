import { random } from '../../core/random.ts'
import { black, oval, place, sheet, turn, Work, type Ring } from './stone.ts'
import { tau } from './plan.ts'

function body(rows:Ring[],n:number) {
  return turn(rows,n).rotateZ(-Math.PI/2)
}

export function dolphin(near:boolean) {
  const w=new Work(),n=near?24:12
  const skin=w.add(body([
    [-2.18,.028,.036,0,.08],[-2,.1,.071,0,.06],[-1.74,.124,.089,0,.042],
    [-1.31,.17,.15],[-.78,.25,.237,0,-.063],[-.29,.35,.316,0,-.052],
    [.15,.431,.368,0,-.039],[.69,.46,.426],[1.12,.4,.356,0,.008],
    [1.38,.335,.28,0,.012],[1.52,.26,.204,0,.017],[1.58,.14,.147,0,.097],
    [1.86,.107,.12,0,.13],[2.06,.072,.068,0,.118],[2.12,.027,.028,0,.104],
  ],n),0x648fa0)
  const {position:p,color}=skin.attributes
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i)
    const shade=.13+.87*Math.min(1,Math.max(0,.14-(y+.084*Math.cos(x*3))*3.9))
    color.setXYZ(i,shade*.79,shade*.86+.08,.17+shade*.69)
  }
  w.add(turn([[.27,.47,.105,0,-.25],[.45,.319,.079,0,-.36],[.64,.17,.052,0,-.5],
    [.75,.094,.032,0,-.67],[.787,.02,.011,0,-.81]],10),0x506d85)
  for(const s of [-1,1]) {
    const fin=(rows:Ring[],c:number)=>w.add(turn(rows,near?10:6).rotateX(s*Math.PI/2),c)
    fin([[.3,.267,.077,.127,.67],[.52,.18,.049,.273,.51],[.78,.13,.037,.373,.28],
      [.93,.073,.021,.421,.113],[1,.017,.011,.41,-.026]],0x507685)
    fin([[.01,.201,.041,0,-2],[.18,.27,.053,0,-2.023],[.45,.216,.036,0,-2.116],
      [.62,.114,.023,0,-2.242],[.7,.014,.013,0,-2.37]],0x48647b)
    w.add(oval(1.36,-.07,s*.278,.065,.039,.03,8),black)
    if(near) {
      w.add(oval(1.382,-.058,s*.3,.012,.012,.012,8),0xffffff)
      w.add(oval(1.78,-.153,s*.098,.286,.012,.034,8),black)
    }
  }
  return w
}

export function fish(near:boolean) {
  const w=new Work()
  w.add(body([[-.21,.018,.011],[0,.086,.041],[.097,.071,.038],[.2,.014,.009]],near?8:4),0xe1f6d9)
  w.add(sheet(1,2,(i,j)=>[i?-.16:-.32+.063*(j%2),(j-1)*(i?.017:.093),0]),0x94c6d1)
  if(near) {
    w.add(turn([[.061,.092,.013,0,.03],[.121,.014,.009,0,-.054]],5),0xa5c694)
    for(const s of [-1,1]) w.add(oval(.109,.017,.035*s,.012,.012,.008,6),black)
  }
  return w
}

export function schools() {
  const rng=random('porpoise-water'),list=[]
  for(const [x,y,z] of [[-21,10,-14],[-29,15,26],[-8,13,-50],[16,7,8],[-44,9,7],
    [12,14,70],[43,19,112],[-21,23,97],[17,24,142],[-34,6,-49],[-49,12,56]]) {
    const a=rng()*tau
    for(let i=0;i<42;i++) {
      const d=rng()*2-1
      const u=d*6,r=(1-d*d)*2.1
      list.push(place(x+u,y+Math.sin(3*d)+r*(rng()-.5),z+Math.cos(3*d)+r*(rng()-.5),a,.65+rng()*.85))
    }
  }
  return list
}

export function air() {
  const w=new Work()
  w.add(oval(0,0,0,.044,.05,.044,10),0xdfffff)
  return w
}

export function bubbles() {
  const rng=random('the way to the keel')
  const list=[]
  for(let i=0;i<630;i++) {
    const a=tau*rng(), r=(.4+2.03*rng())*(i%3?.48:1.08)
    list.push(place(r*Math.cos(a),i%34,r*Math.sin(a)-48,0,.31+1.09*rng()))
  }
  return list
}
