import type { Attach } from '../../core/site.ts'
import { shore } from '../sarnath/shore.ts'

export const attach:Attach=rt=>shore(rt,128)
