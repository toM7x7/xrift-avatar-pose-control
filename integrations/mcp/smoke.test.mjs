import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {decodeDraft,describe,names} from '../../service/draft.mjs'
import {adjustmentFields} from '../../service/controls.mjs'

const client=new Client({name:'motion-note-test',version:'1'})
const url='http://127.0.0.1:5228/service/'
before(async()=>{
 const transport=new StdioClientTransport({command:process.execPath,
  args:[fileURLToPath(new URL('./server.mjs',import.meta.url))],
  env:{MOTION_NOTE_URL:url}})
 await client.connect(transport)
})
after(()=>client.close())

const call=(name,args)=>client.callTool({name,arguments:args})
async function read(name,args){
 const result=await call(name,args)
 assert.ok(!result.isError,result.content[0].text)
 return JSON.parse(result.content[0].text)
}

test('stdio lists only the supported tools and mirrors the applicable web controls',async()=>{
 const {tools}=await client.listTools()
 assert.deepEqual(tools.map(tool=>tool.name).sort(),['motion_adjust','motion_options','motion_preview','motion_suggest'])
 assert.deepEqual((await read('motion_options',{})).motions,names)
 for(const draft of [...Object.keys(names).map(motion=>({motion})),{motion:'bounce',count:1}]){
  const {fields}=await read('motion_options',draft)
  assert.deepEqual(fields,adjustmentFields(draft))
 }
})

test('a Japanese suggestion returns only a candidate reusable after confirmation',async()=>{
 const result=await read('motion_suggest',{text:'腕を横に広げて、のんびり浅めに3回スクワット'})
 const draft={motion:'bounce',arms:'open',pace:'slow',count:3,depth:'high'}
 assert.deepEqual(result.draft,draft)
 assert.equal(result.requiresConfirmation,true)
 assert.equal(result.motion,describe(draft))
 assert.ok(!('preview' in result))
 const preview=await read('motion_preview',result.draft)
 assert.equal(decodeDraft(new URL(preview.preview).hash),result.motion)
 const adjusted=await read('motion_adjust',{draft:result.draft,changes:{count:2}})
 assert.deepEqual(adjusted.draft,{...draft,count:2})
})

test('original preview returns the existing label, duration and web URL plus a reusable draft',async()=>{
 const intent={motion:'bounce',pace:'slow',count:3}
 const result=await read('motion_preview',intent)
 assert.equal(result.seconds,2.25)
 assert.equal(result.preview.split('#')[0],url)
 assert.equal(result.motion,'ゆっくり3回屈伸')
 assert.equal(decodeDraft(new URL(result.preview).hash),result.motion)
 assert.deepEqual(result.draft,intent)
})

test('partial edits preserve other settings, reset defaults and disclose an implicit rhythm reset',async()=>{
 const draft={motion:'bounce',count:3,pace:'slow',rhythm:'accent'}
 const changed=await read('motion_adjust',{draft,changes:{count:1,depth:'high'}})
 assert.deepEqual(changed.draft,{motion:'bounce',pace:'slow',count:1,depth:'high'})
 assert.deepEqual(changed.changes,{count:1,depth:'high',rhythm:null})
 assert.equal(changed.seconds,.75)
 const reset=await read('motion_adjust',{draft:changed.draft,changes:{count:null,pace:null,rhythm:'even'}})
 assert.deepEqual(reset.draft,{motion:'bounce',depth:'high',rhythm:'even'})
 assert.equal(decodeDraft(new URL(reset.preview).hash),describe(reset.draft))
})

test('the new breathing and foot lift controls reach the preview and walking retains its warning',async()=>{
 for(const draft of [{motion:'standing',breath:'subtle'},{motion:'walk',lift:'high'}]){
  const result=await read('motion_preview',draft)
  assert.equal(decodeDraft(new URL(result.preview).hash),describe(draft))
  if(draft.motion==='walk')assert.ok(result.issues.some(issue=>issue.includes('2 m/s')))
 }
})

