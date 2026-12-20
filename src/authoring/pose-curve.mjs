// Local interpolation of a lab director's key poses. At a reversal of
// motion the tangent is zero, preventing an overshoot at a contact.
export function curve(rows,x){
 if(x<=rows[0][0])return rows[0].slice(1)
 if(x>=rows.at(-1)[0])return rows.at(-1).slice(1)
 const idx=rows.findIndex(r=>r[0]>x)
 const b=rows[idx-1],c=rows[idx],a=rows[idx-2],d=rows[idx+1]
 const dt=c[0]-b[0],u=(x-b[0])/dt
 const v=u*u*(3-2*u)
 return b.slice(1).map((n,i)=>{
  const slope=(l,r)=>l&&r?(r[i+1]-l[i+1])/(r[0]-l[0]):0
  const tangent=(l,m,r)=>{
   const s=slope(l,m),t=slope(m,r)
   return s*t>0?2*s*t/(s+t):0
  }
  return n+(c[i+1]-n)*v+dt*u*(1-u)*((1-u)*tangent(a,b,c)-u*tangent(b,c,d))
 })
}
