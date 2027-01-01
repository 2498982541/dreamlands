// The running game, asked what it sounds like: the theme it started and the level on each bus of
// its own audio graph, in places and on passages all over the world.
import assert from 'node:assert/strict'
import { browserCheck, enterPlay } from '../browser.ts'
import type { FrameId } from '../../../src/core/frames.ts'
import type { Theme } from '../../../src/audio/types.ts'

interface Stop { name:string; theme:Theme; place?:string; brink?:number; route?:[id:string,leg:number,along:number]; thunder?:true; sailing?:true; silent?:true }
const stops:Stop[]=[
  {name:'enchanted wood',theme:'enchanted_wood',place:'enchanted-wood'},
  {name:'Ulthar',theme:'ulthar_skai',place:'ulthar'},
  {name:'Dylath-Leen',theme:'black_ports',place:'dylath-leen'},
  {name:'great cataract',theme:'lost_cities',brink:8200,thunder:true},
  {name:'galley leaving Dylath-Leen',theme:'black_ports',route:['black-galley',0,.08],sailing:true},
  {name:'galley off Crystal Headlands',theme:'lost_cities',route:['black-galley',0,.65],sailing:true},
  {name:'galley between the pillars',theme:'lost_cities',route:['black-galley',0,.95],sailing:true,thunder:true},
  // Fallen over the edge all sound stops until the moon, as basalt-pillars/sound.ts has it.
  {name:'galley fallen over the edge',theme:'lost_cities',route:['black-galley',1,.3],silent:true},
  {name:'void to the moon',theme:'kadath_void',route:['black-galley',2,.2],silent:true},
  {name:'moon city',theme:'underworld',place:'moon-city'},
  {name:'Celephais',theme:'celephais',place:'celephais'},
  {name:'Thran',theme:'thran_oukranos',place:'thran'},
  {name:'Inganok',theme:'north',place:'inganok'},
  {name:'sentinels',theme:'sentinels',place:'sentinels'},
  {name:'throne of Kadath',theme:'kadath_void',place:'kadath'},
  {name:'sunset city',theme:'sunset_city',place:'sunset-city'},
]
const wanted=process.argv.slice(2)

