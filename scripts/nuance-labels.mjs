import {moments} from '../service/meaning.mjs'
// Credit a legacy routine whose final gesture can convey the requested
// affect, even when it cannot step or hold a hand near the face.
export const match={peek:['think','reach'],recoil:['surprise','guard','stagger'],relief:['relief','agree'],
 joy:['joy'],shy:['shy'],resolve:['resolve','proud','encourage'],loss:['sad'],pride:['proud']}
export function says(i,k){
 if(!i)return false
 const last=moments(i).at(-1)
 if(i.plan?.split('-').at(-1)==='nuance')return (i['role'+i.plan.split('-').length]??'peek')===k
 return !!last&&match[k].some(tag=>last.has(tag))
}
