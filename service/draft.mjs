import {makeMotion,parseMotion} from '../src/authoring/motion-intent.mjs'

export const names={standing:'立ち待機',crouch:'しゃがみ待機',walk:'しゃがみ歩き',bounce:'屈伸'}
export function describe(intent){
 makeMotion(intent)
 const {motion,count,pace,depth,arms}=intent
 return [
  arms?'腕を広げて':'',
  depth==='low'?'深く':depth==='high'?'浅く':'',
  pace==='fast'?'速く':pace==='slow'?'ゆっくり':'',
  count?count+'回':'',names[motion]
 ].join('')
}

// Links carry only a verified motion recipe, never the user's original text.
export function encodeDraft(intent){
 describe(intent)
 return '#'+new URLSearchParams({v:'1',...intent})
}
export function decodeDraft(hash){
 if(hash.length>200)throw Error('設定リンクを確認してください')
 const params=new URLSearchParams(hash.slice(1))
 if(params.get('v')!=='1'||new Set(params.keys()).size!==params.size)throw Error('未対応の設定リンクです')
 params.delete('v')
 const intent=Object.fromEntries(params)
 if('count' in intent){
  if(!/^[1-8]$/.test(intent.count))throw Error('回数を確認してください')
  intent.count=Number(intent.count)
 }
 return describe(intent)
}
export function interpret(text,current){
 const value=text.normalize('NFKC').trim().replace(/[。！!]+$/,'')
 if(current){
  const change=value.replace(/^(もう少し|もうちょっと|もっと)/,'')
  const adjustments=new Map([
   ['浅く',{depth:'high'}],['深く',{depth:'low'}],['ゆっくり',{pace:'slow'}],
   ['速く',{pace:'fast'}],['腕を広げて',{arms:'open'}],['手を広げて',{arms:'open'}]
  ])
  if(adjustments.has(change))return {...current,...adjustments.get(change)}
  const count=/^([0-9]+)回(?:にして)?$/.exec(value)
  if(count)return {...current,count:Number(count[1])}
 }
 const aliases=new Map([
  ['しゃがんだままで話を聞く','しゃがみ待機'],['中腰で動かずにいる','しゃがみ待機'],
  ['しゃがんだまま会話したい','しゃがみ待機'],['低いままこっそり前へ','しゃがみ歩き'],
  ['ちょっと腰を落として','浅くしゃがむ'],['しゃがんで戻る','1回屈伸']
 ])
 return parseMotion(aliases.get(value)??value)
}
