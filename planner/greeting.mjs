// Match both the greeting and its reversal. 知らない人 is a noun here.
const greeting=/^(?:(?:友達|知り合い)(?:に|だと思って|かと思って))?(?:「?(?:おはよ(?:う|ー)?(?:ございます)?|こんにちは|こんばんは|やっほー|やあ)」?(?:って|と)?(?:い|言|声をかけ|挨拶し|あいさつし|手を振)っ?た|(?:声をかけ|挨拶し|あいさつし|手を振っ)た)(?:ら|と思ったら|とおもったら|けど|のに)[、,。]?(?:相手は)?(?:全然|全く|まったく)?(?:知らない人|しらない人|別人|人違い|人ちがい|他人)(?:だった|でした|だと気づいた|だとわかった)?$/
export function mistakenGreeting(text){
 return typeof text==='string'&&text.length<=80&&greeting.test(text.normalize('NFKC').replace(/\s+/g,'').replace(/[。!?…]+$/g,''))
}
