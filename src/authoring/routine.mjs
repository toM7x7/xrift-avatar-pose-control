import {encounterMoves,encounterNames,encounterFields,encounterTitle,encounterTiming,sampleEncounter} from './encounter.mjs'
import {nuanceNames,nuanceFields,nuanceTitle,nuanceTiming,sampleNuance,linkNuances} from './nuance.mjs'
import {pulseNames,pulseMoves,pulseFields,pulseTitle,pulseTiming,samplePulse} from './pulse.mjs'
import {lerpFrame} from './clip.mjs'
import {strideNames,strideMoves,strideFields,strideTitle,strideTiming,sampleStride} from './stride.mjs'
import {stringFall} from './string-fall.mjs'
import {stringNames,stringMoves,stringFields,stringTitle,stringTiming,sampleStrings} from './strings.mjs'
import {flinchTiming,throughFlinch,guardArm} from './through-flinch.mjs'
import {courtNames,courtMoves,courtFields,courtTitle,courtTiming,receiveTiming,sampleReceive} from './court.mjs'
import {gravityTitle,gravityTiming,gravityFields,sampleGravity} from './gravity.mjs'
import {invertTitle,invertTiming,invertFields,sampleInvert} from './invert.mjs'
import {balanceRoles,balanceTitle,balanceTiming,connectBalance,sampleBalance} from './balance.mjs'
import {musicMoves,musicTiming,musicTitle,sampleMusic,musicFields} from './music.mjs'
import {waltzChoices,waltzTiming,sampleWaltz,waltzMode} from './waltz.mjs'
import {heroTiming,sampleHero,heroFields,heroTitle} from './hero.mjs'
import {connectApplause,sampleApplause} from './landing-clap.mjs'
import {connectFalls,readLanding} from './seated-landing.mjs'
import {characterMoves,characterNames,characterTiming,sampleCharacter} from './character-actions.mjs'
import {mimeMoves,mimeNames,mimeTiming,sampleMime} from './mime.mjs'
import {signals} from './hover-signal.mjs'
import {reactionNames,reactionMoves,reactionTiming,sampleReaction} from './reactions.mjs'
import {connectImpacts,impactHand,linkedPhase} from './bump-link.mjs'
import {overheadMoves,jumpBump} from './bump.mjs'
import {aerialMoves,aerialNames,aerialTiming,sampleAerial} from './aerial.mjs'
import {transitionFrame} from './routine-transition.mjs'
export {connectScenes} from './routine-transition.mjs'
import {followTrack,armTrack} from './sprong-flow.mjs'
import {act,actingTiming} from './acting.mjs'
import {fittedWrists,floorMoves,activeMoves,motionTiming,floorPose,accent} from './body-scenes.mjs'
import {predictMaster} from './learned-master.mjs'
import {makeExercise,arm} from './item-motion.mjs'

