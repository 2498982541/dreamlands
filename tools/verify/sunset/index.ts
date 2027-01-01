import { ending } from './ending.ts'
import { limits } from './limits.ts'
import { city, valley } from './walk.ts'

// Without a name: the walks. The parts with pictures take minutes and run by name.
const part=process.argv[2]
if(!part||part==='city') city()
if(!part||part==='valley') valley()
if(part==='ending') await ending()
if(part==='limits') await limits()
