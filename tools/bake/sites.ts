import { globSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { SiteDef } from '../../src/core/site.ts'

export const siteIds = globSync('src/regions/*/site.ts').map(path => path.split('/')[2]).sort()

export async function readSite(id: string): Promise<SiteDef> {
  const { site } = await import(pathToFileURL(resolve('src/regions', id, 'site.ts')).href)
  if (site.id !== id) throw new Error('Site id must match folder ' + id)
  return site
}
