import { DoubleSide } from 'three'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { made } from './paint.ts'

// The authored pieces use the same carved surface when animated and at rest.
export const carved:MaterialFactory=ctx=>({...plain(ctx),side:DoubleSide,surface:made})
