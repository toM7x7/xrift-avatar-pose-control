// "!invert" in a test means the sentence mentions a handstand but nobody should do one. One rule per family.
import {pulseMoves} from '../src/authoring/pulse.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
import {courtMoves} from '../src/authoring/court.mjs'
import {onStage} from '../src/authoring/sky-basis.mjs'
import {hasCharacter} from '../src/authoring/character-actions.mjs'
import {isJet} from '../src/authoring/jet.mjs'
import {hasContact} from './contact-check.mjs'
import {hasReaction} from '../service/reaction-language.mjs'
import {hasAerial} from '../service/air-directives.mjs'
import {hasMime} from '../src/authoring/mime.mjs'
const rules={
 '!pulse':intent=>intent?.plan?.split('-').some(x=>pulseMoves.includes(x)),
 '!stride':intent=>intent?.plan?.split('-').some(x=>strideMoves.includes(x)),
 '!strings':intent=>intent?.plan?.split('-').some(x=>stringMoves.includes(x)),
 '!court':intent=>intent?.plan?.split('-').some(x=>courtMoves.includes(x)),
 '!invert':intent=>intent?.plan?.split('-').some(k=>k==='invert'||k==='gravity'),
 '!balance':intent=>intent?.plan?.split('-').includes('balance'),
 '!music':intent=>intent?.plan?.split('-').some(x=>x==='violin'||x==='conduct'),
 '!waltz':intent=>intent?.plan?.split('-').some((k,i)=>k==='dance'&&['lead','follow'].includes(intent['role'+(i+1)])),
 '!hero':intent=>intent?.plan?.split('-').some(k=>k==='hero'||k==='kneel'),
 '!sky':intent=>intent?.plan?.split('-').some(onStage),
 '!jet':intent=>intent?.plan?.split('-').some(isJet),
 '!character':intent=>hasCharacter(intent?.plan),
 '!contact':intent=>hasContact(intent),
 '!mime':intent=>hasMime(intent?.plan),
 '!response':intent=>hasReaction(intent?.plan),
 '!':intent=>hasAerial(intent?.plan)
}
export const forbidden=(plan,intent)=>!!rules[plan]?.(intent)
