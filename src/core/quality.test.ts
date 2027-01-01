import { expect, test } from 'vitest'
import { displays } from '../../electron/adapters.ts'
import { capacity, drawingCard, governor, hdrSamples, profile } from './quality.ts'

const key=String.raw`HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}`
const laptop=String.raw`
${key}\0000
    DriverDesc    REG_SZ    Intel(R) UHD Graphics
    MatchingDeviceId    REG_SZ    pci\ven_8086&dev_a788
    HardwareInformation.qwMemorySize    REG_QWORD    0x8000000

${key}\0000\Settings
    HardwareInformation.qwMemorySize    REG_QWORD    0x400000000

${key}\0001
    MatchingDeviceId    REG_SZ    PCI\VEN_10DE&DEV_28A0&SUBSYS_3B9017AA
    DriverDesc    REG_SZ    NVIDIA GeForce RTX 4060 Laptop GPU
    HardwareInformation.qwMemorySize    REG_QWORD    0x200000000
`.replaceAll('\n','\r\n')

test('ANGLE identifies which laptop adapter draws, even after a switch',()=>{
  const cards=displays([{active:true,vendorId:0x8086,deviceId:0xa788},{active:false,vendorId:0x10de,deviceId:0x28a0}],laptop)
  expect(cards.map(c=>c.active)).toEqual([true,false])
  expect(drawingCard('WebKit WebGL',cards).bytes).toBe(128*2**20)
  expect(drawingCard('ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028A0) Direct3D11 vs_5_0 ps_5_0, D3D11)',cards).bytes).toBe(8*2**30)
  cards[0].active=false
  cards[1].active=true
  expect(drawingCard('ANGLE (Intel, Intel(R) UHD Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',cards).bytes).toBe(128*2**20)
  expect(drawingCard('ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 (0x00002684) Direct3D11, D3D11)',cards).bytes).toBeUndefined()
})

test('one card under several keys or a stale active flag keeps its size',()=>{
  const card={name:'NVIDIA GeForce RTX 4060 Laptop GPU',vendorId:0x10de,deviceId:0x28a0}
  const intel={name:'Intel(R) UHD Graphics',vendorId:0x8086,deviceId:0xa788,bytes:128*2**20,active:true}
  const cards=[intel,{...card,active:false},{...card,bytes:8585740288,active:false}]
  for (const renderer of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028A0) Direct3D11, D3D11)',
    'ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU Direct3D11, D3D11)','ANGLE (NVIDIA, NVIDIA RTX Direct3D11, D3D11)'])
    expect(drawingCard(renderer,cards).bytes).toBe(8585740288)
})

test('display keys keep 64-bit sizes, binary carve-outs and absent values separate',()=>{
  const apu=String.raw`${key}\0000
    DriverDesc    REG_SZ    AMD Radeon(TM) Graphics
    MatchingDeviceId    REG_SZ    PCI\VEN_1002&DEV_1638
    HardwareInformation.qwMemorySize    REG_BINARY    0000002000000000`
  const desktop=String.raw`${key}\0002
    HardwareInformation.qwMemorySize    REG_QWORD    0x300000000
    DriverDesc    REG_SZ    NVIDIA GeForce RTX 4070
    MatchingDeviceId    REG_SZ    pci\ven_10de&dev_2786`
  const narrow=String.raw`${key}\0000
    DriverDesc    REG_SZ    AMD Radeon RX 6600
    MatchingDeviceId    REG_SZ    pci\ven_1002&dev_73ff
    HardwareInformation.MemorySize    REG_DWORD    0xfff00000`
  const binary=narrow.replace('REG_DWORD    0xfff00000','REG_BINARY    00000080')
  const bytes=[apu,desktop,narrow,binary].map(s=>displays([],s)[0].bytes)
  expect(bytes).toEqual([512*2**20,12*2**30,0xfff00000,2**31])
  expect(bytes.map(n=>capacity(n).budget)).toEqual([600e6,4500e6,1300e6,900e6])
  expect(capacity(undefined).ceiling).toBe('medium')
  expect(capacity(8585740288)).toEqual({ceiling:'ultra',budget:3000e6})
  expect([2,4,6,8].map(n=>capacity(n*2**30).budget)).toEqual([900e6,1300e6,1800e6,3000e6])
})

test('both attachments must support a multisample count',()=>{
  expect(hdrSamples(4,{RGBA16F:[4,2],D32F:[2]})).toBe(2)
  expect(hdrSamples(4,{RGBA16F:[2],D32F:[4]})).toBe(0)
  expect(hdrSamples(2,{RGBA16F:[4],D32F:[4]})).toBe(0)
})

test('calibration follows the display, a loss ceiling follows the card',()=>{
  const gpu={name:'RTX 4060',bytes:8*2**30}
  const p=profile(gpu,2560,1440)
  p.median=10
  p.tier=p.ceiling='high'
  expect(profile(gpu,2560,1440,p)).toBe(p)
  expect(profile(gpu,1920,1080,p)).toEqual({...gpu,width:1920,height:1080,tier:'high',ceiling:'high'})
  expect(profile({...gpu,bytes:12*2**30},2560,1440,p).tier).toBe('ultra')
  expect(profile({name:'Intel',bytes:256e6},2560,1440,p).tier).toBe('low')
  const small={name:'4 GB',bytes:4*2**30}
  const large=profile(small,3840,2160)
  expect(large.tier).toBe('medium')
  expect(profile(small,2560,1440,large).tier).toBe('high')
})

test('sustained pressure waits for cover, sub-25 fps drops immediately after three seconds',()=>{
  const p=profile({name:'RTX',bytes:8*2**30},2560,1440)
  const tick=governor()
  for (let i=0;i<400;i++) expect(tick(p,false,16.67,15)).toBeUndefined()
  expect(tick(p,true,16)).toBe('high')
  const bad=governor()
  for (let i=0;i<59;i++) expect(bad(p,false,50,48)).toBeUndefined()
  expect(bad(p,false,50,48)).toBe('high')
  const fast=governor()
  p.tier='high'
  for (let i=0;i<1800;i++) fast(p,false,10,6)
  expect(fast(p,true,10)).toBe('ultra')
})
