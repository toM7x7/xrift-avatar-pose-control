import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {decodeDraft} from '../../service/draft.mjs'

test('stdio exposes one optional preview tool and returns a validated web link',async t=>{
 const client=new Client({name:'motion-note-test',version:'1'})
 const transport=new StdioClientTransport({command:process.execPath,
  args:[fileURLToPath(new URL('./server.mjs',import.meta.url))],
  env:{MOTION_NOTE_URL:'http://127.0.0.1:5234/'}})
 await client.connect(transport)
 t.after(()=>client.close())
 assert.deepEqual((await client.listTools()).tools.map(tool=>tool.name),['motion_preview'])
 const call=args=>client.callTool({name:'motion_preview',arguments:args})
 const result=await call({motion:'bounce',pace:'slow',count:3})
 const {preview,seconds}=JSON.parse(result.content[0].text)
 assert.equal(seconds,2.25)
 assert.equal(new URL(preview).origin,'http://127.0.0.1:5234')
 assert.equal(decodeDraft(new URL(preview).hash),'ゆっくり3回屈伸')
 for(const invalid of [{motion:'walk',count:3},{motion:'bounce',count:100},{motion:'crouch',url:'invalid'}]){
  assert.equal((await call(invalid)).isError,true)
 }
})
