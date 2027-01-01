import { Color, Group, MathUtils, Mesh, Vector2, Vector3 } from 'three'
import { stableId } from '../../core/random.ts'
import type { Attach } from '../../core/site.ts'
import { flock } from '../../creatures/shantak/flock.ts'
import { Watch, night } from './omen.ts'
import { arc, forms, levels, walk, watch } from './range.ts'
import { tableau } from '../../creatures/yak/model.ts'
import { mountain } from './rock.ts'
import { sand } from './sand.ts'

export const attach:Attach=async rt=>{
  const {root,site,events}=rt
  const params=new URLSearchParams(location.search)
  const view=site.views[Number(params.get('view')??0)]
  const still=params.has('shot')
  const walking=still && view.name==='sentinels-walking'
  const cue:Record<string,number>={
    'sentinel-reveal':98,'sentinels-range':-1,'sentinels-near':53,'sentinels-walking':37,cairn:37,
  }
  const eye=new Vector3(...view.eye), base=new Vector3(...site.origin)
  const glow={value:0}, drift={value:0}, stride={value:new Vector2()}
  const factory=mountain(glow,drift,stride,{value:eye})
  const [ground,birds,carvings]=await Promise.all([
    sand(rt),flock(rt,rt),
    Promise.all(forms.map(form=>Promise.all(levels.map(i=>rt.use(i ? form+'-'+i : form,factory))))),
  ])
  const travellers=still && view.name==='sentinels-range' &&
    await tableau(rt,[-930,-393.71,1152],[-926,-393.94,1152],.055)
  const omens=new Watch(), range=new Group()
  const revealed=stableId(site.id+'/'+watch), striding=stableId(site.id+'/'+walk)
  const figures=arc.map((s,i)=>{
    const pivot=new Group(), motion=new Vector2()
    const id=stableId(site.id+'/seat-'+i)
    pivot.name='watcher-'+i
    // The fleet can see the range before the omen starts ticking.
    pivot.position.set(s.x,s.y,s.z)
    pivot.rotation.y=s.yaw
    pivot.scale.setScalar(s.scale*10)
    for (const [level,model] of carvings[s.form].entries()) {
      const detail=model.clone()
      detail.visible=level===3
      detail.traverse(m=>{
        if (!(m instanceof Mesh)) return
        m.onBeforeRender=()=>{
          m.material.uniforms.uStride.value=motion
          m.material.uniforms.uId.value=motion.x && omens.moving ? striding : glow.value>.63 ? revealed : id
          m.material.uniformsNeedUpdate=true
        }
      })
      pivot.add(detail)
    }
    range.add(pivot)
    return {pivot,motion}
  })
  root.add(range)
  const grit=root.getObjectByName('shingle')!
  const light=site.light.horizon
  const sick=new Color(0xa6df61), dusk=new Color(0x738277), cold=new Color(0x405463)
  const hue=new Color()
  let seconds=0
  const signal=(name:string)=>events.emit('event',{site:site.id,name})
  if (walking) { omens.risen.add(4); omens.risen.add(9) }
  // In the film nobody's glance moves them: they rise ('rise-4') and turn to the lens ('turn-7') on cue.
  const cued=new Map<string,number>()
  const offCue=events.on('event',e=>{ if(e.site===site.id && !cued.has(e.name)) cued.set(e.name,seconds) })
  const since=(name:string,over:number)=>MathUtils.smoothstep(seconds-(cued.get(name)??Infinity),0,over)
  const off=events.on('tick',tick=>{
    const at=window.dreamlands, filmed=!!at && 'filmed' in at
    const dt=tick.seconds
    if (walking && !at) tick.clock.hours=23
    if (at) eye.copy(at.eye).sub(base)
    const dark=night(tick.clock.hour)
    if (at?.game && (at.game.sim.frame!=='surface' || eye.lengthSq()>5900**2)) return
    grit.visible=eye.lengthSq()<2700**2
    seconds+=dt
    drift.value=seconds
    const woken=Math.min(...[...cued].filter(([name])=>name.startsWith('rise-')).map(([,t])=>t))
    const stage=filmed ? seconds-woken : at?.game?.sim.rush ?? cue[view.name]
    glow.value=MathUtils.smoothstep(stage,2,6)
    // One flare as the walker comes out on the plain, then the clouds brood and pulse.
    const flash=.6+.12*Math.sin(seconds*.37)+.4*MathUtils.smoothstep(stage,2,5)*(1-MathUtils.smoothstep(stage,16,60))
    const shade=1-.45*MathUtils.smoothstep(620-eye.z,0,500)
    hue.copy(dusk).lerp(sick,Math.min(1,glow.value*flash*shade))
    if (dark) hue.lerp(cold,.94)
    site.light.horizon=hue.getHex()
    if (at && !still && !filmed) {
      const sim=at.game?.sim
      // They walk for who is carried north on the shantak, as in the book, not for one who only flies about.
      const air=sim ? sim.mode==='flying' : eye.y>70
      const changed=omens.update(at.camera,eye,tick.clock.hour,air,sim ? -sim.velocity.z : 0,dt)
      if (changed>=0) { signal('turned-away'); signal('displaced') }
    }
    omens.pace(tick.clock.hour,dt)
    for(let i=0;i<figures.length;i++) {
      const s=arc[i], {pivot,motion}=figures[i]
      const up=filmed ? since('rise-'+i,12) : Number(omens.risen.has(i))
      const phase=(filmed ? Math.max(0,seconds-(cued.get('rise-'+i)??seconds))*.45 : omens.step)+i*1.86
      motion.set(up,Math.sin(phase))
      pivot.rotation.y=MathUtils.lerp(s.yaw,-1.07+.14*Math.sin(phase),up)
      pivot.position.set(s.x+omens.offset[i],s.y,s.z)
      pivot.position.z+=480*up
      pivot.position.x+=200*Math.sin(.42*phase)*up
      pivot.position.y+=(158-36*Math.cos(2*phase))*up
      const turned=since('turn-'+i,5)
      if (turned) pivot.rotation.y=MathUtils.lerp(pivot.rotation.y,Math.atan2(eye.x-pivot.position.x,eye.z-pivot.position.z),turned)
      const d=pivot.position.distanceTo(eye)/s.scale
      const level=d<615 ? 0 : d<1520 ? 1 : d<3490 ? 2 : 3
      for (let j=0;j<4;j++) pivot.children[j].visible=level===j
    }
    birds.update(eye,seconds,stage-7,omens.offset)
  })
  return ()=>{
    off()
    offCue()
    site.light.horizon=light
    range.removeFromParent()
    birds.dispose()
    if(travellers) travellers()
    ground()
  }
}
