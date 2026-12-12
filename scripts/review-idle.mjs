// Review an idle loop (specs/<id>.v1.json with an `idle` block) on the built-in test body at
// three sizes: the whole loop at 60 fps through the same checks as authored actions
// (joint ranges, skin clearance, feet, balance, joint speed). No private assets needed.
// Usage: node scripts/review-idle.mjs [specs/standing-idle.v1.json]
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
const path=process.argv[2]??'specs/standing-idle.v1.json',clip=JSON.parse(readFileSync(path,'utf8'))
if(!/^[a-zA-Z0-9_-]+$/.test(clip.id))throw new Error('invalid clip id')
const {out,failed}=reviewLoop(clip,console.log)
mkdirSync('artifacts',{recursive:true});writeFileSync('artifacts/'+clip.id+'-review.json',JSON.stringify(out,null,1))
if(failed)process.exitCode=1
