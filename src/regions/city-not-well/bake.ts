import { arch, bay, chimney, hip, pier } from '../_kit-rim/house.ts'
import { at, build, Form, frame, matrix, solid, type Frame, type Works } from '../_kit-rim/model.ts'
import { pi, sides } from '../_kit-rim/plan.ts'
import { roofs } from './site.ts'
export { inputs } from '../_kit-rim/model.ts'

function curtain(w:Works,f:Frame,n:number) {
  const length=n*8
  const wall=w.part('wall-limestone')
  const row=(y:number,d:number)=>[f(-length/2,y,d),f(length/2,y,d),f(length/2,y,-3),f(-length/2,y,-3)]
  wall.band(0xb39473,row(-2,1.21),row(9.6,0))
  wall.block(0x86705b,0,-1.4,-.6,length,2.32,4.2,f,.17)
  wall.block(0xe1c294,0,8.76,-.93,length,.51,3.93,f)
  wall.block(0xad8063,0,9.54,-1,length,1.08,3.96,f)
  solid(w.body,0,-2,-.58,length,12.62,3.62,f)
  w.sky.box(0xc49770,0,-2,-1,length,12,4,f)
  for(let j=0;j<n;j++) {
    const x=(j-(n-1)/2)*8
    w.put('corbels-trim',matrix(frame(f,x,0,0)),p=>{
      p.block(0xa0765c,0,-.7,.56,1.54,4.6,2.62)
      p.block(0xd1ab7f,0,3.9,.56,1.61,.34,2.78)
      p.block(0xa98360,0,4.24,.4,1.14,4.52,1.86)
      for(const u of [-3,-1,1,3]) {
        p.block(0xc9966c,u,10.62,.33,1.31,1.2,1.13)
        p.block(0xe6c390,u,11.82,.33,1.49,.21,1.28)
        p.block(0xba926d,u,8.05,.38,.58,.71,.82)
      }
    })
    solid(w.body,x,-.4,.53,1.54,4.21,2.62,f)
  }
}

function spire(w:Works,x:number,z:number,h:number,r:number) {
  const wall=w.part('wall-limestone'),roof=w.part('spire-turquoise')
  wall.lathe(0xbe9878,x,z,[[-1,r+.64],[1,r+.54],[1.45,r+.25],[10,r],[h-6,r],
    [h-5.42,r+.51],[h-5.11,r+.59],[h-4.78,r+.34]],12)
  for(let i=0;i<10;i++) {
    const a=i*pi/5,f=at(x+(r-.32)*Math.sin(a),h-4.78,z+(r-.32)*Math.cos(a),a)
    w.put('campanile-trim',matrix(f),p=>{
      p.lathe(0xdabd99,0,0,[[0,.42],[.28,.42],[.39,.26],[3.19,.22],[3.32,.4],[3.6,.42]],8)
      p.block(0xe8c492,0,3.6,0,1.54,1.18,1.1)
    })
  }
  wall.lathe(0x534243,x,z,[[h-4.78,r*.64],[h-.2,r*.59]],10)
  roof.lathe(0x365852,x,z,[[h-.17,r+.54],[h+.33,r+.79],[h+.52,r+.66],[h+1,r+.28],
    [h+3.6,r*.73],[h+7,.64],[h+9.68,.13]],12)
  w.part('finial-bronze').lathe(0xce9648,x,z,[[h+8,.33],[h+8.65,.42],[h+9,.22],[h+10.62,.08]],8)
  solid(w.body,x,-.4,z,r*1.73,h+.4,r*1.73)
  w.sky.lathe(0xd4a96a,x,z,[[-2,r+.5],[h,r],[h+9,.2]],7)
}

function balcony(w:Works,x:number) {
  const f=at(x,10.3,26)
  const wood=w.part('balcony-oak')
  w.floor('balcony-oak',0x653939,0,0,0,7.9,.61,5.6,f)
  wood.block(0x984b34,0,1.56,2.7,7.94,.22,.25,f)
  for(let i=-6;i<=6;i++) wood.lathe(0x794330,i*.6,2.7,[[.58,.12],[.9,.15],[1.04,.09],[1.63,.1]],6,f)
  for(const s of sides) {
    wood.rod(0x6e4237,f(s*3.13,-2.34,-2.21),f(s*3.13,.04,2.31),.23)
    wood.block(0x623d32,3.79*s,.61,2.65,.31,4.67,.31,f)
    wood.block(0x7e4234,3.79*s,.61,0,.29,1.19,5.16,f)
  }
}