await browserCheck(async(page,url)=>{
  await page.goto(url+'?w=320&h=180')
  await page.waitForFunction(()=>window.__READY__&&document.querySelector('#dream')?.getAttribute('data-page')==='title',undefined,{timeout:600_000})
  await enterPlay(page)
  // What is heard is asked here, not what is seen: without drawing, a place loads in seconds.
  await page.evaluate(()=>{
    const {renderer}=window.dreamlands.graph.gpu
    renderer.render=()=>{}
  })
  await page.waitForFunction(()=>window.dreamlands.ui!.audio.ctx.state==='running')
  await page.evaluate(()=>{
    const {mix,ctx}=window.dreamlands.ui!.audio
    const heard={theme:'',taps:{} as Record<string,AnalyserNode>}
    for(const bus of ['bed','melody','rhythm','music','world'] as const) {
      heard.taps[bus]=(ctx as AudioContext).createAnalyser()
      heard.taps[bus].fftSize=32768
      mix[bus].connect(heard.taps[bus])
    }
    const play=mix.play
    mix.play=(name,buffers,start,fade)=>{ heard.theme=name; return play(name,buffers,start,fade) }
    Object.assign(window,{heard})
  })
  const failed:string[]=[]
  for(const stop of stops.filter(s=>!wanted.length||wanted.includes(s.name))) {
    await page.evaluate(async stop=>{
      const {game}=window.dreamlands, sim=game!.sim
      sim.journey?.release()
      // A ship abandoned over the edge has no water under it: send her home first.
      if(sim.vehicle) {
        sim.vehicle.frame='surface'
        sim.vehicle.position.copy(sim.vehicle.station)
      }
      sim.journey=sim.vehicle=sim.deck=undefined
      sim.velocity.set(0,0,0)
      if(stop.route) {
        // Aboard as the game itself takes up a saved voyage.
        const [id,leg,along]=stop.route
        const route=sim.world.routes.find(r=>r.id===id)!
        const part=route.segments[leg]
        const ship=sim.vehicles.find(v=>v.kind==='black')!
        sim.restore({...sim.snapshot(),mode:'carried',vehicle:ship.id,transfer:undefined,deck:undefined,
          journey:{id,metres:part.start+part.length*along,reverse:false,speed:20,heading:0,active:true}})
        sim.frame=part.frame
        sim.position.set(...part.sample(part.length*along).position)
      } else {
        let frame:FrameId='surface', at:readonly number[]
        if(stop.brink!==undefined) {
          const path='/src/terrain/field.ts'
          const {brink}:typeof import('../../../src/terrain/field.ts')=await import(path)
          at=[brink(stop.brink)+150,2,stop.brink]
        } else {
          const site=window.dreamlands.game!.stream.entries.find(e=>stop.place! in e.site.owns)?.site
          if(site) {
            const {localToFrame}=await import('/src/core/coordinates.ts' as string) as typeof import('../../../src/core/coordinates.ts')
            frame=site.frame
            at=localToFrame(site,site.anchors[stop.place==='kadath'?'throne':site.owns[stop.place!]].position)
          } else at=sim.world.find(stop.place!)
        }
        sim.mode='free'
        sim.frame=frame
        sim.position.set(at[0],at[1]+4,at[2])
        // The game will not leave a flyer hanging over the edge, so hold her there while we listen.
        if(stop.brink!==undefined) Object.assign(window,{held:setInterval(()=>{
          sim.velocity.set(0,0,0)
          sim.position.set(at[0],at[1]+4,at[2])
        },30)})
      }
      // Move the camera to the new frame immediately, as flyTo does, so the first tick sees the stop.
      game!.chase.step(sim,true)
      game!.reset()
    },stop)
    if(!stop.silent) await page.waitForFunction(theme=>(window as never as {heard:{theme:string}}).heard.theme===theme,stop.theme,{timeout:600_000,polling:500})
      .catch(()=>{})
    if(stop.route) await page.waitForFunction(()=>window.dreamlands.game!.sim.journey?.active,undefined,{timeout:300_000,polling:500})
    if(stop.silent) await page.waitForFunction(()=>window.dreamlands.game!.stream.entries.find(e=>e.site.id==='basalt-pillars')?.stream.state==='active',undefined,{timeout:300_000,polling:500})
    // The ship goes while she is steered.
    if(stop.route) await page.keyboard.down('w')
    // Past the crossing of eight seconds, and a silence that waits for its site to load, then the loudest of the next few seconds of each bus.
    await page.waitForTimeout(9000)
    const got=await page.evaluate(async()=>{
      const {heard}=window as never as {heard:{theme:string;taps:Record<string,AnalyserNode>}}
      const loudest:Record<string,number>={}, data=new Float32Array(32768)
      for(let i=0;i<14;i++) {
        for(const [bus,tap] of Object.entries(heard.taps)) {
          tap.getFloatTimeDomainData(data)
          const db=10*Math.log10(data.reduce((s,x)=>s+x*x,0)/data.length+1e-12)
          loudest[bus]=Math.round(Math.max(loudest[bus]??-120,db))
        }
        await new Promise(done=>setTimeout(done,600))
      }
      const {sim}=window.dreamlands.game!
      return {theme:heard.theme,at:sim.position.toArray().map(Math.round),speed:Math.round(sim.speed),...loudest} as {speed:number;theme:string;at:number[];music:number;bed:number;melody:number;rhythm:number;world:number}
    })
    await page.keyboard.up('w')
    await page.evaluate(()=>clearInterval((window as never as {held?:number}).held))
    console.log(stop.name,JSON.stringify(got))
    const mute=stop.silent ? got.music>-90||got.world>-90 : got.music<-55
    // Unheard, a theme is whatever the leg she has drifted into last asked for.
    if(!stop.silent&&got.theme!==stop.theme||mute||got.bed<-55||Math.max(got.melody,got.rhythm)<-60||stop.thunder&&got.world<-40||
      // The sea at the hull is there, and under the black ports the oars are not.
      stop.sailing&&(got.world<-48||got.theme==='black_ports'&&got.rhythm>-90))
      failed.push(stop.name)
  }
  assert.deepEqual(failed,[])
})
