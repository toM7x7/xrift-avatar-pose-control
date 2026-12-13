import {makeComic} from './master-comic.mjs'
import {makeDance} from './master-dance.mjs'
import {makeFloor} from './master-floor.mjs'

import {makeGreeting} from './master-greeting.mjs'
export const masters={
 R01:[makeGreeting,.25,.3125,.4375,.65],
 R06:[makeGreeting,.22,.47,.65,.81],
 R11:[makeGreeting,0,.18,.36,.72],
 R12:[makeGreeting,0,.22,.43,.65],
 A61:[makeFloor,.04,.20,.38,.51],
 A63:[makeFloor,.21,.38,.51,.62],
 A71:[makeDance,.0625,.3125,.5625,.6875],
 A22:[makeDance,0,.125,.25,.375],
 R52:[makeComic,.18,.38,.62,.72],
 R51:[makeComic,.2,.31,.45,.67],
 A41:[makeComic,.18,.45,.72,.83],
 A51:[makeComic,.22,.4,.60,.74]
}
export function makeMaster(id){
 if(!Object.hasOwn(masters,id))throw Error('Unknown catalog ID')
 return masters[id][0](id)
}
