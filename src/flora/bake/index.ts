import { mkdirSync } from 'node:fs'
import { writeBinary } from '../../../tools/bake/binary.ts'
import { leafAtlas } from './leaves.ts'
import { forest } from './forest.ts'
import { vapour } from './vapour.ts'

const out='build/assets/flora/'
mkdirSync(out,{recursive:true})
writeBinary(out+'vapour.bin',vapour(64))
writeBinary(out+'leaves.bin',leafAtlas())
writeBinary(out+'trees.bin',forest())
