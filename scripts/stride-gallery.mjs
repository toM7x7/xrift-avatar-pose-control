import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
const flight=options=>({motion:'routine',plan:'skyrun',...options})
const rope=options=>({motion:'routine',plan:'skip',...options})
const byStyle=(role1,options)=>rope({...role1&&{role1},...options})
export const firstTakes=[rope(),byStyle('double'),byStyle('cross'),byStyle('step'),rope({landing1:'snag'}),flight(),flight({role1:'moon'}),flight({landing1:'panic'})]
// Each of the four skills gets all eight counts. Include pace and
// height extremes, both hands, and both outcomes in the visible set.
const skips=['basic','double','cross','step'].flatMap(role=>[
 ['1','fast','soft',false,true],['2','slow','soft',true,true],
 ['4','fast','strong',true,false],['5','slow','strong',false,true],
 ['6',null,'strong',true,true],['7','fast',null,false,false],
 ['8','slow',null,role!=='basic',true]
].map(([beats1,rate1,size1,trip,left])=>byStyle(role==='basic'?null:role,
 {beats1,...rate1&&{rate1},...size1&&{size1},...trip&&{landing1:'snag'},
 ...left&&(trip||role==='step'||role==='cross')&&{hand1:'left'}})))
const runs=['sprint','moon'].flatMap(role=>[false,true].flatMap(panic=>[
 ['2','fast','strong',true,'left1'],['3','fast','soft',true,'right1'],
 ['4','slow','soft',false,'left1'],['5','slow','strong',false,'right1'],
 ['6',null,'strong',true],['7','fast',null,false],['8','slow',null,true,'left1']
].map(([beats1,rate1,size1,left,spin1])=>flight({...(role==='moon'&&{role1:role}),
 beats1,...rate1&&{rate1},...size1&&{size1},...left&&{hand1:'left'},
 ...spin1&&{spin1},...panic&&{landing1:'panic'}}))))
export const strideTakes=firstTakes.concat(skips,runs)
export function strideMarks(s){
 const c=s.strides,{start,end,n,period,snag,panic}=c
 const marks=[]
 const add=(t,label)=>{
  const time=Math.round(60*(s.start+t))/60
  if(!Number.isFinite(time)||time<0||time>s.start+s.length+.009||marks.length&&time<=marks.at(-1)[0])
   throw Error('Invalid camera mark '+label)
  marks.push([time,label])
 }
 if(s.row[0]==='skip'){
  add(start*.54,'握る')
  add(start,'沈む')
  const two=c.key==='double',cross=c.key==='cross'
  const poses=two?[[.12,'振り出す'],[.25,'一周目'],[.38,'引き戻す'],[.5,'頂点'],[.64,'もう一度'],[.75,'二周目'],[.89,'下りる']]:
   [[.14,'踏み切る前'],[.255,'蹴る'],[.37,cross?'手を交差':'浮く'],[.5,cross?'腕を重ねる':'靴の下'],[.64,cross?'ほどく':'引く'],[.745,'受け止める'],[.87,'膝を曲げる']]
  for(const [u,label] of poses)add(start+u*period,label)
  if(n>1)add(start+period*1.5,'次の一跳び')
  if(n>2)add(end-.5*period,'最後の一跳び')
  add(end,'着地')
  if(snag){
   for(const [u,label] of [[.135,'引っかかる'],[.25,'足が残る'],[.342,'止める'],[.48,'よろける'],[.645,'足を見る'],[.8,'戻す']])
    add(end+u*(s.length-end),label)
  }else add(end+(s.length-end)*.34,'下ろす')
 }else{
  const a=s.air.segments[0]
  add(a.start*.65,'構える')
  add(a.start,'踏み切る')
  add(a.start+.19*(start-a.start),'振り出す')
  add((a.start+start)*.5,'浮く')
  for(const [u,label] of [[.12,'足を送る'],[.48,'先の一歩'],[.82,'蹴り下ろす'],[1.14,'左右交代'],[1.48,'次の一歩'],[1.85,'蹴り返す']])add(start+u*period,label)
  if(n>2)add(end-.5*period,'最後の一歩')
  if(panic){
   for(const [u,label] of [[.137,'足元を見る'],[.262,'足場がない'],[.4,'焦る'],[.505,'空を蹴る'],[.65,'もがく'],[.777,'落ちる']])
    add(end+u*(s.length-.39*c.speed-end),label)
  }else{
   add(end+(a.end-end)*.51,'腕を広げる')
   add(end+(a.end-end)*.78,'着く場所を見る')
  }
  add(a.end,'着地')
  add(a.end+(s.length-a.end)*.29,'受け止める')
 }
 return marks
}
export function strideShots(rows=strideTakes){
 return rows.map(intent=>{
  const clip=makeRoutine(intent)
  const list=strideMarks(clip.idle.routine[0])
  return {intent,title:routineText(intent),seconds:list.map(([t])=>t),phases:list.map(([,s])=>s)}
 })
}
