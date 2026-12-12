// Shared by the text grammar, the editor and MCP. A missing key uses the
// default. Keep explicit defaults (including zero) intact on a round trip.
const axis=key=>({key,label:key==='sway'?'左右':'上下',min:0,max:100,step:1,defaultValue:0})
const arm=key=>({
 key,label:key==='leftArm'?'左腕':'右腕',defaultValue:'auto',
 options:[{value:'auto',label:'連動'},{value:'up',label:'上'},{value:'open',label:'横'},
  {value:'front',label:'前'},{value:'down',label:'下'}]
})
export const composeFields=[
 axis('sway'),axis('dip'),
 {key:'bpm',label:'テンポ',min:75,max:150,step:1,defaultValue:108},
 arm('leftArm'),arm('rightArm'),
 {key:'turn',label:'顔',defaultValue:0,options:[
  {value:-1,label:'右'},{value:0,label:'正面'},{value:1,label:'左'}
 ]},
 {key:'style',label:'動き方',defaultValue:'groove',options:[
  {value:'groove',label:'リズム'},{value:'wave',label:'波'},
  {value:'robot',label:'ロボット'},{value:'circle',label:'円'}
 ]}
]

export function validSetting(field,value){
 return field.options?field.options.some(o=>o.value===value):
  Number.isInteger(value)&&value>=field.min&&value<=field.max
}

export function checkComposedIntent(intent){
 for(const [key,value] of Object.entries(intent)){
  if(key==='motion')continue
  const field=composeFields.find(f=>f.key===key)
  if(!field||!validSetting(field,value))throw Error('合成の設定を確認してください　'+key)
 }
}

export function describeComposition(intent){
 checkComposedIntent(intent)
 const parts=['合成']
 for(const field of composeFields){
  if(!Object.hasOwn(intent,field.key))continue
  const value=intent[field.key]
  parts.push(field.label+(field.options?field.options.find(o=>o.value===value).label:value))
 }
 return parts.join(' ')
}

export function parseComposition(text){
 const intent={motion:'compose'}
 let rest=text.slice('合成'.length).trim()
 while(rest){
  const field=composeFields.find(f=>rest.startsWith(f.label))
  if(!field||field.key in intent)throw Error('合成の指定が重複または不明です')
  rest=rest.slice(field.label.length).trimStart()
  if(field.options){
   const option=field.options.find(o=>rest.startsWith(o.label))
   if(!option)throw Error(field.label+'の向きを確認してください')
   intent[field.key]=option.value
   rest=rest.slice(option.label.length)
  }else{
   const number=rest.match(/^(?:0|[1-9]\d*)/)?.[0]
   if(!number||!validSetting(field,Number(number)))throw Error(field.label+'は'+field.min+'〜'+field.max+'の整数です')
   intent[field.key]=Number(number)
   rest=rest.slice(number.length)
  }
  rest=rest.trimStart()
 }
 return intent
}
