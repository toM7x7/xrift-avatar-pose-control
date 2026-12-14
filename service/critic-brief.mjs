import {storyPlan} from '../planner/story.mjs'
// Build the critic's brief independently of the server response. User edits
// and explicitly directed actions bypass automatic rewriting.
export function criticBrief(text){
 const story=storyPlan(text)
 if(!story)return
 return {intent:story.intent,roles:story.roles,titles:story.mood.split(' → '),
  locked:/左手|右手|両手|片手|ゆっくり|速く|素早く|強く|激しく|軽く|ながら|つつ|[0-9]|回|向く|うなだれ|しゃが|万歳|首を|胸を張|手を振|土下座|頭をか|踊ら|ずに|ないで/.test(text)}
}
