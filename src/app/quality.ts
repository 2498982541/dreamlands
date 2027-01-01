import { governor, lower, median, profile, targetMs, tiers, type Card, type Tier } from '../core/quality.ts'
import type { SaveState } from '../core/save.ts'
import type { FrameGraph } from '../render/graph.ts'

// Read elapsed GPU time asynchronously. The drawing buffer's own fence
// already limits frames in flight, so this needs no additional wait.
function timer(gl:WebGL2RenderingContext) {
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  let query:WebGLQuery|null=null, start=0
  return {
    begin(now:number) {
      if (!ext || query || now-start<125) return
      start=now
      query=gl.createQuery()
      gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
    },
    end(now:number) {
      if (!query) return
      if (now===start) gl.endQuery(ext.TIME_ELAPSED_EXT)
      else if (gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)) {
        const ns=gl.getQueryParameter(query,gl.QUERY_RESULT)
        gl.deleteQuery(query)
        query=null
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) return ns/1e6
      }
    },
  }
}

export function automatic(state:SaveState,card:Card,graph:FrameGraph,apply:()=>void) {
  const clock=timer(graph.renderer.getContext() as WebGL2RenderingContext)
  let decide=governor()

  function change(tier:Tier) {
    state.graphics!.tier=tier
    decide=governor()
    apply()
  }
  function resize(width:number,height:number) {
    state.graphics=profile(card,width,height,state.graphics)
    decide=governor()
  }
  function calibrate(draw:()=>void) {
    const p=state.graphics!
    if (p.median!==undefined) return
    const times:number[]=[]
    // The first fence drains the warm-up frames. Subsequent draws wait
    // for one preceding frame each, independent of monitor refresh.
    draw()
    const deadline=performance.now()+250
    for (let i=0;i<9;i++) {
      const then=performance.now()
      draw()
      times.push(performance.now()-then)
      if (i>=2 && performance.now()>=deadline) break
    }
    // Every other draw finds two pictures in the queue and waits for both: 9 42 9 42. The card needs the mean.
    p.median=median(times.slice(1).map((ms,i)=>(ms+times[i])/2))
    if (p.median>targetMs(p)) {
      let next=lower(p.tier)
      if (p.median>targetMs(p)*2) next=lower(next)
      change(next)
      draw()
    }
  }
  function tick(now:number,interval:number,covered:boolean,cpu:number) {
    const ms=clock.end(now)
    if (state.settings.quality!=='auto') return
    const next=decide(state.graphics!,covered,interval,ms===undefined ? undefined : Math.max(cpu,ms))
    if (next) change(next)
  }
  function lost() {
    const p=state.graphics!
    const tier=state.settings.quality==='auto' ? p.tier : state.settings.quality
    p.ceiling=lower(p.ceiling)
    p.tier=tiers[Math.min(tiers.indexOf(lower(tier)),tiers.indexOf(p.ceiling))]
    state.settings.quality='auto'
  }
  return {resize,calibrate,tick,lost,begin:clock.begin}
}
