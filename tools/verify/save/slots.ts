// old.json is a save written by the delivered build's own code (a17361a), aboard the galley.
// The two old keys are the first slot: nothing is moved or rewritten until the game writes, and
// quitting after any single write loses nothing.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

export async function slots() {
  const old:Record<string,string>=JSON.parse(readFileSync('tools/verify/save/old.json','utf8'))
  const store=new Map(Object.entries(old)),session=new Map<string,string>()
  const writes:Map<string,string>[]=[]
  let reloads=0
  const storage=(map:Map<string,string>,log?:()=>void)=>({
    getItem:(k:string)=>map.get(k)??null,
    setItem:(k:string,v:string)=>{map.set(k,v);log?.()},
    removeItem:(k:string)=>{map.delete(k);log?.()},
  })
  Object.assign(globalThis,{localStorage:storage(store,()=>writes.push(new Map(store))),
    sessionStorage:storage(session),location:{reload:()=>reloads++}})
  const saves=await import('../../../src/core/save.ts')
  const { discovery }=await import('../../../src/ui/discovery.ts')
  const before=JSON.parse(old.dreamlands), chart=JSON.parse(old['dreamlands-chart'])

  // Starting up reads both keys and writes neither.
  assert.equal(saves.activeSlot(),0)
  const state=saves.load()!, book=discovery()
  assert.equal(saves.damaged,false)
  assert.equal(writes.length,0,'the start wrote before anything was played')
  assert.deepEqual([...store],Object.entries(old))
  const kept=()=>{
    const now=saves.load(0)!
    for(const key of ['frame','pose','travel','hours','settings','graphics','ice','cooldown'] as const)
      assert.deepEqual(now[key],before[key],key+' changed')
    for(const key of ['visited','scenes','heard'] as const) assert.deepEqual([...now[key]],before[key],key+' changed')
    const pages=discovery().book
    for(const key of ['tracks','links','lessons','ridden','ways'] as const)
      assert.deepEqual(pages[key],{...{tracks:{},links:{},lessons:{},ridden:[],ways:[]},...chart}[key],'chart '+key+' changed')
  }
  kept()

  // The first write of each key, in the order the interface makes them; a kill after either loses nothing.
  book.save()
  saves.save(state)
  assert.equal(writes.length,2)
  const full=new Map(store)
  for(const snapshot of writes) {
    store.clear()
    for(const [k,v] of snapshot) store.set(k,v)
    kept()
  }
  assert.deepEqual([...full.keys()],['dreamlands','dreamlands-chart'],'the old keys stay where they were')

  // A new dream in another slot leaves the first alone, and the outgoing game writes no more.
  const first=store.get('dreamlands')
  saves.selectSlot(1,true,state.settings)
  assert.equal(reloads,1)
  saves.save(state)
  book.save()
  assert.deepEqual([store.get('dreamlands'),store.get('dreamlands-2'),store.get('dreamlands-chart-2')],[first,undefined,undefined])
  assert.deepEqual([saves.slotKey(),saves.load()],['dreamlands-2',null])
  assert.deepEqual(saves.fresh(saves.newGame('threshold',state.pose)).settings,state.settings,'a new dream keeps the settings')
  store.set('dreamlands-2',first!)
  store.set('dreamlands-chart-2','{}')
  saves.erase(1)
  assert.deepEqual([...store.keys()].sort(),['dreamlands','dreamlands-chart','dreamlands-slot'])
  console.log('Old save is the first slot, unchanged; no write at start; a kill after any write keeps it')
}
