// node content/models/people/build.ts [out.glb] [name,name…] [metres apart, for looking at them side by side]
import { Writer } from './glb.ts'
import { characters } from './people.ts'
import { solved } from './rig.ts'
import { Tailor } from './tailor.ts'

const [path = 'build/models/people.glb', names, apart = '0'] = process.argv.slice(2)
const writer = new Writer(), chosen = characters.filter(c => !names || names.split(',').includes(c.name))
chosen.forEach(({ name, face, habit, palette, make }, i) => {
  const start = performance.now(), t = new Tailor(habit, face)
  make(t)
  const count: Record<string, number> = {}
  for (const p of t.parts) count[p.material] = (count[p.material] ?? 0) + p.surface.index.length / 3
  console.log(name.padEnd(15), Object.values(count).reduce((a, b) => a + b, 0), JSON.stringify(count), Math.round(performance.now() - start) + ' ms')
  writer.person({ name, parts: t.parts, palette, ...solved(habit), at: [(i - (chosen.length - 1) / 2) * Number(apart), 0, 0] })
})
await writer.write(path)
