// node scripts/clinic.mjs — read each gait the way a therapist does (pelvis, trunk, knee, phases), old crouch included
import {readFileSync} from 'node:fs'
import {Quaternion,Vector3} from 'three'
import {audit} from '../../../src/body/audit.mjs'
import {gaitReport} from '../../../src/body/measure.mjs'
import {planMove} from '../../../src/body/moves.mjs'
import {standardBody} from '../../../src/body/body.mjs'
import {unpackBody} from '../viewer/clip.mjs'
const old=JSON.parse(readFileSync(new URL('../viewer/assets/crouch-v1.json',import.meta.url))),fit=unpackBody({name:'fit',rest:old.rest}),std=standardBody()
const clip={body:fit,duration:old.duration,speed:2,frames:old.frames.map(a=>({hips:new Vector3(a[0],a[1],a[2]),q:Object.fromEntries(old.names.map((n,i)=>[n,new Quaternion(...a.slice(3+i*4,7+i*4))]))}))}
const list=[['歩き 1.25 m/s',planMove(std,'walk',{})],['しゃがみ 試作',planMove(fit,'crouchRun',{})],['しゃがみ 前の版 0.1.0',clip],['忍び足',planMove(std,'sneak',{})]]
for(const [name,c] of list)console.log('\n## '+name+'\n'+Object.entries(gaitReport(c,audit(c,{speed:c.speed}).contact)).map(([k,v])=>k+' '+(k==='phases'?v.map(p=>p.name+' '+p.at).join(' → '):JSON.stringify(v))).join('\n'))
