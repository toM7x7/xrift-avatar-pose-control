import {classifyPhrase} from '../service/character-model.mjs'
import model from './scene-cues.json' with {type:'json'}

// A trained hint never grants capabilities or overrides the user's wording.
export function hints(text){
 const parts=text.normalize('NFKC').split(/てから|その後|最後に|ながら|次に|[、,。→]/)
 const ids=parts.filter(s=>!/(?:ない|ずに|禁止|せず|やめ|不要|以外|ません)/.test(s))
  .map(s=>classifyPhrase(model,s)).filter(Boolean)
 return [...new Set(ids)].slice(0,3)
}
