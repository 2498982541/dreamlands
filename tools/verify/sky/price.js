// For tools/node/price.ts --try: every event in the middle of its time, against the same view without.
// "none" stands twice between them and shows how far two measurements of the same thing lie apart.
Object.fromEntries(['shadow','fleet','rising','none','moon','rainbow','aurora','none2','comet','absence'].map(name=>[name,({graph})=>{
  const sky=graph.passes.find(p=>p.force)
  if(!name.startsWith('none')) sky.force(name,.5)
  return ()=>sky.force()
}]))
