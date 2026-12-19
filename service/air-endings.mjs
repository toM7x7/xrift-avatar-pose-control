import {fixedPaths,fixedEnding} from './story-finishes.mjs'
import {actions,routineText,validateRoutine} from '../src/authoring/routine.mjs'

// Endings are reactions of the avatar. An audience applauding does not
// mean the performer claps. Every take keeps the original action intact.
export const endings={
 empty:[['横を見てしょんぼり','turn-sad'],['客席を探す','tilt-wave'],['平気なふり','scratch-proud']],
 acclaim:[['手を振り一礼','wave-curtain'],['照れながら会釈','scratch-bow'],['両手で応える','cheer-wave']],
 dizzy:[['よろけて膝をつく','stagger-collapse'],['ふらつきを隠す','stagger-proud'],['ふらつき落胆','stagger-sad']],
 bump:[['びくっとして頭に手をやる','shock-bonk'],['衝撃で膝をつく','shock-collapse'],['痛みをこらえる','bonk-sad']],
 fall:[['膝から崩れる','collapse'],['そのままごろん','lie'],['驚いて崩れる','shock-collapse']],
 fear:[['びくっとして身を縮める','shock-sad.dip'],['のけぞってそっぽ','shock-turn'],['不安で腰を落とす','tilt-dip']],
 spent:[['脱力して寝転がる','sad-lie'],['うなだれて一礼','sad-bow'],['へとへとで膝をつく','sad-collapse']],
 shy:[['照れて顔をそらす','scratch-turn'],['手を振ってごまかす','scratch-wave'],['恥ずかしくて一礼','turn-bow']],
 win:[['胸を張って万歳','proud-cheer'],['歓喜のダンス','cheer-dance'],['喜びをかみしめる','nod-proud']],
 self:[['自分に拍手して胸を張る','clap-proud'],['満足げにうなずいて拍手','nod-clap'],['照れつつ自画自賛','scratch-clap']]
}
const style={
 turn:{look:'left',size:'strong'},stagger:{size:'strong'},bonk:{size:'strong'},curtain:{size:'strong'},
 shock:{rate:'fast',size:'strong'},wave:{hand:'both',rate:'fast'},'sad.dip':{beats:'1',size:'strong'},dip:{beats:'1',size:'strong'},
 clap:{meet:'tips',beats:'2'},tilt:{rate:'fast'},scratch:{rate:'fast'},cheer:{size:'strong'},nod:{rate:'fast'},
 sad:{size:'strong'},proud:{size:'strong'},dance:{beats:'2',rate:'fast'}
}
// When the user already specified five scenes a single beat is left.
// Pick three stand-alone expressions without silently dropping a scene.
const short={
 empty:['sad','tilt','turn'],acclaim:['curtain','wave','cheer'],dizzy:['stagger','collapse','tilt'],
 bump:['bonk','shock','collapse'],fall:['collapse','lie','shock'],fear:['shock','sad.dip','turn'],
 spent:['lie','collapse','sad'],shy:['scratch','turn','tilt'],win:['cheer','proud','dance'],self:['clap','proud','nod']
}
export function isEndingPlan(remaining,tail){
 if(remaining===1)return Object.values(short).some(ids=>ids.includes(tail))
 return fixedEnding(tail)||Object.values(endings).some(set=>set.some(([,plan])=>plan===tail))
}
export function playEnding(setup,key,finish){
 const offset=validateRoutine(setup).length
 if(offset===6)return
 if(finish&&offset===5)return
 const choices=finish?fixedPaths(key,finish).map(path=>[path.split('-').map(id=>actions[id]).join(' → '),path])
  :offset===5?short[key].map(id=>[id.split('.').map(x=>actions[x]).join('＋'),id]):endings[key]
 const takes=[]
 for(const [label,plan] of choices){
  const moves=plan.split('-')
  if(offset+moves.length>6)continue
  const intent={...setup,plan:setup.plan+'-'+plan}
  moves.forEach((id,i)=>{
   for(const [field,v] of Object.entries(style[id]??{}))intent[field+(offset+i+1)]=v
  })
  validateRoutine(intent)
  const title=routineText(intent)
  takes.push({label,intent,title,note:title})
 }
 if(takes.length<2)return
 const {intent,note}=takes[0]
 return {intent,note,source:'suggestion',directed:true,takes,selected:0}
}
