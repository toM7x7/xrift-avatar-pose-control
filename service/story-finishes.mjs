// A cause and a specified final pose are independent. Classify the cause
// alone. Never replace a named finish with the outcome's default ending.
const finishes=[
 ['lie',/(?:寝転(?:がる|ぶ|んだ|がった|がって)|寝そべ(?:る|った|って)|横にな(?:る|った|って))$/],
 ['collapse',/(?:(?:膝|ひざ)から[崩く]ず?れ(?:る|た|て)|崩れ落ち(?:る|た|て)|へたり込(?:む|んだ|んで)|膝をつ(?:く|いた|いて))$/],
 ['bonk',/(?:頭|おでこ)を(?:押さえ|おさえ)(?:る|た|て)$/],
 ['curtain',/(?:深[くい]|深々と)(?:お辞儀|おじぎ|礼|一礼)(?:した|する|して)?$/],
 ['bow',/(?:会釈|お辞儀|おじぎ|一礼)(?:した|する|して)?$/],
 ['dogeza',/土下座(?:した|する|して)?$/],
 ['sad',/(?:しょんぼり|うなだれ|落ち込)(?:した|する|して|た|る|む|んだ)?$/],
 ['proud',/胸を張(?:る|った|って)$/],
 ['turn',/(?:顔|目|視線)を(?:そら|背け|そむけ|逸ら)(?:し[たて]|す|た|る|て)$/]
]
// Keep tempo and amplitude in the normal editor. Do not swallow a
// separate beat, a negation or a request about other people's actions.
export function separateFinish(text){
 for(const [id,re] of finishes){
  const end=re.exec(text)
  if(!end)continue
  const cause=text.slice(0,end.index).replace(/(?:[、,。]|思わず|そのまま|最後に|しまいに|つい|ついに|感謝の|すっかり|とうとう|ついでに|静かに)+$/,'')
  // An adverb like ぐったり modifies the following pose. Only a
  // separate event earns a reaction between landing and that pose.
  const separated=/[、,。](?:そのまま|最後に|静かに|とうとう|思わず|ついに)?$/.test(text.slice(0,end.index))
  if(!separated&&!/(?:[てたでしだき]|(?:しま|もら)い|ので|から|ため|が|なのに|のに|のあまり|切れ|気味|たら|ったら|つかり|となり|くなり|あって|され|になり)$/.test(cause))return
  if(cause.length<3||/(?:速く|早く|遅く|ゆっくり|勢いよく|小さく|軽く|右に|左に|だけ|ために|ずに|ではなく|しないで|しない|しそう|振り|フリ|させて)$|(?:仲間|お客|子供|相手|他人|選手|友達)(?:は|が)$/.test(cause))return
  return {cause,id}
 }
}

// Each row is an alternative approach to the same final pose. All rows
// fit between the action and finish without adding a second floor scene.
const approaches={
 empty:[['turn','tilt','scratch'],['sad','turn','lie','bow','dogeza']],
 acclaim:[['wave','scratch','cheer'],['bow','curtain','dogeza','proud']],
 spent:[['sad','stagger','tilt'],['lie','collapse','bow','sad']],
 dizzy:[['stagger','tilt','shock'],['collapse','lie','sad']],
 bump:[['shock','stagger','tilt'],['bonk','collapse','lie']],
 shy:[['scratch','tilt','wave'],['turn','bow','curtain','dogeza']],
 win:[['cheer','nod','wave'],['proud','bow','curtain']],
 fear:[['shock','tilt','stagger'],['collapse','turn','lie']]
}
export function fixedPaths(key,id){
 const pair=approaches[key]
 if(!pair?.[1].includes(id))return []
 // A proud finish turns praise inward. Show joy before the chest
 // opens. For a bow the first gesture still acknowledges the audience.
 const lead=key==='acclaim'&&id==='proud'?['cheer','wave','scratch']:pair[0]
 return lead.filter(beat=>beat!==id).map(beat=>beat+'-'+id)
}
export function fixedEnding(tail){
 const id=tail.split('-').at(-1)
 return Object.keys(approaches).some(key=>fixedPaths(key,id).includes(tail))
}
