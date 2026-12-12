const isPlain=v=>v&&typeof v==='object'&&!Array.isArray(v)

/** Deep merge of authored keys: objects merge, arrays and numbers replace. */
export function mergeKey(base,over){
 if(!isPlain(base))return structuredClone(over)
 if(!isPlain(over))return over===undefined?structuredClone(base):structuredClone(over)
 const out={}
 for(const k of new Set([...Object.keys(base),...Object.keys(over)]))out[k]=Object.hasOwn(over,k)?(isPlain(base[k])&&isPlain(over[k])?mergeKey(base[k],over[k]):structuredClone(over[k])):structuredClone(base[k])
 return out
}
