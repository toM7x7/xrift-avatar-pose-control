// node scripts/audit-bodies.mjs [human|neo|cat …] — every clip on local avatars: which rule breaks on which body
import {open} from './studio.mjs'
const FILES={human:'female004_20250310221401.vrm',neo:'toMo001.vrm',cat:'yoshida.vrm'},s=await open()
for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(FILES)){const r=await s.page.evaluate(async file=>window.auditBody(file),FILES[name])
 console.log(`${name}  脚 ${r.leg.toFixed(2)} m\n`+r.clips.map(c=>`  ${c.pass?'○':'×'} ${c.id.padEnd(10)} ${c.bad.join(' / ')}`).join('\n'))}
await s.close()