function ladder(w:Works,f:Frame,i:number) {
  const wood=w.part('ladder-oak')
  for(const s of sides) {
    const u=s*.53,end=4.4+s*(.38+.1*i)
    wood.block(0x6f4633,u,.04,0,.18,.22,2*end,f)
    const splinter=(v:number)=>[f(u-.09,.07,v),f(u+.09,.07,v),f(u+.09,.24,v),f(u-.09,.24,v)]
    const top=splinter(end)
    top[1]=f(u+.09,.07,end+1.1)
    top[2]=f(u+.09,.24,end+.63)
    wood.band(0xd7ae77,splinter(end-.11),top)
  }
  for(let j=-6;j<=6;j++) w.put('rung-oak',matrix(frame(f,0,.17,.52*j)),p=>p.rod(0x97714c,[-.53,0,0],[.53,0,0],.085,7))
  for(const s of sides) wood.rod(0xbd8d57,f(s*.53,.16,3.64),f(s*.16,.085,3.64+s*.24),.084)
  wood.block(0x755542,1.4,.03,5.1,.21,.2,2.43,frame(f,0,0,0,-.25))
}

export const bake=build(w=>{
  for(const s of sides) {
    curtain(w,at(0,0,24*s,s<0?pi:0),8)
    curtain(w,at(32*s,0,0,s*pi/2),6)
    for(const t of sides) spire(w,s*31,23*t,16+(s+t+2)*1.54,4)
    spire(w,32*s,2*s,18+2*s,3.55)
  }
  spire(w,-6,-4,31,5.08)
  spire(w,12,9,26,3.44)
  const walls=w.part('houses-plasterWarm')
  w.floor('vault-dryStone',0x917562,0,-.28,0,59,10.8,43)
  for(const [i,{x,z,h,rise}] of roofs.entries()) {
    const f=at(x,10.52,z+5)
    const c=[0xe2bb84,0xbf7452,0xe9c59d,0xd39862][i%4]
    const height=h-7
    for(const u of [-4.6,0,4.6]) bay(w,frame(f,u,0,0),walls,c,4.6,height,u?'light':'door')
    walls.block(c,0,-.23,-5.24,13.87,height+.23,9.12,f)
    walls.block(0xd6be8b,0,height,-5,14.49,.41,10.56,f)
    const centre=frame(f,0,height+.38,-5)
    hip(w.part('roof-clayRoof'),centre,i%3?0x974534:0x693636,0,7.45,5.72,rise,4.6)
    // A traveller dropping onto a court lands on the tiles.
    solid(w.body,0,-.1,-5,14,height+.86,10,f)
    for(const s of sides) {
      const a=centre(-7.45*s,.38,5.72*s),b=centre(7.45*s,.38,5.72*s)
      const p=centre(-4.6*s,rise,.29*s),q=centre(4.6*s,rise,.29*s)
      w.body.quad(a,b,q,p)
      w.body.quad(b,centre(7.45*s,.38,-5.72*s),centre(4.6*s,rise,-.29*s),q)
    }
    solid(w.body,0,rise-.12,0,9.2,.31,.61,centre)
    chimney(w,at(x+4,h+2,z-2),rise+3)
    w.sky.box(c,x,9,z,14,h-3,10)
  }
  const arcade=w.part('arcade-trim')
  for(const x of [-12,-4,4,12]) {
    pier(w,at(x,0,32),'arcade-trim',0xba866b,4.1,1.25)
    arcade.block(0x965f4e,x,3.86,28,1.31,.59,8)
  }
  for(const x of [-8,0,8]) arch(arcade,at(x,0,32),0xdfb787,3.39,4.06,.76,.69)
  w.floor('arcade-trim',0xae775b,0,8.12,28,26,.55,9.6)
  for(const x of [-20,-8,0,8,20]) balcony(w,x)
  // Broken stiles still lean against the unbroken curtain.
  for(const x of [-20,21]) ladder(w,(u,y,z)=>[x-u,.94*(z+4.96)+y*.34,27.17-z*.34+y*.94],2)
  const cloth=new Form()
  for(const x of [-14,14]) {
    const a=x-2.39,b=x+2.39
    w.part('lines-wool').cable(0xae946c,[a,14.8,28.65],[b,14.8,28.65],.34,.053)
    for(let i=0;i<4;i++) {
      const u=a+.66+1.15*i,v=14.46+.073*(u-x)**2
      const lo=(d:number):[number,number,number]=>[u+d,v-(1.51+.63*(i%2))+.14*d,28.99+.14*Math.sin(i+d)]
      cloth.quad([0xe6cdb3,0x836574,0x884132,0xd8ad85][i],[u-.49,v+.09,28.66],lo(-.52),lo(.52),[u+.49,v+.09,28.66])
    }
  }
  w.effect('washing-wool',cloth)
  for(const [i,[x,z,yaw]] of [[-18,32,.51],[17,31,-.3],[6,29,1.47],[-38,7,.47],[37,14,-.32]].entries())
    ladder(w,at(x,0,z,yaw),i)
})