export const actions={
 gravity:'無重力の逆立ち',invert:'逆立ち',balance:'踏みとどまる',violin:'バイオリン',conduct:'指揮',hero:'片膝で着地',kneel:'片膝をつく',...encounterNames,...nuanceNames,...pulseNames,...strideNames,...stringNames,...courtNames,...aerialNames,...reactionNames,...mimeNames,...characterNames,
 approach:'足踏みしながら手を振る',release:'溜めて両手を前に出す',stomp:'地団駄',jump:'飛び跳ねる',collapse:'崩れ落ちる',lie:'寝転がる',dogeza:'土下座',wild:'激しいダンス',
 wave:'手を振る',cheer:'バンザイ',open:'腕を広げる',reach:'手を前に出す',scratch:'頭をかく',
 bow:'お辞儀',nod:'うなずく',tilt:'首をかしげる',turn:'そっぽを向く',proud:'胸を張る',sad:'うなだれる',shock:'のけぞる',dip:'屈伸',sway:'左右に揺れる',dance:'踊る'
}
const groups=[['wave','cheer','open','reach','scratch'],['bow','nod','tilt','turn','proud','sad','shock'],['dip','sway','dance',...activeMoves],['gravity','invert','balance',...musicMoves,'hero','kneel',...floorMoves,...encounterMoves,'nuance',...pulseMoves,...strideMoves,...stringMoves,...courtMoves,...aerialMoves,...reactionMoves,...mimeMoves,...characterMoves,'release','approach']]
export function stages(plan){
 if(typeof plan!=='string'||plan.length>80)throw Error('動作の組み合わせを確認してください')
 const rows=plan.split('-').map(x=>x.split('.'))
 const limit=rows.flat().some(x=>musicMoves.includes(x)||x==='gravity'||x==='invert'||x==='balance'||x==='hero'||x==='kneel'||x==='dance'||floorMoves.includes(x)||x==='nuance'||encounterMoves.includes(x)||pulseMoves.includes(x)||strideMoves.includes(x)||activeMoves.includes(x)||stringMoves.includes(x)||courtMoves.includes(x)||aerialMoves.includes(x)||mimeMoves.includes(x)||characterMoves.includes(x))?6:3
 if(rows.length>limit)throw Error('通常は3場面、全身動作を含む場合は6場面まで組み合わせられます')
 for(const row of rows){
  const slots=row.map(k=>groups.findIndex(g=>g.includes(k)))
  if(slots.includes(-1)||new Set(slots).size!==slots.length||(row.includes('bow')||slots.includes(3))&&row.length>1)
   throw Error('同じ部位を使う動作は順番に指定してください。お辞儀は単独の場面にしてください。')
 }
 return rows
}
const speed=[['slow','ゆっくり'],[null,'標準'],['fast','速く']]
const power=[['soft','小さく'],[null,'標準'],['strong','大きく']]
const hoverSpin=[['left2','左2周'],['left1','左1周'],[null,'なし'],['right1','右1周'],['right2','右2周']]
const hands=[['right','右手'],['left','左手'],['both','両手']]
export function routineFields(intent){
 const {plan}=intent
 if(plan===undefined)return []
 const rows=stages(plan)
 return rows.flatMap((row,i)=>{
  const field=(name,label,values,defaultValue=null)=>({key:name+(i+1),label,options:values.map(([value,label])=>({value,label})),defaultValue})
  const impact=()=>{
   const choices=[[null,'なし'],['avoid','かがんでよける'],['right','ぶつけて右手で押さえる'],['left','ぶつけて左手で押さえる']]
   const saved=intent['impact'+(i+1)]
   const next=rows[i+1]?.join('.')
   const pat=next==='bonk'||next==='shock'&&rows[i+2]?.join('.')==='bonk'
   if(pat&&(!saved||saved==='linked')){
    return field('impact','ぶつかるタイミング',[[null,'着地後'],['linked','空中']])
   }
   if(pat||next==='shock')choices.push(['linked','次の反応とつなぐ'])
   return field('impact','空中の障害物',choices)
  }
  const fields=[field('rate','速さ',speed),field('size',row.includes('jump')?'高さ':row.includes('lie')?'腕の開き':row.includes('collapse')?'脱力':row.includes('dogeza')?'頭下げ':'大きさ',row.includes('dogeza')?[['soft','ゆっくり'],[null,'標準'],['strong','速く']]:power)]
  if(row[0]==='proud'&&row.length===1)fields.push(field('role','腕の構え',[[null,'自然に開く'],['akimbo','腰に寄せる']]))
  if(encounterMoves.includes(row[0]))return encounterFields(field,row[0],speed)
  if(row[0]==='nuance')return nuanceFields(field,speed,intent,i+1)
  if(pulseMoves.includes(row[0]))return pulseFields(field,row[0],speed,intent,i+1)
  if(strideMoves.includes(row[0]))return strideFields(field,row[0],speed,intent,i+1)
  if(stringMoves.includes(row[0]))return stringFields(field,row[0],speed,intent,i+1)
  if(courtMoves.includes(row[0]))return courtFields(field,row[0],speed,intent,i+1)
  if(row[0]==='gravity')return gravityFields(field,speed,hoverSpin)
  if(row[0]==='invert')return invertFields(field,speed,power,hoverSpin,intent['role'+(i+1)],intent['signal'+(i+1)])
  if(row[0]==='balance')return [
   field('role','立て直し方',balanceRoles),field('look','最初に傾く側',[['right','右'],['left','左']],'right'),
   field('size','傾きの大きさ',power),field('rate','戻る速さ',speed)]
  if(musicMoves.includes(row[0]))return musicFields(field,speed,power,row[0])
  if(row.length===1&&row[0]==='dance'){
   fields.unshift(field('role','踊り方',waltzChoices))
   if(waltzMode(intent['role'+(i+1)])){
    fields[2]=field('size','歩幅',power)
    fields.push(field('beats','6歩の繰り返し',[['1','1回'],['2','2回'],['3','3回']],'1'))
    return fields
   }
  }
  if(row[0]==='hero'||row[0]==='kneel')return heroFields(field,speed,hands,row[0])
  if(row.includes('jump'))fields[1]=field('size','高さ',[['soft','低く'],[null,'標準'],['strong','高く']])
  if(characterMoves.includes(row[0])){
   const id=row[0]
   fields[1].label={plop:'足の跳ね上がり',knock:'叩く強さ',comfort:'身をかがめる深さ',refuse:'首を振る幅',worry:'うずくまる深さ'}[id]
   const side={plop:'座って上げる手',knock:'ノックする手',comfort:'差し伸べる手'}[id]
   if(side)fields.push(field('hand',side,hands.slice(0,2),'right'))
   if(id==='refuse')fields.push(field('look','最初に向く側',[['right','右へ'],['left','左へ']],'right'))
   if(id==='knock'||id==='refuse')fields.push(field('beats',id==='knock'?'ノックの回数':'首を振る回数',[['1','1回'],['2','2回'],['3','3回']],'2'))
   return fields
  }
  if(mimeMoves.includes(row[0])){
   const id=row[0]
   fields[1].label={brace:'踏ん張り',dodge:'かがむ深さ',wall:'押し込む強さ',flutter:'羽ばたく幅'}[id]
   if(id==='brace')fields.push(field('hand','高く構える手',hands.slice(0,2),'right'))
   if(id==='dodge')fields[1]=field('size','かがむ深さ',[['soft','浅く'],[null,'標準'],['strong','深く']])
   if(id==='dodge')fields.push(field('look','よける方向',[['right','右へ'],['left','左へ']],'right'))
   if(id==='wall'||id==='flutter')fields.push(field('beats',id==='wall'?'押す回数':'羽ばたく回数',[['1','1回'],['2','2回'],['3','3回']],'2'))
   return fields
  }
  if(reactionMoves.includes(row[0])){
   const id=row[0]
   fields[1].label={stagger:'よろける幅',bonk:'かがむ深さ',curtain:'お辞儀の深さ',clap:'手の開き幅'}[id]
   if(id==='clap')fields.push(
    field('beats','拍手の回数',[['1','1回'],['2','2回'],['3','3回']],'2'),
    field('meet','手の合わせ方',[['palm','手のひら'],['tips','指先（長袖向け）']],'palm'))
   if(id==='clap'&&rows[i-1]?.join('.')==='jump'&&!intent['impact'+i])
    fields.splice(1,0,field('sync','拍手のタイミング',[[null,'間を取る'],['touch','着地と一緒に']]))
   if(id==='stagger')fields.push(field('look','最初に傾く側',[['right','右'],['left','左']],'right'))
   if(id==='bonk')fields.push(field('hand','頭に当てる手',hands.slice(0,2),'right'))
   return fields
  }
  if(aerialMoves.includes(row[0])){
   const id=row[0]
   if(['airspin','flip','tuck','airkick','skybeat','spinkick'].includes(id))fields[0].label='踏み切りの速さ'
   fields[1]=field('size','高さ',[['soft','低く'],[null,'標準'],['strong','高く']])
   if(id==='airspin')fields.push(field('look','回転方向',[['right','右回り'],['left','左回り']],'right'),
    field('turns','空中の回転数',[['1','1回転'],['2','2回転']],'1'))
   if(id==='flip')fields.push(field('flip','宙返りの向き',[['front','前へ'],['back','後ろへ']],'front'))
   if(id==='glide')fields.push(field('hand','突き出す拳',[['right','右手'],['left','左手']],'right'),
     field('spin','飛行中のロール',[['left1','左1周'],[null,'なし'],['right1','右1周']]))
   if(id==='airdash')fields.push(field('look','飛び出す方向',[['right','右へ'],['left','左へ']],'right'))
   if(id==='airswim')fields.push(field('beats','かく回数',[['1','1回'],['2','2回'],['3','3回']],'1'),
     field('recoil','泳いだあと',[[null,'ゆっくり降りる'],['shrug','肩をすくめる']]))
   if(id==='skybeat'||id==='floatbeat'){
    fields.push(field('beats','拍手の回数',[['1','1回'],['2','2回'],['3','3回']],'1'),
     field('meet','手を合わせる高さ',[['above','頭の上'],['chest','胸の前']],id==='skybeat'?'above':'chest'))
    if(id==='floatbeat')fields.push(field('hand','浮かす膝',[['right','右膝'],['left','左膝']],'right'),
     field('spin','浮遊中の回転',[['left1','左1周'],[null,'なし'],['right1','右1周']]))
   }
   if(id==='spinkick')fields.push(field('look','回転方向',[['right','右回り'],['left','左回り']],'right'))
   if(id==='airkick'||id==='spinkick')fields.push(field('hand','蹴る足',[['right','右足'],['left','左足']],'right'))
   if(id==='boost')fields.push(field('hand','突き上げる手',hands.slice(0,2),'right'))
   if(id==='levitate')fields.push(field('hand','浮かす膝',[['right','右膝'],['left','左膝']],'right'),
    field('hold','浮かぶ時間',[['short','短く'],[null,'標準'],['long','長く']]),field('spin','浮遊中の回転',hoverSpin),
    field('signal','浮遊中の動作',[[null,'なし'],...Object.entries(signals)]))
   if(id==='rebound')fields.push(field('beats','跳ねる回数',[['2','2回'],['3','3回']],'3'))
   if(overheadMoves.includes(id))fields.push(impact())
   if(id!=='levitate')fields.push(field('landing','着地',[['normal','標準'],['soft','柔らかく']],'normal'))
   return fields
  }
  if(row.includes('release')){
   fields[1].label='勢い'
   fields.push(field('hold','溜め',[['short','短く'],[null,'標準'],['long','長く']]),
    field('hand','構える側',[['right','右'],['left','左']],'right'),
    field('recoil','反動',[['still','止める'],['big','のけぞる']],'still'))
  }
  if(row.includes('approach')){
   fields[1].label='手の振り幅'
   fields.push(field('hand','振る手',hands,'right'),
    field('role','演じる側',[['visit','近づく人'],['reply','迎える人']],'visit'))
  }
  if(row.length===1&&row[0]==='jump'){
   const together=intent['sync'+(i+2)]==='touch'
   if(!together)fields.push(impact())
   fields.push(field('landing','着地',[['normal','標準'],['soft','柔らかく'],['stumble','よろける'],['softEnd','最後だけ柔らかく'],['stumbleEnd','最後だけよろける']],'normal'))
   if(!together||intent['beats'+(i+1)]!=='1'||intent['swing'+(i+1)])fields.push(field('swing',together?'最後の着地までの腕':'腕',[['both','両腕'],['left','左だけ'],['right','右だけ'],['down','下ろす']],'both'))
  }
  if(row.includes('turn')||row.includes('tilt'))fields.push(field('look',row.includes('tilt')?'傾ける側':'顔の向き',[['right','右'],['left','左']],'right'))
  if(row.some(x=>['wave','scratch','reach'].includes(x)))fields.push(field('hand','使う手',row.includes('scratch')?hands.slice(0,2):hands,'right'))
  if(row.some(x=>['dip','dance','sway',...activeMoves].includes(x)))fields.push(field('beats',row.includes('stomp')?'往復':row.includes('jump')?'回数':'繰り返し',[['1','1回'],['2','2回'],['3','3回']],'2'))
  return fields
 })
}
export function validateRoutine(intent){
 const rows=stages(intent.plan),fields=routineFields(intent)
 for(const [key,v] of Object.entries(intent)){
  if(key==='motion'||key==='plan')continue
  if(typeof v!=='string'||!fields.find(f=>f.key===key)?.options.some(o=>o.value===v))throw Error('この場面にない設定です　'+key)
 }
 return rows
}
export function routineText(intent){
 const rows=validateRoutine(intent)
 return rows.map((row,i)=>{
  const j=i+1,hand=hands.find(([k])=>k===intent['hand'+j])?.[1]??''
  if(row[0]==='dance'&&waltzMode(intent['role'+j])){
   const part=intent['role'+j]==='lead'?'左足で前へ':'右足で後ろへ'
   const span=intent['size'+j]==='soft'?'小さな歩幅で':intent['size'+j]==='strong'?'大きな歩幅で':''
   const pace=intent['rate'+j]==='fast'?'軽快に':intent['rate'+j]==='slow'?'ゆっくり':''
   return part+'踏み出し、'+span+pace+'ワルツを'+(6*Number(intent['beats'+j]??1))+'歩'
  }
  if(encounterMoves.includes(row[0]))return encounterTitle(intent,j,row[0])
  if(row[0]==='nuance')return nuanceTitle(intent,j)
  if(pulseMoves.includes(row[0]))return pulseTitle(intent,j,row[0])
  if(strideMoves.includes(row[0]))return strideTitle(intent,j,row[0])
  if(stringMoves.includes(row[0]))return stringTitle(intent,j,row[0])
  if(courtMoves.includes(row[0]))return courtTitle(intent,j,row[0])
  if(row[0]==='gravity')return gravityTitle(intent,j)
  if(row[0]==='invert')return invertTitle(intent,j)
  if(row[0]==='balance')return balanceTitle(intent,j)
  if(musicMoves.includes(row[0]))return musicTitle(intent,j,row[0])
  if(row[0]==='hero'||row[0]==='kneel')return heroTitle(intent,j,row[0])
  const hit=intent['impact'+j]
  const linked=hit==='linked'&&['shock','bonk'].includes(rows[i+1]?.join('.'))
  const pat=hit==='avoid'?'頭を下げてよける':linked?'頭をぶつける':'頭をぶつけ'+(hit==='left'?'左':'右')+'手で押さえる'
  const label=row.map(k=>k==='scratch'&&hand?hand+'で頭をかく':hand&&['wave','reach'].includes(k)?hand+actions[k].slice(1):actions[k])
  if(aerialMoves.includes(row[0])){
   const id=row[0]
   if(id==='airspin')label[0]='空中で'+(intent['look'+j]==='left'?'左':'右')+'に'+(intent['turns'+j]??1)+'回転'
   if(id==='flip')label[0]=intent['flip'+j]==='back'?'後方宙返り':'前方宙返り'
   if(id==='levitate')label[0]=(hand?hand[0]+'膝を上げて':'')+
    ({short:'短く',long:'長く'}[intent['hold'+j]]??'')+'浮遊'+
    (intent['spin'+j]?'・'+hoverSpin.find(([v])=>v===intent['spin'+j])[1]:'')+
    (intent['signal'+j]?'・'+signals[intent['signal'+j]]:'')
   if(id==='glide')label[0]=(intent['hand'+j]==='left'?'左':'右')+'の拳を伸ばして水平飛行'+(intent['spin'+j]?(intent['spin'+j]==='left1'?'、左':'、右')+'へ1回ロール':'')
   if(id==='airdash')label[0]=(intent['look'+j]==='left'?'左':'右')+'へ空中ダッシュして急停止'
   if(id==='airswim')label[0]='無重力で'+(intent['beats'+j]??'1')+'回泳いで'+(intent['recoil'+j]?'肩をすくめる':'降りる')
   if(id==='skybeat'||id==='floatbeat'){
    const high=(intent['meet'+j]??(id==='skybeat'?'above':'chest'))==='above'
    const spin=intent['spin'+j]
    label[0]=(id==='skybeat'?'ジャンプし':(hand?hand[0]+'膝を上げて':'')+'浮かび'+(spin?(spin==='left1'?'左':'右')+'へ回り':''))+
     'ながら'+(high?'頭上':'胸の前')+'で'+(intent['beats'+j]??1)+'回拍手'
   }
   if(id==='spinkick')label[0]=(intent['look'+j]==='left'?'左':'右')+'に回りながら'+(hand?.[0]??'右')+'足で空中回し蹴り'
   if(id==='airkick')label[0]=(hand?.[0]??'右')+'足で空中キック'
   if(id==='boost'&&hand)label[0]=hand+'を上げて二段ジャンプ'
   if(hit)label[0]+='・空中で'+pat
   if(id==='rebound')label[0]=(intent['beats'+j]??'3')+'回弾む'
   const pace={slow:'ゆっくり',fast:'速く'}[intent['rate'+j]]
   const jump=['tuck','airspin','airkick','flip','skybeat','spinkick'].includes(id)
   const details=[{soft:'低め',strong:'高め'}[intent['size'+j]],
    pace&&jump?'踏み切りは'+pace:pace,intent['landing'+j]==='soft'?'柔らかく着地':''].filter(Boolean)
   return label[0]+(details.length?'（'+details.join('・')+'）':'')
  }
  if(row[0]==='shock'&&intent['impact'+i]==='linked'){
   const recoil={soft:'少し',strong:'大きく'}[intent['size'+j]]??''
   const pace={slow:'ゆっくり',fast:'さっと'}[intent['rate'+j]]??''
   return pace+recoil+'肩をすくめる'
  }
  if(reactionMoves.includes(row[0])){
   const id=row[0],size=intent['size'+j],look=intent['look'+j]
   const pace=speed.find(([k])=>k===intent['rate'+j])?.[1]??''
   if(id==='clap')return (intent['sync'+j]==='touch'?'着地と一緒に':'')+pace+({tips:'指先で',palm:'手のひらで'}[intent['meet'+j]]??'')+(size==='strong'?'大きく':size==='soft'?'小さく':'')+(intent['beats'+j]??'2')+'回拍手する'
   if(id==='curtain')return pace+(size==='strong'?'深く':size==='soft'?'軽く':'')+'一礼する'
   if(id==='bonk'){
    const depth={soft:'浅く',strong:'深く'}[size]??''
    return pace+(hand?hand+'で':'')+'頭を押さえて'+depth+'かがむ'
   }
   const which=id==='stagger'&&look?(look==='left'?'左':'右')+'から':hand?hand+'で':''
   return pace+which+(power.find(([k])=>k===size)?.[1]??'')+label[0]
  }
  if(mimeMoves.includes(row[0])){
   const id=row[0]
   const detail=id==='brace'?(hand||'右手')+'を高く構えて':id==='dodge'?(intent['look'+j]==='left'?'左へ':'右へ'):(intent['beats'+j]??'2')+'回'
   return ({slow:'ゆっくり',fast:'速く'}[intent['rate'+j]]??'')+({soft:'軽く',strong:'大きく'}[intent['size'+j]]??'')+detail+label[0]
  }
  if(characterMoves.includes(row[0])){
   const id=row[0],n=intent['beats'+j]??2,side=hand||'右手'
   const action={plop:'尻もちをついて'+side+'を上げる',knock:side+'で'+n+'回ノックする',
    comfort:side+'を差し伸べて励ます',refuse:(intent['look'+j]==='left'?'左':'右')+'から首を横に'+n+'回振る',worry:label[0]}
   return ({slow:'ゆっくり',fast:'速く'}[intent['rate'+j]]??'')+({soft:'軽く',strong:'大きく'}[intent['size'+j]]??'')+action[id]
  }
  if(row[0]==='proud'&&intent['role'+j]==='akimbo')label[0]='両手を腰に寄せて胸を張る'
  if(row[0]==='approach')label[0]=(intent['role'+j]==='reply'?'迎えて':'足踏みしながら')+(hand||'右手')+'を振る'
  if(row[0]==='release')label[0]=(hand||'右手').slice(0,1)+'で'+({long:'長く',short:'短く'}[intent['hold'+j]]??'')+label[0]+(intent['recoil'+j]==='big'?'・反動でのけぞる':'')
  if(row[0]==='jump'&&hit)label[0]+=(intent['beats'+j]==='1'?'・空中で':'・最後の跳躍で')+pat
  if(row[0]==='jump')label[0]+=({left:'・左腕',right:'・右腕',down:'・腕を下ろす'}[intent['swing'+j]]??'')+({soft:'・柔らかく着地',stumble:'・着地でよろける',softEnd:'・最後だけ柔らかく着地',stumbleEnd:'・最後だけよろける'}[intent['landing'+j]]??'')
  return (speed.find(([k])=>k===intent['rate'+j])?.[1]??'')+
   (power.find(([k])=>k===intent['size'+j])?.[1]??'')+(intent['beats'+j]?intent['beats'+j]+'回':'')+(intent['look'+j]==='left'?'左へ':'')+label.join('＋')
 }).join('→')
}

