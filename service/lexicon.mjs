// The deployment build shares one dictionary between classifiers.
// Do not fetch another weight file or require an install at first use.
export function bytes(base64){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(base64)
 const raw=atob(base64)
 const out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return out
}
export function asTable(payload,ArrayType){
 return payload instanceof ArrayType?payload:new ArrayType(bytes(payload).buffer)
}
export function readDictionary(source){
 const rows=[]
 let last=''
 for(let i=0;i<source.length;){
  const marker=source.charCodeAt(i++)-64
  const end=i+(marker&7)
  last=last.slice(0,marker>>3)+source.slice(i,end)
  rows.push(last)
  i=end
 }
 return rows
}

function readEach(body,emit){
 let n=0,shift=0
 for(const part of bytes(body)){
  n|=(part&127)<<shift
  if(part&128){shift+=7;continue}
  emit((n>>>1)^-(n&1))
  n=shift=0
 }
 if(shift)throw Error('Incomplete language table')
}
function restoreGrams(dictionary,encoded){
 let code=0
 const grams=[]
 readEach(encoded,n=>grams.push(dictionary[code+=n]))
 return grams
}
function restoreScale(encoded){
 const raw=bytes(encoded),half=raw.length/2
 const values=new Uint16Array(half)
 for(let i=0;i<half;i++)values[i]=(raw[i]<<8)|raw[half+i]
 return values
}
function restoreDetail(encoded,width){
 const rows=[]
 let row
 readEach(encoded,x=>{
  if(!row||row.length===width){row=[];rows.push(row)}
  row.push(x/1e7)
 })
 return rows
}

export function unpackLexicon(dictionary,wire){
 const {fields}=wire
 // Each table is restored once, only if this model is actually used.
 // Releasing the compact form saves a second retained copy.
 function lazy(key,name,decode){
  Object.defineProperty(fields,key,{enumerable:true,configurable:true,get(){
   const table=decode(wire[name])
   delete wire[name]
   Object.defineProperty(fields,key,{value:table,enumerable:true})
   return table
  }})
 }
 lazy('grams','indices',x=>restoreGrams(dictionary,x))
 lazy('scale','magnitudes',restoreScale)
 if(wire.deltas)lazy('detail','deltas',x=>restoreDetail(x,fields.bias.length))
 return fields
}