test('social commands preserve their own controls from Japanese to the Web preview',async()=>{
 for(const [text,intent] of [
  ['左手をゆっくり振って',{motion:'wave',side:'left',pace:'slow'}],
  ['深くお辞儀',{motion:'bow',depth:'low'}],
  ['右手で高めに案内',{motion:'present',side:'right',height:'high'}],
  ['狭めに両腕を広げて迎える',{motion:'welcome',width:'narrow'}],
  ['大きくバンザイ',{motion:'cheer',width:'wide'}]
 ]){
  const {draft,source}=await read('motion_suggest',{text})
  assert.deepEqual(draft,intent)
  assert.equal(source,'direct')
  const {preview}=await read('motion_preview',draft)
  assert.equal(decodeDraft(new URL(preview).hash),describe(intent))
 }
 const draft={motion:'present',height:'high',side:'left'}
 assert.deepEqual((await read('motion_adjust',{draft,changes:{side:'right',height:null}})).draft,
  {motion:'present',side:'right'})
})

test('dynamic motions preserve direction, amplitude and pace independently',async()=>{
 for(const [text,intent] of [
  ['激しく上下左右に踊って',{motion:'dance',intensity:'strong'}],
  ['腕を広げて速く上下に揺れて',{motion:'vertical',arms:'open',pace:'fast'}],
  ['ゆっくり小さく左右に揺れて',{motion:'lateral',pace:'slow',intensity:'soft'}],
  ['頭に余裕をもって深くゆっくり土下座',{motion:'dogeza',depth:'low',pace:'slow',headroom:'extra'}]
 ]){
  const {draft}=await read('motion_suggest',{text})
  assert.deepEqual(draft,intent)
  const result=await read('motion_preview',draft)
  assert.equal(decodeDraft(new URL(result.preview).hash),describe(intent))
 }
 const draft={motion:'lateral',intensity:'strong',pace:'slow'}
 const adjusted=await read('motion_adjust',{draft,changes:{pace:'fast'}})
 assert.deepEqual(adjusted.draft,{...draft,pace:'fast'})
 const kneel={motion:'dogeza',depth:'low',pace:'slow'}
 const standard=await read('motion_adjust',{draft:{...kneel,headroom:'extra'},changes:{headroom:null}})
 assert.deepEqual(standard.draft,kneel)
})

test('exercise gestures expose amplitude and speed, with a starting hand for alternation',async()=>{
 for(const [text,motion] of [
  ['ゆっくり背伸び','stretch'],['ゆっくり腕振り体操','swing'],['ゆっくり左右に脇腹を伸ばす','sidebend'],
  ['ゆっくり前屈','fold'],['ゆっくり両手で大きな玉を頭の上に持ち上げる','hoist'],
  ['ゆっくりかめははめ','push'],['ゆっくり連弾','alternate'],['ゆっくり筋斗雲','ride']
 ]){
  const {draft}=await read('motion_suggest',{text})
  assert.deepEqual(draft,{motion,pace:'slow'})
  assert.deepEqual((await read('motion_options',draft)).fields.map(f=>f.key),motion==='alternate'?['intensity','pace','side']:['intensity','pace'])
  const updated=await read('motion_adjust',{draft,changes:{intensity:'soft'}})
  assert.deepEqual(updated.draft,{...draft,intensity:'soft'})
  assert.equal(decodeDraft(new URL(updated.preview).hash),describe(updated.draft))
 }
})

test('composition in MCP round-trips asymmetric arms and precise numeric settings',async()=>{
 const draft={motion:'compose',sway:70,dip:25,bpm:110,leftArm:'front',rightArm:'up',turn:1}
 const suggestion=await read('motion_suggest',{text:'合成 左右70 上下25 テンポ110 左腕前 右腕上 顔左'})
 assert.deepEqual(suggestion.draft,draft)
 const changed=await read('motion_adjust',{draft,changes:{turn:-1,dip:0,bpm:113,rightArm:null}})
 const expected={motion:'compose',sway:70,dip:0,bpm:113,leftArm:'front',turn:-1}
 assert.deepEqual(changed.draft,expected)
 assert.equal(decodeDraft(new URL(changed.preview).hash),describe(expected))
 assert.ok(Math.abs(changed.seconds-240/113)<1e-8)
})

