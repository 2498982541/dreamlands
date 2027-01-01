import { face } from './head.ts'
import { part, save } from './mesh.ts'
import { torso } from './body.ts'
import { wing } from './wings.ts'
import { leg } from './legs.ts'

part('Trunk', torso)
part('Head', face)
part('Legs', () => [-1, 1].forEach(leg))
part('Wings', () => [-1, 1].forEach(wing))
await save()
