// Cuts, returns and reversals. Exclude these scenes from both exports.
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {take,stringMarks} from './strings-gallery.mjs'

export const stringScenes=[
 take('wave-shutter',{hand2:'left',beats2:'2'}),
 take('shutter-proud-nod',{look1:'low',beats1:'3'}),
 take('shutter-tilt-shock',{look1:'up'}),
 take('shutter-beamup',{look1:'up',beats1:'2',spin2:'left1'}),
 take('shutter-beamup-collapse',{hand1:'left',look1:'up',hand2:'left',size2:'strong'}),
 take('shutter-drifter',{look1:'up',rate2:'slow',hold2:'long'}),
 take('puller-bow',{hand1:'left',beats1:'3'}),
 take('limp-collapse',{beats1:'2'}),
 take('puppet-collapse',{hold1:'long'}),
 take('tangle-collapse',{spin1:'right1',hand1:'left'}),
 take('drifter-collapse',{hold1:'short',rate2:'slow'}),
 take('beamup-collapse',{spin1:'left1',rate1:'fast'}),
 take('puppet-stomp-turn',{hand1:'left',spin1:'left1'}),
 take('tangle-scratch-bow',{spin1:'left1'}),
 take('limp-shock-scratch',{hand1:'left'}),
 take('drifter-lie',{hold1:'long',spin1:'right1'}),
 take('drifter-shock-collapse',{rate1:'slow',size1:'strong'}),
 take('beamup-turn-proud',{hand1:'left',hold1:'short'}),
 take('bow-drifter-bow',{hand2:'left',spin2:'right1'}),
 take('puller-limp',{hand1:'left',hand2:'left'}),
 take('limp-puppet-collapse',{beats1:'2',spin2:'right1'}),
 take('jump-beamup-shock',{beats1:'1',hold2:'long'}),
 take('puppet-dance-dogeza',{spin1:'right1',rate2:'fast'}),
 take('tangle-drifter-beamup',{size1:'soft',hold2:'short',spin3:'left1'})
]
const captions={wave:'手を振る',bow:'一礼',proud:'自慢',nod:'うなずく',tilt:'あれ？',shock:'びっくり',
 collapse:'力が抜ける',stomp:'地団駄',turn:'振り向く',scratch:'照れる',lie:'横になる',
 jump:'ジャンプ',dance:'ダンス',dogeza:'平謝り'}
export function stringSceneShots(){
 return stringScenes.map(intent=>{
  const rows=makeRoutine(intent).idle.routine,frames=[]
  const count=rows.filter(s=>s.strings).length
  for(const [i,s] of rows.entries()){
   const id=s.row[0],next=rows[i+1]
   if(s.strings){
    const list=stringMarks(s),end=s.start+s.strings.end
    const fall=next?.row[0]==='collapse'&&(s.air||id==='limp')
    const grid=count>2?[1,4,6,8]:count>1?[1,3,5,7,9,10]:null
    const selected=new Set(grid?.map(n=>Math.round(n*(list.length-1)/11)))
    for(const [n,point] of list.entries()){
     if(grid&&!selected.has(n)&&!point[1].includes('シャッター'))continue
     if(!fall||point[0]<end-.04)frames.push(point)
    }
    if(fall)frames.push([end,'支えが消える'],[end+.09,'膝で受ける'],[end+.2,'折れる'],[end+.45,'落ちる'])
   }else{
    frames.push([s.start+s.length*(s.peak??.5),captions[id]])
   }
  }
  return {intent,title:routineText(intent),seconds:frames.map(([t])=>Math.round(t*60)/60),phases:frames.map(([,label])=>label)}
 })
}