export function makeRoutine(intent){
 const rows=validateRoutine(intent)
 const clip=makeExercise({motion:'stretch'})
 delete clip.idle.exercise
 let duration=0
 clip.id='routine'
 clip.title=routineText(intent)
 clip.idle.routine=rows.map((row,i)=>{
  const j=i+1,start=duration,rate=intent['rate'+j],size=intent['size'+j],beats=Number(intent['beats'+j]??2)
  if(row[0]==='invert'||row[0]==='gravity'){
   const step=row[0]==='gravity'?gravityTiming(intent,j,start):invertTiming(intent,j,start)
   duration+=step.length
   return step
  }
  if(row[0]==='balance'||musicMoves.includes(row[0])){
   const step=row[0]==='balance'?balanceTiming(intent,j,start):musicTiming(intent,j,row[0],start)
   duration+=step.length
   return step
  }
  if(row[0]==='dance'&&waltzMode(intent['role'+j])){
   const step=waltzTiming(intent,j,start)
   duration+=step.length
   return step
  }
  if(row[0]==='hero'||row[0]==='kneel'){
   const timing=heroTiming(intent,j,row[0])
   duration+=timing.length
   const step={row,start,...timing}
   if(typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__)step.hero.teacher=true
   return step
  }
  const impact=impactHand(intent,rows,i)
  if(encounterMoves.includes(row[0])){
   const timing=encounterTiming(row[0],intent,j)
   duration+=timing.length
   return {row,start,...timing}
  }
  if(row[0]==='nuance'||pulseMoves.includes(row[0])){
   const timing=row[0]==='nuance'?nuanceTiming(intent,j,rows[i+1]?.[0]==='nuance'):pulseTiming(row[0],intent,j)
   duration+=timing.length
   return {row,start,...timing}
  }
  if(strideMoves.includes(row[0])||stringMoves.includes(row[0])){
   const timing=strideMoves.includes(row[0])?strideTiming(row[0],intent,j):stringTiming(row[0],intent,j)
   duration+=timing.length
   return {row,start,...timing}
  }
  if(row[0]==='receive'){
   const timing=receiveTiming(intent,j)
   duration+=timing.length
   return {row,start,...timing}
  }
  const aerial=courtTiming(row[0],intent,j)??aerialTiming(row[0],{rate,size,beats:intent['beats'+j],turns:intent['turns'+j],flip:intent['flip'+j],
   landing:intent['landing'+j],hand:intent['hand'+j],look:intent['look'+j],hold:intent['hold'+j],spin:intent['spin'+j],signal:intent['signal'+j],recoil:intent['recoil'+j],impact,meet:intent['meet'+j]})
  if(aerial){
   duration+=aerial.length
   const step={row,start,...aerial,beats:aerial.air.segments.length}
   if(typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__)step.teacher=true
   return step
  }
  const {length:custom,peak,delay}=characterTiming(row[0],rate,beats)??mimeTiming(row[0],rate,beats)??reactionTiming(row,rate,beats)??actingTiming(row,rate,intent['hold'+j])??motionTiming(row,rate,beats)
  const normal=custom??((rate==='fast'?2:rate==='slow'?3.6:2.8)+(beats===3?.6:0))
  const flinch=flinchTiming(rows[i-1]?.[0]==='receive'||intent['recoil'+i],row,rows[i+1],normal)
  const side=intent['look'+i]??intent['hand'+i]
  const length=flinch?.length??normal
  duration+=length
  const teacher=(mimeMoves.includes(row[0])||characterMoves.includes(row[0])||floorMoves.includes(row[0])||impact)&&typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__
  const step={row,start,length,beats,peak,delay,...flinch&&{flinch:side==='left'?1:-1,peak:flinch.peak},...(teacher&&{teacher:true}),meet:intent['meet'+j],role:intent['role'+j],recoil:intent['recoil'+j],
   landing:intent['landing'+j],swing:intent['swing'+j],adjusted:!!(impact||rate||intent['swing'+j]&&intent['swing'+j]!=='both'||intent['landing'+j]&&intent['landing'+j]!=='normal'),look:intent['look'+j]??'right',hand:intent['hand'+j]??'right',power:size==='strong'?1:size==='soft'?.56:.8}
  // An overhead bump has an authored, closer guard to set up the
  // following pat. A ball coming from the front needs a wider guard.
  if(row[0]==='shock'&&rows[i+1]?.[0]==='bonk')step.overhead=true
  if(impact){
   step.bump=jumpBump(step,impact)
   step.peak=step.bump.air.segments[0].hit/length
  }
  return step
 })
 const kneeling=s=>['collapse','dogeza'].includes(s.row[0])
 for(let i=1;i<clip.idle.routine.length;i++){
  const a=clip.idle.routine[i-1],b=clip.idle.routine[i]
  if(kneeling(a)&&kneeling(b))a.toKnees=b.fromKnees=true
 }
 if(rows.some(row=>row[0]==='balance'))duration=connectBalance(clip.idle.routine)
 if(rows.some((_,i)=>intent['sync'+(i+1)]==='touch'))duration=connectApplause(clip.idle.routine,intent)
 if(rows.some(row=>row[0]==='plop'))duration=connectFalls(clip.idle.routine)
 if(rows.some((_,i)=>intent['impact'+(i+1)]==='linked'))duration=connectImpacts(clip.idle.routine,intent)
 // After a skip or a sky run the hands hang just outside the hips.
 // Use the same rest position on both sides of an ordinary gesture.
 // Fitted wrist tracks for an unedited stance would undo this change.
 if(rows.some(row=>encounterMoves.includes(row[0])||row[0]==='nuance'||strideMoves.includes(row[0])||pulseMoves.includes(row[0]))){
  const steps=clip.idle.routine
  linkNuances(steps)
  for(const step of steps)if(!step.flinch&&!step.bump&&!step.waltz&&!step.row.includes('plop')&&step.row.every(key=>
   groups[0].includes(key)||groups[1].includes(key)||groups[2].includes(key)||floorMoves.includes(key))){
   step.strideRest=true
   step.adjusted=true
  }
  // Only join different rest poses. The independent loops keep their
  // authored stance throughout when played or repeated on their own.
  for(const [i,step] of steps.entries())if(step.pulse){
   step.pulse.joinIn=!steps.at(i-1).pulse
   step.pulse.joinOut=!steps[(i+1)%steps.length].pulse
  }
  const wide=s=>s.encounter||s.nuance||s.pulse||s.strides||s.strideRest
  for(const [i,step] of steps.entries())if(!wide(step)){
   if(wide(steps.at(i-1)))step.wideIn=true
   if(wide(steps[(i+1)%steps.length]))step.wideOut=true
  }
 }
 clip.idle.duration=Math.round(duration*60)/60
 return clip
}