test('Japanese trajectories in MCP keep the selected arms when changing the style',async()=>{
 const {draft}=await read('motion_suggest',{text:'右手を上げたまま、左腕で円を描いて、腰を左右に揺らして'})
 assert.equal(draft.style,'circle')
 assert.equal(draft.leftArm,'auto')
 assert.equal(draft.rightArm,'up')
 const changed=await read('motion_adjust',{draft,changes:{style:'wave'}})
 assert.deepEqual(changed.draft,{...draft,style:'wave'})
 assert.equal(decodeDraft(new URL(changed.preview).hash),describe(changed.draft))
})

test('unknown names and extra, incompatible or out-of-range controls return errors, without links',async()=>{
 const draft={motion:'standing'}
 const invalid=[
  ['motion_suggest',{text:'  '}],['motion_suggest',{text:'あ'.repeat(81)}],['motion_suggest',{text:'屈伸',count:2}],
  ['motion_suggest',{text:'しゃがみはやめて'}],['motion_suggest',{text:'100回屈伸'}],
  ['motion_options',{motion:'jump'}],['motion_options',{pace:'fast'}],['motion_options',{motion:'walk',count:2}],
  ['motion_options',{motion:'wave',height:'high'}],['motion_preview',{motion:'cheer',side:'left'}],
  ['motion_options',{motion:'dogeza',intensity:'strong'}],['motion_preview',{motion:'dance',depth:'high'}],
  ['motion_options',{motion:'dance',headroom:'extra'}],['motion_preview',{motion:'dogeza',headroom:'more'}],
  ['motion_preview',{motion:'sidebend',arms:'open'}],['motion_suggest',{text:'右手で大玉を掲げて'}],
  ['motion_preview',{motion:'compose',sway:-1}],['motion_preview',{motion:'compose',bpm:151}],
  ['motion_preview',{motion:'compose',dip:1.5}],['motion_preview',{motion:'compose',turn:2}],
  ['motion_adjust',{draft:{motion:'compose'},changes:{leftArm:'wrong'}}],
  ['motion_adjust',{draft:{motion:'compose'},changes:{style:'wrong'}}],
  ['motion_preview',{motion:'wave',style:'robot'}],
  ['motion_suggest',{text:'片足で歩きながら宙返り'}],['motion_suggest',{text:'バンザイはしないで'}],
  ['motion_adjust',{draft:{motion:'bow'},changes:{width:'wide'}}],
  ['motion_preview',{motion:'walk',count:3}],['motion_preview',{motion:'bounce',count:100}],
  ['motion_preview',{motion:'crouch',url:'invalid'}],['motion_preview',{motion:'bounce',count:1,rhythm:'even'}],
  ['motion_adjust',{draft,changes:{}}],['motion_adjust',{draft,changes:{count:null}}],
  ['motion_adjust',{draft,changes:{motion:'walk'}}],['motion_adjust',{draft,changes:{breath:'giant'}}],
  ['motion_adjust',{draft:{...draft,depth:'low'},changes:{depth:null}}],
  ['motion_adjust',{draft:{motion:'bounce'},changes:{count:1,rhythm:'accent'}}]
 ]
 for(const [name,args] of invalid){
  const result=await call(name,args)
  assert.equal(result.isError,true,JSON.stringify(args))
  assert.ok(!result.content[0].text.includes(url))
 }
 // Two movements written in order are both performed.
 const both=await call('motion_suggest',{text:'屈伸の後でジャンプ'})
 assert.ok(!both.isError)
 assert.match(both.content[0].text,/dip-jump/)
})
test('routine scenes share browser controls and a reusable link',async()=>{
 const {draft}=await read('motion_suggest',{text:'両手を振りながら屈伸して、最後にお辞儀'})
 assert.equal(draft.plan,'wave.dip-bow')
 assert.deepEqual((await read('motion_options',draft)).fields,adjustmentFields(draft))
 const result=await read('motion_adjust',{draft,changes:{hand1:'left',size2:'strong'}})
 assert.equal(result.draft.hand1,'left')
 const preview=await read('motion_preview',result.draft)
 assert.equal(decodeDraft(new URL(preview.preview).hash),describe(result.draft))
})

