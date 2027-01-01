import { site as castle } from '../../../src/regions/kadath/site.ts'
import { site as pass } from '../../../src/regions/kadath-pass/site.ts'
import { verifyWalk } from './walk.ts'
import { verifyViews } from './views.ts'

const part=process.argv[2]
if(part!=='views') verifyWalk()
if(part!=='walk') await verifyViews([castle,pass])
