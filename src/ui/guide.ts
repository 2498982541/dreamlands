import type { controls, Destination } from '../app/controls.ts'
import type { Settings } from '../core/save.ts'
import { end, origin } from '../regions/onyx-path/track.ts'
import { placeName } from '../routes/places.ts'
import { nearDock } from '../terrain/decks.ts'
import type { Controls, Simulation } from '../travel/simulation.ts'
import type { Journey } from './discovery.ts'
import type { Language } from './world.ts'

export const ways={
  'enchanted-wood':['出林的小路沿斯凯河，通往乌撒的红屋顶。','The road follows the Skai out of the wood to the red roofs of Ulthar.'],
  ulthar:['顺流而下，狄拉斯-琳的黑塔下泊着海船。','Downriver the ships lie beneath the black towers of Dylath-Leen.'],
  'dylath-leen':['南边的长堤外，有船去往塞勒菲斯。','Beyond the southern mole a ship sails for Celephaïs.'],
  celephais:['塞勒菲斯的彩船，循西风驶向云中的塞拉尼安。','The painted ships of Celephaïs follow the west wind to Serannian.'],
  serannian:['重返人间的船，仍在玫瑰色的天岸等候。','At the rose-coloured quay the ship waits to bear you down to earth.'],
  north:['北去的船驶向因加诺克，那里终年不见太阳。','Northward the ships sail for sunless Inganok.'],
  inganok:['因加诺克城外，采石人的小路向北攀去。','Beyond Inganok the road of the quarrymen climbs north.'],
  'giant-quarry':['哨兵膝下的石堆旁，睡着比象还大的夏塔克鸟。','By the cairn beneath the sentinels sleep shantaks larger than elephants.'],
  'rock-desert':['北方石堆旁的夏塔克鸟能载人，只怕夜魇。','Shantaks by the northern cairn bear riders and fear only the night-gaunts.'],
  sentinels:['越过哨兵，东北方那一点苍白的灯火便是卡达斯。','Beyond the sentinels, one pale light in the north-east marks Kadath.'],
  kadath:['王座厅北面的拱门外，一只夏塔克鸟面朝永夜等着。','Beyond the north arch of the throne room a shantak waits, facing the endless night.'],
}
type Way=keyof typeof ways
const prompts:Record<string,string[]>={
  board:['登船','Board ship'],black:['登上黑船','Board the black galley'],
  leave:['下船','Go ashore'],deck:['离开舵位','Leave the helm'],dismount:['下坐骑','Dismount'],
  yak:['骑上牦牛','Mount the yak'],horse:['上马','Mount the horse'],camel:['骑上骆驼','Mount the camel'],
  zebra:['骑上斑马','Mount the zebra'],shantak:['骑上夏塔克鸟','Mount the shantak'],
  kadath:['骑入虚空','Ride into the void'],leap:['从夏塔克鸟背上跃下','Leap from the shantak'],
  sarkomand:['走下石阶','Descend the stair'],
  ladder:['攀上绳梯','Climb up the rope ladder'],'ladder-down':['攀下绳梯','Climb down the rope ladder'],
  ascend:['登上石阶','Ascend the stair'],koth:['登上卡斯之塔','Climb the Tower of Koth'],
  'leng-slide':['滑向萨克曼德','Slide to Sarkomand'],'leng-well':['跃入井中','Leap into the well'],
  cats:['随猫群跃回人间','Leap with the cats'],'night-gaunts':['随夜魇下到潘斯谷','Descend with the night-gaunts'],
  'sunken-city':['潜入沉没之城','Dive to the Sunken City'],surface:['浮回船上','Return to the ship'],
  'celephais-serannian':['驶回塞勒菲斯','Sail back to Celephaïs'],
  harbour:['选择港口','Choose a harbour'],cast:['启航','Cast off'],
}

export function sailingTime(port:Destination,lang:Language) {
  const minutes=Math.max(1,Math.round(port.seconds/60))
  return lang==='zh'?'约 '+minutes+' 分钟':'about '+minutes+' min'
}

