import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js'
import {z} from 'zod'
import {describe,encodeDraft} from '../../service/draft.mjs'
import {makeMotion} from '../../src/authoring/motion-intent.mjs'
import {reviewLoop} from '../../src/authoring/review-loop.mjs'

const origin=new URL(process.env.MOTION_NOTE_URL||'http://127.0.0.1:5234/')
if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password||origin.search||origin.hash){
 throw Error('Set MOTION_NOTE_URL to the Motion Note page URL')
}
const server=new McpServer({name:'motion-note',version:'0.1.0'})
server.registerTool('motion_preview',{
 title:'Motion Note でVRMA候補を確認',
 description:'立ち待機、しゃがみ待機、しゃがみ歩き、屈伸のいずれかを検査し、Webで開くリンクを返す。修正は全設定を再送。利用者が画面で確認・保存する。未対応の動作や否定を別の動作に置き換えない。',
 inputSchema:z.strictObject({
  motion:z.enum(['standing','crouch','walk','bounce']).describe('walk はしゃがみ歩き、bounce は屈伸'),
  count:z.number().int().min(1).max(8).optional().describe('屈伸のみ、既定2回'),
  pace:z.enum(['slow','fast']).optional().describe('屈伸のみ'),
  depth:z.enum(['high','low']).optional().describe('しゃがみ・屈伸のみ。high は浅め、low は深め'),
  arms:z.literal('open').optional().describe('腕を広げる')
 }),
 annotations:{readOnlyHint:true,openWorldHint:false}
},async intent=>{
 try{
  const clip=makeMotion(intent)
  const {out,failed}=reviewLoop(clip)
  const issues=[...new Set(Object.values(out.bodies).flatMap(body=>
   body.verdicts.filter(v=>['warn','fail'].includes(v.status)).map(v=>v.metric)))]
  if(failed)throw Error('品質検査で要修正　'+issues.join('、'))
  if(intent.motion==='walk')issues.push('2 m/s固定時に体格で足滑りあり')
  const result={motion:describe(intent),seconds:clip.idle.duration,issues,
   preview:new URL(encodeDraft(intent),origin).href}
  return {content:[{type:'text',text:JSON.stringify(result)}]}
 }catch(e){return {isError:true,content:[{type:'text',text:e.message}]}}
})
await server.connect(new StdioServerTransport())
