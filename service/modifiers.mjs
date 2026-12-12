// Explicit values constrain the proposal. Counts are never inferred.
export const modifiers=[
 ['breath',/呼吸を?小さく|(?:呼吸|息)を?浅く|浅く呼吸/g,'subtle'],
 ['breath',/呼吸を?大きく|(?:呼吸|息)を?深く|深く呼吸|胸[がを]大きく動|息の動き[はもを]大き/g,'full'],
 ['lift',/足を?低く/g,'low'],['lift',/足を?高く/g,'high'],
 ['rhythm',/均等に/g,'even'],['rhythm',/強弱を?つけて/g,'accent'],
 ['depth',/深めに?|深く/g,'low'],['depth',/浅めに?|浅く|(?:膝|ひざ)[はを](?:ちょっと|少し|軽く)曲げ/g,'high'],
 ['pace',/ゆっくりと?|遅[くめ]/g,'slow'],['pace',/素早く|[速早][くめ]/g,'fast'],
 ['arms',/(?:両?腕|両手|手)を?(?:少し)?(?:横に)?(?:広げて|広げる|開いて|開く)/g,'open'],
 ['count',/([0-9]+|[一二三四五六七八])(?:回|度)/g,null]
]

export function extract(value){
 const changes={}
 for(const [key,re,setting] of modifiers){
  value=value.replace(re,(_,number)=>{
   if(key in changes)throw Error('同じ条件を複数指定しています')
   changes[key]=setting??(Number(number)||'一二三四五六七八'.indexOf(number)+1)
   return ''
  })
 }
 return {changes,rest:value.replace(/^[、, ]+|[、, ]+$/g,'')}
}