// The story cuts the ways between, so it says nothing of them.
export function guidance(settings:Settings,book:Journey,input:Awaited<ReturnType<typeof controls>>,roads=true) {
  const {lessons,ridden}=book
  const pending:Way[]=[]
  let at='',since=0,shown=false,still=0,destination='',announce=0
  let intro='',until=0,next=2,road:Way|undefined,remaining=0,last=0
  let landing='',descending=false
  const spot={frame:'',x:0,z:0}
  function way(id:Way) {
    if(roads&&settings.hints&&!book.ways.includes(id)&&!pending.includes(id)) pending.push(id)
  }
  function visit(id:string) {
    if(id==='dylath-leen'||id==='rock-desert'||id==='sentinels'||id==='kadath'||id==='serannian') way(id)
  }
  // A message of the road is gone with its place. The wood and Ulthar speak on being left.
  function drop(id?:Way) {
    if(!id || road===id) road=undefined
    for(let i=pending.length-1;i>=0;i--) if(!id || pending[i]===id) pending.splice(i,1)
  }
  function leave(id:string) {
    if(id==='enchanted-wood'||id==='ulthar') way(id)
    else if(id in ways) drop(id as Way)
  }
  function step(sim:Simulation,c:Controls) {
    const {vehicle:v,position:p,mode}=sim
    if(c.forward||c.right) lessons.move=1
    if(c.yaw||c.pitch) lessons.look=1
    if(c.sprint&&(c.forward||c.right)) {
      lessons.run=1
      if(intro==='run') intro=''
    }
    if(c.jump) {
      lessons.jump=1
      if(intro==='jump') intro=''
    }
    if(v && mode===v.mode && !ridden.includes(v.id)) ridden.push(v.id)
    if(sim.journey?.deck && sim.journey.reverse) descending=true
    if(descending && sim.sailing) {
      descending=false
      way('north')
    }
    if(v && mode==='aboard' && sim.authority==='boarding') landing=nearDock(v.position.x,v.position.z)?.dock.id??''
    if(!v && landing) {
      if(landing==='inganok'||landing==='celephais') way(landing)
      landing=''
    }
    if(sim.frame==='surface' && p.z<=origin[2]+end && p.z>origin[2]+end-60 &&
      Math.abs(p.x-origin[0])<80 && (mode==='walk'||mode==='run')) way('giant-quarry')
  }

  function text(sim:Simulation,narrating:boolean,teach=true) {
    const {time}=sim,lang=settings.language,zh=lang==='zh',i=zh?0:1
    const elapsed=time-last
    last=time
    // Suddenly elsewhere: carried, woken or loaded. Nothing said about the road behind holds here.
    const {x,z}=sim.position
    if(sim.frame!==spot.frame || (x-spot.x)**2+(z-spot.z)**2>100**2) drop()
    spot.frame=sim.frame
    spot.x=x
    spot.z=z
    const pad=input.gamepad,f=pad?'X':'F',h=pad?'Y':'H'
    if(announce>0&&!narrating) announce-=elapsed
    if(input.recalled()||destination!==sim.destination) {
      destination=sim.destination
      announce=5
    }
    const port=input.choice
    if(port) {
      const confirm=port.passage?f:pad?'':zh?'回车':'Enter'
      return placeName(port.id,zh)+' · '+sailingTime(port,lang)+(confirm?(zh?'　':' · ')+confirm+' '+prompts.cast[i]:'')
    }
    if(destination && announce>0) {
      if(narrating) return ''
      return (zh?'驶往 ':'Bound for ')+placeName(destination,zh)
    }
    if(!settings.hints) {
      pending.length=0
      road=undefined
      return ''
    }
    const action=sim.interaction()
    let kind=''
    if(action?.kind==='passage') {
      kind=action.route.id
      if(action.reverse && kind==='sunken-city') kind='surface'
      if(action.reverse && kind==='sarkomand') kind='ascend'
      if(action.reverse && kind==='ladder') kind='ladder-down'
    } else if(action?.kind==='mount') kind=action.vehicle.kind
    else if(action?.kind==='board'&&action.vehicle.kind==='black') kind='black'
    else if(action) kind=action.kind
    else if(sim.sailing && !destination) kind='harbour'
    const key=action && action.kind!=='passage'?kind+action.vehicle.id:kind
    if(key!==at) {
      at=key
      shown=false
      since=still=time
    }
    if(sim.speed>.25) still=time
    if(narrating) return ''
    if(kind) {
      const count=lessons[kind]??0
      if(!shown && (count<2 || time-still>=4)) {
        lessons[kind]=Math.min(2,count+1)
        shown=true
        since=time
      }
      if(shown && time-since<6) {
        const act=kind==='harbour'?'':f+' '+prompts[kind][i]
        return sim.sailing?act+(act?(zh?'　':' · '):'')+h+' '+prompts.harbour[i]:act
      }
    }
    if(!road && pending.length) {
      road=pending.shift()!
      book.ways.push(road)
      remaining=7
    }
    if(road) {
      const line=ways[road][i]
      remaining-=elapsed
      if(remaining<=0) road=undefined
      return line
    }
    if(!teach||sim.mode!=='walk'&&sim.mode!=='run'||time>180) return ''
    if(time>=until) intro=''
    if(!intro && time>=next) {
      intro=!lessons.basic && (!lessons.move||!lessons.look)?'basic':!lessons.run?'run':!lessons.jump?'jump':''
      if(intro) {
        lessons[intro]=1
        until=time+5
        next=until+4
      }
    }
    if(intro==='basic') {
      const move=pad?(zh?'左摇杆移动':'Left stick to move'):(zh?'W A S D 移动':'W A S D to move')
      const look=pad?(zh?'右摇杆环顾':'Right stick to look'):(zh?'移动鼠标环顾':'Mouse to look')
      return [!lessons.move&&move,!lessons.look&&look].filter(Boolean).join(zh?'　':' · ')
    }
    if(intro==='run'&&sim.mode!=='run') return pad?(zh?'按住 LB 奔跑':'Hold LB to run'):(zh?'按住 Shift 奔跑':'Hold Shift to run')
    if(intro==='jump') return (pad?'A':zh?'空格':'Space')+(zh?' 跳跃':' to jump')
    return ''
  }
  return {text,step,visit,leave}
}
