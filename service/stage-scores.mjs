import model from './stage-model.json' with {type:'json'}
import {packedScorer} from './packed-scorer.mjs'

const predict=packedScorer(model)
export function stageScores(text){
 const scores=predict(text)
 const rank=offset=>model.labels.map((key,i)=>({key,score:scores[i+offset]})).sort((a,b)=>b.score-a.score)
 return {start:rank(0),end:rank(model.labels.length)}
}
