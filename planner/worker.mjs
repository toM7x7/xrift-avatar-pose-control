import {DurableObject} from 'cloudflare:workers'

// Preserve the existing namespace without accessing stored counts.
export class Budget extends DurableObject{}

export default {
 fetch(req){
  const headers={
   'access-control-allow-origin':'https://tom7x7.github.io',
   'access-control-allow-methods':'POST',
   'access-control-allow-headers':'content-type','cache-control':'no-store'
  }
  return req.method==='OPTIONS'?new Response(null,{status:204,headers}):
   Response.json({reason:'retired'},{status:410,headers})
 }
}
