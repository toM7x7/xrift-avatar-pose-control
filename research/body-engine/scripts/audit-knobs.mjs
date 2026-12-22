// node scripts/audit-knobs.mjs [move,move…] — turn every knob of the viewer to both ends, one at a time, on the
// standard body, and list the settings that break a rule. Run a few in parallel; one movement takes a few seconds.
import {standardBody} from '../../../src/body/body.mjs'
import {MOVES,planMove} from '../../../src/body/moves.mjs'
import {audit} from '../../../src/body/audit.mjs'
const b=standardBody();for(const id of process.argv[2]?.split(',')??Object.keys(MOVES)){let bad=0,n=0;for(const k of MOVES[id].knobs)for(const v of [k.min,k.max]){n++;let t;try{const a=audit(planMove(b,id,{[k.path]:v}));if(a.pass)continue;t=a.findings.filter(f=>f.state==='broken').map(f=>f.rule+' '+f.value).join(' / ')}catch(e){t='ERROR '+e.message}bad++;console.log(`× ${id} ${k.label}=${v}: ${t}`)}console.log(id,`${n-bad}/${n}`)}
