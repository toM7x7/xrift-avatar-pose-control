// Record the horizontal weight transfer and the action that follows.
// Use the same seconds for the browser, proxy rig and saved animation.
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
export function kneelShots(){
 const inputs=process.argv.includes('--range')?
  ['strong','soft',null].flatMap(size1=>['fast',null,'slow'].map(rate1=>({
   motion:'routine',plan:'collapse',...size1&&{size1},...rate1&&{rate1}
  }))):['collapse','dogeza','collapse-dogeza','dogeza-collapse'].map(plan=>({motion:'routine',plan}))
 return inputs.map(intent=>{
  const steps=makeRoutine(intent).idle.routine
  const frames=[]
  for(const s of steps){
   const fall=s.row[0]==='collapse'
   const add=(t,label)=>frames.push([Math.round(60*(s.start+t*s.length))/60,label])
   if(!s.fromKnees)for(const [x,label] of [[.13,'移る'],[.26,'片足'],[.36,'膝を曲げる'],[.46,'足を下ろす'],[.5,'交代'],[.56,'反対の足'],[.625,'腰を落とす'],[.74,'両足'],[.855,'支える'],[1,'両膝']]){
    add(x*.62*(fall?.33:.44),label)
   }
   add(fall?.264:.353,'上体を傾ける')
   add(.5,fall?'脱力':'平謝り')
   if(!s.toKnees)for(const x of [.75,.845,.9,.94])add(x,'立ち上がる')
   else add(.999,'次へ')
  }
  return {intent,title:routineText(intent),seconds:frames.map(([t])=>t),phases:frames.map(([,label])=>label)}
 })
}
