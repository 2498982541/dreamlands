import type { Attach } from '../../core/site.ts'
import { glaze } from '../celephais/kit/crystal.ts'

export const attach: Attach = ({root}) => glaze(root.getObjectByName('rose-crystal')!)
