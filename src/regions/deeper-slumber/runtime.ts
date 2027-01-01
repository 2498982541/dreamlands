import type { Attach } from '../../core/site.ts'
import { attachDescent } from './descent.ts'

export const attach: Attach=async rt=>attachDescent(rt)