// Every layer shares one support frame. The quintic envelope returns both
// velocity and acceleration to zero at unlinked boundaries and the seam.
function fade(x){
 const t=Math.min(1,Math.max(0,x))
 return t*t*t*(10+t*(-15+6*t))
}
// A neighbouring specialist clip has its own solve and wrist tracks.
// Bring just its arms to the same rest at the cut. Follow the trunk
// after initial contact without changing the beat or foot tracks.
function matchRest(frame,info,step,t){
 const edge=Math.min(step.wideIn?t:Infinity,step.wideOut?step.length-t:Infinity)
 const span=.325
 if(edge>=span)return frame
 const rest=structuredClone(frame)
 const follow=fade(edge/.108)
 rest.pelvis={offset:[0,-.042,-.022].map((v,i)=>v+(frame.pelvis.offset[i]-v)*follow),
  rot:frame.pelvis.rot.map(v=>v*follow)}
 rest.torso.rot=frame.torso.rot.map(v=>v*follow)
 const wide={...info,strideRest:true}
 for(const [side,d] of [['left',1],['right',-1]])arm(rest,wide,side,d,16,8,23,0)
 const ease=fade(edge/span)
 const {hands,elbows,clavicles}=lerpFrame(rest,frame,ease)
 for(const s of ['left','right']){
  const target=frame.hands[s].atHead
  if(target)hands[s].atHead={...target,mix:ease*target.mix}
 }
 return {...frame,hands,elbows,clavicles}
}
export function sampleRoutine(steps,base,w,info){
 const step=steps.find(s=>w.time<s.start+s.length)??steps.at(-1)
 const frame=readStep(steps,base,w,info,step)
 return step.wideIn||step.wideOut?matchRest(frame,info,step,w.time-step.start):frame
}
function readStep(steps,base,w,info,step){
 if(step.strideRest)info={...info,strideRest:true}
 const joined=transitionFrame(steps,base,w,info,sampleStep)
 if(joined)return joined
 const pos=steps.indexOf(step)
 if(step.strings||steps[pos-1]?.strings){
  const fall=stringFall(steps,pos,base,w,info,sampleStep)
  if(fall)return fall
 }
 const flinch=step.flinch?pos:steps[pos+1]?.flinch?pos+1:steps[pos-1]?.flinch?pos-1:-1
 if(flinch>0){
  const frame=throughFlinch(steps,flinch,base,w,info,sampleStep)
  if(frame)return frame
 }
 if(step.applause||step.afterJump){
  const i=steps.indexOf(step)-(step.afterJump?1:0)
  return sampleApplause(steps[i],steps[i+1],base,w,info,sampleStep)
 }
 if(step.fallTo!=null)step=steps[step.fallTo]
 if(step.arrival)step=readLanding(steps,step,base,w,info,sampleStep)
 return sampleStep(step,base,w,info,(w.time-step.start)/step.length)
}
function sampleStep(step,base,w,info,u,controls){
 if(step.jumpLength){
  u*=step.length/step.jumpLength
  step={...step,length:step.jumpLength,adjusted:true}
 }
 if(step.play)return sampleStep(step.play.original,base,w,info,linkedPhase(step.play,w.time))
 const {row,hand,beats,power}=step,has=k=>row.includes(k)
 const weight=fade(Math.min(u,1-u)/.36)
 const p=weight*power,a=2*Math.PI*(u-.5),beat=a*beats
 const frame=structuredClone(base)
 if(step.gravity)return {...sampleGravity(frame,info,step,u*step.length,controls),weight:1,phase:'invert',layers:w}
 if(step.invert)return {...sampleInvert(frame,info,step,u*step.length),weight:1,phase:'invert',layers:w}
 if(step.balance)return sampleBalance(step,base,w,info,u,sampleStep)
 if(step.music)return {...sampleMusic(frame,info,step,u),weight:1,phase:'idle',layers:w}
 if(step.waltz)return {...sampleWaltz(frame,info,step,u*step.length),weight:1,phase:'idle',layers:w}
 if(step.encounter)return {...sampleEncounter(frame,info,step,u*step.length),weight:1,phase:row[0],layers:w}
 if(step.nuance)return {...sampleNuance(frame,info,step,u*step.length),weight:1,phase:row[0],layers:w}
 if(step.pulse)return {...samplePulse(frame,info,step,u),weight:1,phase:row[0],layers:w}
 if(step.strides)return {...sampleStride(frame,info,step,u),weight:1,phase:row[0],layers:w}
 if(step.strings)return {...sampleStrings(frame,info,step,u),weight:1,phase:row[0],layers:w}
 if(step.incoming)return {...sampleReceive(frame,info,step,u),weight:1,phase:'receive',layers:w}
 if(step.hero)return {...sampleHero(frame,info,step,u*step.length),weight:1,phase:'hero',layers:w}
 if(characterMoves.includes(row[0]))return {...sampleCharacter(frame,info,step,u),weight:1,phase:row[0],layers:w}
 if(mimeMoves.includes(row[0]))return {...sampleMime(frame,info,step,u),weight:1,phase:'idle',layers:w}
 if(reactionMoves.includes(row[0]))return {...sampleReaction(frame,info,step,u),weight:1,phase:'idle',layers:w}
 if(step.air)return {...sampleAerial(frame,info,step,u*step.length,controls),weight:1,phase:row[0],layers:w}
 const shift=has('sway')||has('dance')?p*Math.cos(beat):0
 const dip=has('dip')||has('dance')?power*Math.sin(Math.PI*u*beats)**2*fade(Math.min(u,1-u)/.12):0
 const bow=has('bow')?p:0
 frame.pelvis={offset:[.064*shift,-.042-.128*dip-.043*bow,-.022-.055*bow],rot:[-5*shift,9*bow+4*dip,0]}
 frame.torso.rot=[8*shift,43*bow+5*dip,-6*shift]
 frame.head.rot=[-4*shift,34*bow+(has('nod')?16*p*(.5+.5*Math.cos(2*a)):0),has('tilt')?(step.look==='left'?-17:17)*p:-2*shift]
 // Keep planted feet and arm layers. Borrow the timing of the Colab
 // tracks only for torso and gaze, with a smooth neutral seam.
 if(has('shock')||has('sad')){
  const y=predictMaster(has('shock')?'R33':'R34',Math.max(0,Math.min(1,u)))
  frame.torso.rot[1]+=p*y[7]*(has('shock')?1.45:1)
  frame.head.rot[1]+=p*y[10]
 }
 const akimbo=has('proud')&&step.role==='akimbo'
 if(akimbo){
  frame.torso.rot[0]-=6*p
  frame.torso.rot[2]+=3*p
  frame.head.rot[1]-=8*p
  frame.head.rot[0]+=9*p
  frame.head.rot[2]-=7*p
 }
 if(has('proud')){
  frame.torso.rot[1]-=12*p
  frame.head.rot[1]-=9*p
  frame.head.rot[0]+=11*p
 }
 if(has('turn')){
  const side=step.look==='left'?-1:1
  frame.torso.rot[0]+=23*p*side
  frame.head.rot[0]+=47*p*side
  frame.head.rot[1]-=8*p
 }
 if(has('approach')||has('release')){
  act(frame,info,step,u)
  return {...frame,weight:1,phase:'idle',layers:w}
 }
 const accentLayer=row.some(x=>activeMoves.includes(x))
 const style=followTrack(step,frame,u,weight)
 if(accentLayer)accent(frame,info,step,u,controls)
 if(!accentLayer||row.some(k=>groups[0].includes(k)))for(const [s,d] of [['left',1],['right',-1]]){
  const active=hand===s||hand==='both'
  let angle=16,plane=8,flex=23,roll=0
  if(has('wave')&&active){
   angle+=weight*(49+12*power+12*power*Math.sin(3*a))
   plane+=weight*29
   flex+=weight*(86+7*power*Math.sin(3*a))
   roll=weight*25
  }else if(has('scratch')&&active){
   // Brush the temple with the fingertips. Counter the elbow bend
   // at the shoulder so the stroke follows the hair instead of the skull.
   const brush=Math.cos(6*a)
   const stroke=p*2.25*brush
   angle+=weight*66-1.6*stroke
   plane-=weight*10
   flex+=weight*105+stroke
   roll=-weight*70-p*brush
   frame.head.rot[1]+=weight*10
   frame.head.rot[0]-=d*weight*2
   frame.head.rot[2]-=d*weight*3
   for(const [k,curl] of Object.entries({thumb:24,index:71+brush*13,middle:71+brush*10,ring:109,little:131})){
    const finger=frame.fingers[s][k]
    finger.curl+=weight*(curl-finger.curl)
   }
  }else if(has('cheer'))angle+=weight*(92+50*power)
  else if(has('open')&&has('proud')){
   angle+=weight*(24+33*power+6*d)
   plane+=weight*18
   flex+=weight*15
  }else if(has('open'))angle+=weight*(37+43*power)
  else if(has('reach')&&active){
   angle+=weight*(34+36*power)
   plane+=weight*60
   flex+=weight*10
  }else if(has('shock')&&!row.some(k=>groups[0].includes(k))){
   if(step.overhead){angle+=46*p;plane+=22*p;flex+=88*p}
   else{angle+=50*p;plane+=17*p;flex+=70*p}
  }else if(has('proud')&&!row.some(k=>groups[0].includes(k))){
   angle+=21*p;flex+=32*p
  }else if(has('dance'))angle+=p*26+12*d*shift
  if(has('wild'))flex+=19*p
  if(style)[angle,plane,flex]=armTrack(style,row,active,d,angle,plane,flex,step.overhead)
  let up=active&&(has('wave')||has('scratch'))?weight:0,shrug=0
  if(step.flinch)[angle,plane,flex,roll,up,shrug]=guardArm(step,d,u,angle,plane,flex)
  let fold
  if(akimbo){
   const [spread,back,crook,x,y,z,twist]=[57+7*power,-7,94+5*power,-.49,-.9,.89,17]
   angle+=(spread-angle)*weight
   plane+=(back-plane)*weight
   flex+=(crook-flex)*weight
   roll+=twist*weight
   fold=[x,y,z,weight]
  }
  if(controls)controls[s]=[angle,plane,flex,roll,1.5,0,up]
  else arm(frame,info,s,d,angle,plane,flex,roll,1.5,0,up,shrug,fold)
 }
 if(controls)return frame
 if(floorMoves.includes(row[0]))return {...fittedWrists(floorPose(frame,info,step,u),step,u),weight:1,phase:row[0],layers:w}
 return {...fittedWrists(frame,step,u),weight:1,phase:'idle',layers:w}
}
