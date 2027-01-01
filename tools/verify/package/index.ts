import { heavy } from '../../heavy.ts'
import { web } from './browser.ts'
import { verifyFiles } from './files.ts'
import { shell } from './shell.ts'

const parts = process.argv.slice(2)
if (!parts.length || parts.includes('files')) {
  using _slot = await heavy()
  await verifyFiles()
  await shell()
}
if (!parts.length || parts.includes('play')) await web(true)
if (!parts.length || parts.includes('flight')) await web(false)
