import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { Data, NtExecutable, NtExecutableResource, Resource } from 'resedit'

const sizes = [16,24,32,48,64,128,256]
const dir = 'dist/windows/幻梦境/'
const verify = process.argv[2]==='verify'
const file = dir+(verify ? '幻梦境.exe' : 'electron.exe')
const exe = NtExecutable.from(readFileSync(file),{ ignoreCert:!verify })
const resources = NtExecutableResource.from(exe)
const { entries } = resources
const groups = Resource.IconGroupEntry.fromEntries(entries)
const [version] = Resource.VersionInfo.fromEntries(entries)
const strings = {
  ProductName:'幻梦境', FileDescription:'幻梦境', OriginalFilename:'幻梦境.exe',
  CompanyName:'Dreamlands', InternalName:'Dreamlands',
}
assert.ok(groups.length>0)
if (verify) {
  const { fileHeader,optionalHeader } = exe.newHeader
  assert.equal(fileHeader.machine,0x8664)
  assert.equal(optionalHeader.magic,0x20b)
  assert.equal(optionalHeader.subsystem,2)
  for (const group of groups) {
    const icons = group.getIconItemsFromEntries(entries)
    // A zero in the one-byte directory fields denotes 256 pixels.
    assert.deepEqual(icons.map(i => i.width || 256),sizes)
    for (const icon of icons) {
      assert.ok(icon.isRaw())
      const png = Buffer.from(icon.bin)
      assert.equal(png.readUInt32BE(0),0x89504e47)
      assert.equal(png.readUInt32BE(16),icon.width || 256)
      assert.equal(png.readUInt32BE(20),icon.height || 256)
    }
  }
  const title = version.getStringValues(version.getAvailableLanguages()[0])
  for (const [key,value] of Object.entries(strings)) assert.equal(title[key],value)
  assert.equal(title.ProductVersion,'1.0.0.0')
  console.log('PE32+ x64 GUI',title.ProductName,title.ProductVersion,'icons',sizes.join(','))
} else {
  const icons = sizes.map(n => new Data.RawIconItem(execFileSync('convert',[
    '-background','none','tools/package/sentinels.svg','-resize',String(n),'-strip','PNG32:-',
  ]),n,n,32))
  for (const { id,lang } of groups)
    Resource.IconGroupEntry.replaceIconsForResource(entries,id,lang,icons)
  for (const language of version.getAvailableLanguages()) {
    version.setStringValues(language,strings)
    version.setFileVersion(1,0,0,0,language.lang)
    version.setProductVersion(1,0,0,0,language.lang)
  }
  version.outputToResourceEntries(entries)
  resources.outputResource(exe)
  writeFileSync(dir+'幻梦境.exe',Buffer.from(exe.generate()))
  unlinkSync(file)
}
