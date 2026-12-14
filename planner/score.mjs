// A constrained score, never executable text. Also checked in the editor.
const arm=['wave','cheer','open','reach','scratch']
const head=['nod','tilt','turn','proud','sad','shock']
const legs=['dip','sway','dance','stomp','jump','wild']
const whole=['bow','collapse','lie','dogeza']
const single=['crouch','stretch','alternate','push','ride','R09','R33','R52','R56','A41','A51','A71']
export function parseScore(raw){
 if(typeof raw!=='string'||raw.length>250)throw Error('score')
 const text=raw.trim()
 if(single.includes(text)&&text!=='bow')return {motion:text}
 const steps=text.split(/\s*;\s*/)
 if(steps.length>6||steps.length>3&&!/\b(stomp|jump|wild|collapse|lie|dogeza)\b/.test(text))throw Error('length')
 const recipe={motion:'routine'},rows=[]
 for(const [i,line] of steps.entries()){
  const words=line.split(/\s+/),row=[]
  for(const group of [arm,head,legs,whole]){
   const id=words.find(w=>group.includes(w))
   if(id)row.push(id)
  }
  if(!row.length||row.some(id=>whole.includes(id))&&row.length>1)throw Error('actions')
  const opts={rate:['slow','fast'],size:['soft','strong']}
  if(row.some(x=>['scratch','wave','reach'].includes(x)))opts.hand=row.includes('scratch')?['left','right']:['left','right','both']
  if(row.some(x=>legs.includes(x)))opts.beats=['1','2','3']
  const used=[...row]
  for(const [k,values] of Object.entries(opts)){
   const value=words.find(w=>values.includes(w))
   if(value){recipe[k+(i+1)]=value;used.push(value)}
  }
  if(used.length!==words.length)throw Error('options')
  rows.push(row.join('.'))
 }
 return {...recipe,plan:rows.join('-')}
}
// Serialise simultaneous demands on the same joints, never silently
// discard an action or a modifier. Final validation still applies.
export function compileScore(raw){
 if(typeof raw==='string'&&raw.length<=250){
  raw=raw.normalize('NFKC').trim()
   .replace(/^```(?:text|plaintext)?\s*\n([^\x60]+)\n```$/i,'$1')
   .replace(/^["`「]([^"`「」]+)["`」]$/,'$1')
   .trim().replace(/(?:。|\.)$/,'').replace(/\s*(?:→|->|\n+)\s*/g,';')
   .replace(/[A-Za-z]+\d*/g,w=>/^[ar]\d+$/i.test(w)?w.toUpperCase():w.toLowerCase())
 }
 try{return parseScore(raw)}catch(original){
  if(typeof raw!=='string'||raw.length>250)throw original
  const rows=[]
  for(const block of raw.trim().split(/\s*;\s*/)){
   const words=block.split(/\s+/)
   const layers=[arm,head,legs,whole].map(group=>words.filter(x=>group.includes(x)))
   const mods=words.filter(x=>!layers.flat().includes(x))
   const count=Math.max(...layers.map(a=>a.length))
   if(count===0||layers[3].length&&layers.flat().length>1)throw original
   for(let i=0;i<count;i++){
    const row=layers.map(g=>g[i]).filter(Boolean)
    rows.push([...row,...(i===0?mods:[])].join(' '))
   }
  }
  return parseScore(rows.join(';'))
 }
}
