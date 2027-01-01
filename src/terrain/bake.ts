import { heavy } from '../../tools/heavy.ts'
import { readBinary, writeBinary } from '../../tools/bake/binary.ts'
import { step } from '../../tools/bake/step.ts'
import { readFileSync, writeFileSync } from 'node:fs'
import { runtimeWorld, worldSites } from '../../tools/world/runtime.ts'
import { sampler, type Atlas } from './field.ts'
import { landmarks } from './places.ts'
import { proxy } from './proxies.ts'

using _slot = await heavy()
const out = 'build/assets/world/'
const world = await worldSites()
step('terrain', ['build/world-composition.json','tools/world/runtime.ts','tools/bake/binary.ts','src/terrain/*.ts','src/core/random.ts'], () => {
  const binary = (name: string) => readBinary(out + name + '.bin')
  const atlas: Atlas = JSON.parse(readFileSync(out + 'atlas.json', 'utf8'))
  const surface = binary('surface')
  const base = { surface, moon: binary('moon'), underworld: binary('underworld'), sunset: binary('sunset') }
  const sample = sampler(base, binary('nightfall'))
  const chunks: Buffer[] = []
  const objects: Record<string, [number, number]> = {}
  let offset = 0
  for (const place of landmarks({ sample })) {
    if (!world.proxies.includes(place.id)) continue
    const geometry = proxy(place, { sample })
    const length = geometry.attributes.position.array.length
    objects[place.id] = [offset, length]
    for (const name of ['position', 'normal']) chunks.push(Buffer.from(geometry.attributes[name].array.buffer))
    offset += length * 2
  }
  writeBinary(out + 'objects.bin', Buffer.concat(chunks))
  writeFileSync(out + 'terrain.json', JSON.stringify({ objects }))
  console.log(Object.keys(objects).length, 'baked silhouettes,', atlas.tiles.length, 'pages')
  return [out + 'objects.bin', out + 'terrain.json']
})
for (const [name, bytes] of runtimeWorld(out, world))
  if (bytes !== undefined && readBinary(out + name).length !== bytes) throw Error('Incorrect field size ' + name)
