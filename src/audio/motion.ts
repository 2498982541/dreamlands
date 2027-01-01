import { hoofBeat, horseCycle } from '../creatures/gait.ts'
import type { Events } from '../core/events.ts'
import { random } from '../core/random.ts'
import { sailing } from './sail.ts'
import type { Player, Scene } from './types.ts'

export const cues:Record<string,string>={
  thunder:'torrent', singing:'harbour', breaker:'surf', silence:'', ether:'waste',
  'lunar-rim':'mountain','oil-swell':'surf',purr:'monolith',leap:'wing',earthrise:'silver',
  rooftops:'breeze',inn:'harbour',sail:'surf','waves-cease':'','west-wind':'breeze','rose-clouds':'silver',
  'three-horns':'bronze','glass-call':'shantak','star-crown':'mountain',drums:'monolith',
  'gug-breath':'monolith','koth-door':'creak','iron-ring':'silver',flute:'mountain',slide:'waste',
  surf:'surf','ivory-flute':'mountain',echo:'drip',ghasts:'ravens',talons:'step','wing-rush':'wing',
  'thok-fires':'torrent',release:'wing','winged-lions':'wing',seep:'drip','deep-wind':'waste',
  plunge:'surf',dolphins:'drip','last-flame':'breeze','receding-walls':'drip',hinge:'creak',
  meeping:'ghoul-meep',forest:'ravens',chime:'silver',fountains:'drip',evening:'silver',
}

export function movement(ctx:BaseAudioContext,to:GainNode,fields:Map<string,AudioBuffer>,
  scenes:Record<string,Scene>) {
  const rand=random('footfalls')
  function sample(name:string,seconds:number,synth:(t:number,noise:number)=>number) {
    const b=ctx.createBuffer(1,seconds*ctx.sampleRate,ctx.sampleRate)
    const samples=b.getChannelData(0)
    let low=0
    for(let i=0;i<samples.length;i++) {
      low+=.07*(rand()-.5-low)
      samples[i]=synth(i/ctx.sampleRate,low)
    }
    fields.set(name,b)
    return b
  }
  const sin=Math.sin, exp=Math.exp
  sample('step',.32,(t,n)=>(.19*sin(630*t-920*t*t)+n*1.6)*exp(-36*t)
    +.47*n*exp(-Math.abs(t-.075)*49))
  sample('wing',1.12,(t,n)=>n*1.4*exp(-((t-.36)**2)/.036)+n*.55*exp(-((t-.68)**2)/.019))
  // A short leather compression, a quieter release and the brush of cloth.
  // Change the resonant body and grain envelope with the material.
  for(const [surface,hz,ring,grain,tail,gain] of [
    ['stone',96,.24,.21,33,.30],['wood',122,.34,.15,26,.41],['leaves',76,.08,.56,22,.30],
    ['gravel',89,.16,.71,35,.38],['snow',65,.06,.35,17,.29],['sand',72,.08,.82,42,.25],
    ['water',138,.02,.66,29,.21],['bone',177,.47,.25,39,.27],['moss',61,.05,.42,25,.22],
  ] as const) for(let i=0;i<6;i++) {
    const tone=2*Math.PI*hz*(.935+.13*rand()), roll=.049+.033*rand()
    let soft=0
    sample(surface+i,.34,(t,n)=>{
      soft+=.16*(n-soft)
      const body=sin(tone*t*(1-.91*t))+.45*sin(tone*.61*t)
      const sole=.15*(body+ring*sin(2.36*tone*t))*exp(-tail*t)*(1-exp(-420*t))
      const brush=(.32*soft+grain*n)*exp(-Math.abs(t-roll)*tail)
      return (sole+brush)*gain
    })
  }
  // Two tons of stone lifted by a finger's width and let down again.
  sample('stir',3.6,(t,n)=>n*(1.5*exp(-(((t-.7)/.5)**2))*(.7+.3*sin(61*t))+(t<2.72?0:3.4*exp(-9*(t-2.72))))
    +(t<2.72?0:.34*sin(2*Math.PI*37*(t-2.72))*exp(-5*(t-2.72))))
  sample('dream-break',2.4,t=>(.088*sin(355*t-2*exp(-12*t))+.04*sin(534*t)+.021*sin(716*t))
    *(1-exp(-22*t))*exp(-2.1*t))
  const wind=ctx.createBufferSource(), air=ctx.createGain()
  wind.buffer=sample('air',3,(t,n)=>n*(.85+.15*sin(4*Math.PI*t/3)))
  wind.loop=true
  air.gain.value=0
  wind.connect(air).connect(to)
  wind.start()
  const voices=new Set<AudioBufferSourceNode>()
  function play(name:string,volume:number) {
    const clip=scenes[name], buffer=clip?clip.buffer:fields.get(name)
    if(!buffer||voices.size>=7) return
    const src=ctx.createBufferSource(), level=ctx.createGain()
    src.buffer=buffer
    src.playbackRate.value=.93+rand()*.14
    const now=ctx.currentTime
    level.gain.setValueAtTime(volume,now)
    level.gain.setTargetAtTime(0,now+2,.45)
    src.connect(level).connect(to)
    voices.add(src)
    src.onended=()=>voices.delete(src)
    if(clip) {
      const {seconds,takes}=clip.cut
      src.start(now,Math.floor(rand()*takes)*seconds,seconds)
    } else src.start(now,name==='ravens'||name==='drip'?1.3:0,5)
  }
  let last=-1,variant=0
  function plant({ground,strength}:Events['footstep']) {
    if(ctx.currentTime-last<.3) return
    last=ctx.currentTime
    const surface=ground==='planks'?'wood':['snow','sand','water','bone','moss'].includes(ground)?ground:
      ['silt','gravel'].includes(ground)?'gravel':
      ['meadow','forest','grass','leaves'].includes(ground)?'leaves':'stone'
    variant=(variant+1+Math.floor(rand()*5))%6
    play(surface+variant,strength*(.48+.09*rand()))
  }
  const sea=sailing(ctx,to)
  let step=0,beat=0
  function update({mode,time,stride,wind,speed,airborne}:NonNullable<Player['motion']>) {
    const flying=mode==='free'||mode==='flying'||mode==='gaunt'
    const ship=mode==='aboard'
    const rush=Math.min(.84,(flying||ship&&airborne?speed/80:0)+Math.abs(wind)*.43)
    air.gain.setTargetAtTime(rush,ctx.currentTime,.17)
    const foot=horseCycle(stride,speed)
    if(mode==='mounted'&&!airborne&&speed>.3&&hoofBeat(horseCycle(step,speed),foot,speed)) play('hoof',.49+rand()*.16)
    step=stride
    sea(ship?speed:undefined,airborne)
    // Night-gaunts fly without a sound.
    const cycle=Math.floor(time*2.4/(2*Math.PI))
    if(cycle!==beat&&mode==='flying') play('wing',.65)
    beat=cycle
  }
  return {update,plant,trigger(name:string,gain=1){ play(cues[name]??name,.68*gain) }}
}
