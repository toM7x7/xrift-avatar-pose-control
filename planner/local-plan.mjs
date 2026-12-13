import {mistakenGreeting} from './greeting.mjs'
import {explicitBody} from '../service/explicit-body.mjs'
import {armsDownDance,blocksMotion} from './text-guard.mjs'

export function localPlan(text){
 if(blocksMotion(text)){
  const intent=armsDownDance(text)
  return intent?{intent,source:'direct'}:{intent:null,reason:'negative'}
 }
 if(mistakenGreeting(text))return {intent:{motion:'A51'},source:'scene'}
 const intent=explicitBody(text)
 if(intent)return {intent,source:'direct'}
}
