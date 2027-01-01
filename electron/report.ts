import { readdirSync, statSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const name = '测帧结果.json'

export function folderBytes(root: string) {
  return readdirSync(root,{ recursive:true,withFileTypes:true })
    .filter(file => file.isFile() && file.name!==name)
    .reduce((sum,file) => sum+statSync(join(file.parentPath,file.name)).size,0)
}

export async function writeReport(folder: string, desktop: string, report: object) {
  const data = JSON.stringify(report,null,2)
  let file = join(folder,name)
  try {
    await writeFile(file,data)
  } catch (error) {
    if (!['EACCES','EPERM','EROFS'].includes((error as NodeJS.ErrnoException).code!)) throw error
    file = join(desktop,name)
    await writeFile(file,data)
  }
  return file
}
