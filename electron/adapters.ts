import { execFile } from 'node:child_process'

export interface Device {
  vendorId:number
  deviceId:number
  active:boolean
}

export interface Adapter extends Device {
  name:string
  bytes?:number
}

const displayClass=String.raw`HKLM\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}`

const memory=(name:string,block:string)=>new RegExp(
  String.raw`^\s*HardwareInformation\.${name}\s+REG_(QWORD|DWORD|BINARY)\s+(0x[\da-f]+|(?:[\da-f]{2})+)\s*$`,'im').exec(block)

export function parseDisplays(output:string) {
  const devices:Omit<Adapter,'active'>[]=[]
  for (const block of output.split(/^HKEY_LOCAL_MACHINE\\/im)) {
    if (!/^.*\}\\\d{4}\r?$/m.test(block)) continue
    const name=/^\s*DriverDesc\s+REG_SZ\s+(.+)$/im.exec(block)
    const id=/^\s*MatchingDeviceId\s+REG_SZ\s+pci\\ven_([\da-f]{4})&dev_([\da-f]{4})/im.exec(block)
    if (!name || !id) continue
    // Many drivers write only the older 32-bit value.
    const value=memory('qwMemorySize',block) ?? memory('MemorySize',block)
    let bytes:number|undefined
    if (value) bytes=value[1].toUpperCase()==='BINARY'
      ? Number('0x'+Buffer.from(value[2],'hex').reverse().toString('hex')) : Number(value[2])
    devices.push({name:name[1].trim(),vendorId:parseInt(id[1],16),deviceId:parseInt(id[2],16),bytes})
  }
  return devices
}

export function displays(devices:Device[],output:string):Adapter[] {
  return parseDisplays(output).map(card=>({
    ...card,active:devices.some(d=>d.active && d.vendorId===card.vendorId && d.deviceId===card.deviceId),
  }))
}

export function registry() {
  return new Promise<string>(resolve=>{
    execFile('reg.exe',['query',displayClass,'/s'],{windowsHide:true,maxBuffer:16*1024*1024},
      (error,output)=>resolve(error ? '' : output))
  })
}
