import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js'
import {z} from 'zod'
import {names,describe,encodeDraft} from '../../service/draft.mjs'
import {adjustmentFields,applyChanges} from '../../service/controls.mjs'
import {createLearner} from '../../service/learner.mjs'
import {readRequest} from '../../service/request.mjs'
import {makeMotion} from '../../src/authoring/motion-intent.mjs'
import {actions} from '../../src/authoring/routine.mjs'
import {reviewLoop} from '../../src/authoring/review-loop.mjs'

const origin=new URL(process.env.MOTION_NOTE_URL||'http://127.0.0.1:5234/')
if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password||origin.search||origin.hash){
 throw Error('Set MOTION_NOTE_URL to the Motion Note page URL')
}

// Use the web editor's controls for the wire vocabulary. The exact set of
// available fields depends on the draft and is checked again by the editor.
const settings={},patch={}
for(const motion of Object.keys(names)){
 for(const {key,label,options,min,max} of adjustmentFields({motion})){
  const field=(options?z.literal(options.map(o=>o.value).filter(v=>v!==null)):
   z.number().int().min(min).max(max)).describe(label)
  settings[key]=field.optional()
  patch[key]=field.nullable().optional()
 }
}
settings.plan=z.string().max(80).optional()
// Derive the union for the wire schema. The web controls still validate
// each value against its actual row before previewing or applying a patch.
const optionsByKey=new Map()
for(const plan of Object.keys(actions)){
 for(const {key,options} of adjustmentFields({motion:'routine',plan})){
  const base=key.slice(0,-1)
  if(!optionsByKey.has(base))optionsByKey.set(base,new Set())
  for(const {value} of options)if(value!==null)optionsByKey.get(base).add(value)
 }
}
for(let i=1;i<=6;i++)for(const [key,values] of optionsByKey){
 const option=z.enum([...values])
 settings[key+i]=option.optional()
 patch[key+i]=option.nullable().optional()
}
const draftSchema=z.strictObject({motion:z.enum(Object.keys(names)),...settings})
const server=new McpServer({name:'motion-note',version:'0.5.0'})
const learner=createLearner()
function tool(name,title,description,inputSchema,run){
 server.registerTool(name,{title,description,inputSchema,
  annotations:{readOnlyHint:true,openWorldHint:false}
 },async args=>{
  try{return {content:[{type:'text',text:JSON.stringify(run(args))}]}}
  catch(e){return {isError:true,content:[{type:'text',text:e.message}]}}
 })
}

function preview(draft){
 const clip=makeMotion(draft)
 const {out,failed}=reviewLoop(clip)
 const issues=[...new Set(Object.values(out.bodies).flatMap(body=>
  body.verdicts.filter(v=>['warn','fail'].includes(v.status)).map(v=>v.metric)))]
 if(failed)throw Error('品質検査で要修正　'+issues.join('、'))
 if(draft.motion==='walk')issues.push('2 m/s固定時に体格で足滑りあり')
 return {motion:describe(draft),seconds:clip.idle.duration,issues,
  preview:new URL(encodeDraft(draft),origin).href,draft}
}

tool('motion_options','対応する動作と調整項目を調べる',
 '空の引数で動作一覧。motion または前回の draft を渡すと、選択肢または数値範囲と既定値を返す。compose は左右・上下・テンポ・左右の腕・顔の向き・動き方を個別指定。style は上体と auto の腕に適用。未知の動作や否定を別の動作に置き換えない。',
 draftSchema.partial({motion:true}),draft=>{
  if(!Object.keys(draft).length)return {motions:names}
  if(draft.motion!=='routine'||Object.keys(draft).length>1)describe(draft)
  return {draft,fields:adjustmentFields(draft)}
 })

tool('motion_suggest','日本語から動作と調整値を提案',
 '日本語80文字以内で指定。routineは通常3場面、全身動作を含む場合は最大6場面。場面ごとの調整はmotion_optionsで確認。左右は本人基準。利用者に候補を示して確認後、draft を motion_preview または motion_adjust に渡す。見送り時は別の動作に置き換えない。',
 z.strictObject({text:z.string().max(80).trim().min(1)}),({text})=>{
  const {intent,source,error}=readRequest(text,undefined,learner)
  if(!intent)throw Error(error)
  return {motion:describe(intent),draft:intent,source,requiresConfirmation:true}
 })

tool('motion_preview','Motion Note でVRMA候補を確認',
 '動作を検査し、Webで開くリンクと修正用の draft を返す。walk はしゃがみ歩き、bounce は屈伸。ダンス・縦横の揺れ・体操・大玉上げ・両手の押し出し・連弾・雲乗りは振り幅と速さを指定できる。空中スピン、宙返り、浮遊、二段ジャンプなどは前後の動作とつなげられる。玉や雲、光の演出は含まない。対応項目は motion_options で確認。保存は利用者がWebで行う。',
 draftSchema,preview)

tool('motion_adjust','設定を部分修正して再検査',
 '前回の draft と変更する項目だけを changes に指定。null は既定に戻す。屈伸を1回にするとリズム指定を解除。動作の切り替えは motion_preview を使う。',
 z.strictObject({draft:draftSchema,changes:z.strictObject(patch)}),({draft,changes})=>{
  describe(draft)
  if(!Object.keys(changes).length)throw Error('変更する項目を指定してください')
  const next=applyChanges(draft,changes)
  const diff={...changes}
  for(const key of Object.keys(draft))if(!(key in next))diff[key]=null
  return {...preview(next),changes:diff}
 })

await server.connect(new StdioServerTransport())