test('an approaching wave already supported on the web is accepted over stdio',async()=>{
 const {draft}=await read('motion_suggest',{text:'歩きながら手を振って'})
 assert.deepEqual(draft,{motion:'routine',plan:'approach'})
})
test('aerial sequences survive suggestion, dynamic options, preview and targeted edits',async()=>{
 const {draft}=await read('motion_suggest',{text:'会釈→左に空中で一回転→後ろ宙→お辞儀'})
 assert.equal(draft.plan,'bow-airspin-flip-bow')
 assert.equal(draft.look2,'left')
 assert.equal(draft.flip3,'back')
 const {fields}=await read('motion_options',draft)
 assert.deepEqual(fields,adjustmentFields(draft))
 assert.ok(fields.some(f=>f.key==='turns2'))
 const revised=await read('motion_adjust',{draft,changes:{turns2:'2',landing3:'soft'}})
 assert.deepEqual(revised.draft,{...draft,turns2:'2',landing3:'soft'})
 const {preview}=await read('motion_preview',revised.draft)
 assert.equal(decodeDraft(new URL(preview).hash),describe(revised.draft))
 for(const changes of [{turns3:'2'},{landing3:'stumble'},{turns2:'4'},{hand2:'both'}]){
  assert.equal((await call('motion_adjust',{draft,changes})).isError,true)
 }
 const last={motion:'routine',plan:'tilt-proud-dance-levitate-boost-airspin',hold4:'long',hand5:'left',turns6:'2'}
 assert.deepEqual((await read('motion_options',last)).fields,adjustmentFields(last))
})

test('a hover gesture uses its own option, independent of spin and knee',async()=>{
 const {draft}=await read('motion_suggest',{text:'右膝を上げて左に2周しながら浮いて左手で挨拶'})
 assert.deepEqual(draft,{motion:'routine',plan:'levitate',hand1:'right',spin1:'left2',signal1:'left'})
 const {fields}=await read('motion_options',draft)
 assert.deepEqual(fields,adjustmentFields(draft))
 assert.equal(fields.find(f=>f.key==='signal1').options.length,9)
 for(const signal1 of ['shieldLeft','shieldRight','flap']){
  const edit=await read('motion_adjust',{draft,changes:{signal1}})
  assert.deepEqual(edit.draft,{...draft,signal1})
  assert.equal(decodeDraft(new URL(edit.preview).hash),describe(edit.draft))
 }
 assert.deepEqual((await read('motion_suggest',{text:'空中でバリアを張る'})).draft,
   {motion:'routine',plan:'levitate',signal1:'shieldLeft'})
 const updated=await read('motion_adjust',{draft,changes:{signal1:'pulse'}})
 assert.deepEqual(updated.draft,{...draft,signal1:'pulse'})
 assert.equal(decodeDraft(new URL(updated.preview).hash),describe(updated.draft))
 const moved={motion:'routine',plan:'bow-dance-jump-clap-bow-levitate',signal6:'both',spin6:'left1'}
 assert.deepEqual((await read('motion_options',moved)).fields,adjustmentFields(moved))
 for(const changes of [{signal1:'beam'},{signal2:'pulse'},{hand1:'left2'}])
  assert.equal((await call('motion_adjust',{draft,changes})).isError,true)
})

test('learned step dance and its pace use the same link in MCP and browser',async()=>{
 const {draft}=await read('motion_suggest',{text:'左右にステップを踏んでダンスしたい'})
 assert.equal(draft.motion,'A71')
 const result=await read('motion_adjust',{draft,changes:{pace:'slow'}})
 assert.equal(decodeDraft(new URL(result.preview).hash),'ゆっくりステップダンス')
})
