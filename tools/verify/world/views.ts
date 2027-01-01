import { writeFileSync } from 'node:fs'
import { docks } from '../../../src/terrain/decks.ts'
import { browserCheck } from '../browser.ts'

const views: Record<string, number[]> = {
  'north-1': [890, 1740, -9560, -.12, .08, -1, 72],
  'north-2': [1150, 2010, -11620, -.13, -.13, -1, 75],
  'north-3': [1570, 2840, -13930, .3, .08, 1, 88],
  'north-4': [40, 32, -2010, .32, .26, -1, 45],
  'inganok-north': [152, 479, -4250, .39, .41, -1, 64],
  'sentinels-north': [-190, 1700, -7380, .79, .29, -1, 67],
  'ground-1': [-986, 0, -6100, -.63, .37, -1, 61],
  'ground-2': [3703, 0, -5360, -.84, .04, .54, 49],
  'ground-3': [-1443, 0, 3681, .11, .08, -1, 56],
  'ground-4': [-1200, 0, 2599, .95, .145, -1, 59],
  'ground-5': [-10634, 0, 2000, -1, .12, .23, 49],
  'ground-6': [1368, 0, 9636, -.45, 1.17, -1, 68],
}
await browserCheck(async (page,url, slot) => {
  const ports = ['dylath-leen','baharna','celephais','inganok']
  const selected = process.argv.slice(2)
  const names = selected.length ? selected : [...Object.keys(views),...ports.map((_,i) => 'harbour-'+(i+1))]
  if (names.some(name => name in views)) {
    await page.goto(url+'world.html?w=1024&h=576&samples=0')
    await page.waitForFunction(() => window.__READY__)
  }
  for (const name of names.filter(name => name in views)) {
    await slot.next()
    const { image, eye } = await page.evaluate(([x,y,z,dx,dy,dz,fov]) => {
      const { world, graph, draw } = window.relief
      const eye: [number, number, number] = [x, y || Math.max(0, world.sample('surface', x, z).height) + 1.72, z]
      draw(eye,[dx,dy,dz],'surface',fov)
      return { image: graph.renderer.domElement.toDataURL(), eye }
    }, views[name])
    console.log(name, eye)
    writeFileSync('build/shots/world/'+name+'.png', Buffer.from(image.split(',')[1], 'base64'))
  }
  const harbours = names.filter(name => name.startsWith('harbour-'))
  if (!harbours.length) return
  await page.addInitScript(() => {
    const frame = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = f => window.__READY__ ? 0 : frame(f)
  })
  await page.goto(url+'?w=1024&h=576&samples=0')
  await page.waitForFunction(() => window.__READY__,null,{ polling:100 })
  for (const name of harbours) {
    await slot.next()
    const { id, point } = docks.get(ports[Number(name.at(-1))-1])!
    const image = await page.evaluate(({ eye, target, feet }) => {
      const { game, graph, draw } = window.dreamlands
      const { sim, chase } = game!
      sim.frame = 'surface'
      sim.position.set(...feet)
      chase.apply = (_,camera,p) => {
        p.set(...eye)
        camera.lookAt(target[0]-p.x,target[1]-p.y,target[2]-p.z)
      }
      draw(0)
      return graph.renderer.domElement.toDataURL()
    }, { eye:point(-29,24,12),target:point(9,0,5),feet:point(5,0,1.15) })
    console.log(name,id)
    writeFileSync('build/shots/world/'+name+'.png', Buffer.from(image.split(',')[1], 'base64'))
  }
})
