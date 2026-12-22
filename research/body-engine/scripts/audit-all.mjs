// node scripts/audit-all.mjs [file.vrma speed …] — audit the engine's own clips, or any VRMA
import {readFileSync} from 'node:fs'
import {standardBody} from '../../../src/body/body.mjs'
import {planGait} from '../../../src/body/gait.mjs'
import {planStand} from '../../../src/body/stand.mjs'
import {audit} from '../../../src/body/audit.mjs'
import {readVrma} from '../../../src/body/vrma.mjs'
import {GAITS,gaitSpec} from '../../../src/body/styles.mjs'
import {JUMPS,WAVES} from '../../../src/body/wave.mjs'
const mark={ok:'○',broken:'×',declared:'意図',unused:'未使用'},show=(n,a)=>{const m=a.metrics;console.log((a.pass?'○ ':'× ')+n,'|',a.findings.map(f=>f.rule+' '+mark[f.state]+(f.state==='ok'?'':' '+f.value)).join(' | '));console.log('   ','duty',m.duty.join('/'),'first',m.first.join(),'slip',m.slipMm.toFixed(1)+'mm','sink',m.sinkMm.toFixed(1),'torque',(m.torque*100).toFixed(1)+'cm@'+m.torqueAt.toFixed(2)+' '+(m.torqueOut*100).toFixed(0)+'%','drift',m.driftMm?.toFixed(1),'com',m.comMm.join('/'),'pend',m.pendulum?.toFixed(2),'jolt',m.jolt.toFixed(1)+'°',m.joltAt,'seam',m.seam.toFixed(2),'head',m.headAcc.toFixed(1))}
const files=process.argv.slice(2);if(files.length){for(let i=0;i<files.length;i+=2){const c=readVrma(new Uint8Array(readFileSync(files[i])));show(files[i],audit(c,{speed:+files[i+1]||0}))}}
else{const b=standardBody();for(const id in GAITS)if(id!=='run')show(id,audit(planGait(b,gaitSpec(id))));for(const id in WAVES)show(id,audit(planStand(b,WAVES[id])));for(const id in JUMPS)show(id,audit(planStand(b,JUMPS[id])))}
