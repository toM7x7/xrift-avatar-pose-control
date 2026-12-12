// Usage: node scripts/bake-idle-vrma.mjs [specs/standing-idle.v1.json] [--out exports/vrma/standing_idle.vrma]
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

const args=process.argv.slice(2)
const specPath=args.find(a=>a.endsWith('.json'))??'specs/standing-idle.v1.json'
const outIndex=args.indexOf('--out')
if(outIndex<0&&specPath!=='specs/standing-idle.v1.json')throw new Error('Specify --out for a custom clip')
const out=outIndex>=0?args[outIndex+1]:'exports/vrma/standing_idle.vrma'
const clip=JSON.parse(readFileSync(specPath,'utf8'))
const bytes=bakeVrma(clip,console.log)
mkdirSync(dirname(out),{recursive:true})
writeFileSync(out,bytes)
console.log('Wrote',out)
