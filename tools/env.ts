// What differs from one machine to another. See .env.example.
import { existsSync, statfsSync } from 'node:fs'

if (existsSync('.env')) process.loadEnvFile('.env')
export const blender = process.env.BLENDER ?? 'blender'
/** Without it Playwright takes the browser that `pnpm browser` installs. */
export const chrome = process.env.CHROME

export function spare() {
  const need = Number(process.env.SPARE_GB ?? 6), { bavail, bsize } = statfsSync('.')
  if (bavail * bsize < need * 1e9) throw Error(`Less than ${need} GB free`)
}
