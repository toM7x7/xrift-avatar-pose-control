// What a generated movement says to someone watching it, as a sequence of moments. Each moment is a set of tags.
const w=s=>s.split(' ')
const rows={
 highfive:'highfive greet',jog:'run',warp:'warp',
 gravity:'handstand float',invert:'handstand',balance:'stagger',violin:'violin',conduct:'conduct',hero:'herolanding jump kneel',
 kneel:'kneel',shutter:'photo',puller:'puppeteer',limp:'puppet dance',puppet:'puppet float',tangle:'puppeteer puppet float',
 drifter:'float swim',beamup:'float',shot:'shoot jump',spike:'spike jump',dunk:'shoot jump',comet:'throw beam jump',
 skybeat:'clap jump',floatbeat:'clap float',spinkick:'kick spin jump',tuck:'jump',airspin:'spin jump',flip:'flip jump',
 levitate:'float',glide:'fly float',airdash:'fly',airswim:'swim float',boost:'jump',star:'jump open joy',rebound:'jump',
 airkick:'kick jump',stagger:'stagger',bonk:'bump',curtain:'bow',clap:'clap',brace:'guard',dodge:'dodge squat',wall:'push',
 flutter:'flap',plop:'fall',knock:'knock',comfort:'encourage reach',refuse:'refuse',worry:'worry',approach:'greet',
 release:'beam',stomp:'angry',jump:'jump',collapse:'fall sad',lie:'lie',dogeza:'apologize bow',wild:'dance',wave:'greet',
 cheer:'joy',open:'open',reach:'reach',scratch:'shy worry',bow:'bow',nod:'agree',tilt:'think',turn:'refuse',proud:'proud',
 sad:'sad',shock:'surprise',dip:'squat',sway:'sway',dance:'dance',flinch:'surprise dodge'
}
const single={
 wave:'greet',bow:'bow',present:'reach',welcome:'open greet joy',cheer:'joy',bounce:'squat',dogeza:'apologize',dance:'dance',
 vertical:'squat',lateral:'sway',stretch:'open',swing:'sway',sidebend:'sway',fold:'squat',push:'push beam',ride:'float',
 R01:'greet',R02:'greet bow',R03:'bow greet',R04:'greet open',R05:'greet',R06:'greet',R07:'bow greet',R08:'greet joy',R09:'greet bow',
 R10:'greet bow',R11:'agree',R12:'agree',R13:'agree',R14:'refuse',R15:'reach guard refuse',R16:'reach',R17:'reach',R18:'reach',R21:'bow',
 R24:'bow apologize',R25:'encourage worry think',R26:'refuse encourage',R27:'bow',R28:'encourage',R29:'encourage joy',R31:'joy',R32:'shy',
 R33:'surprise',R34:'sad',R35:'angry',R36:'worry surprise',R37:'joy',R38:'worry',R39:'angry sad',R40:'joy',R41:'greet',R42:'greet reach',
 R44:'bow greet',R47:'joy',R48:'joy reach',R50:'joy proud',R51:'freeze surprise',R52:'surprise',R53:'sad',R54:'stagger',R56:'sad fall',
 R57:'refuse shy',R58:'push',R59:'think worry',R61:'fall sad',R62:'joy surprise',R63:'refuse',R64:'stagger',R66:'surprise shy worry',
 R67:'dance',R70:'jump',R73:'proud',R75:'joy',A01:'shy',A02:'joy greet',A03:'greet',A05:'reach',A06:'open greet bow',A10:'bow',A11:'sway',
 A12:'proud',A13:'shy',A14:'sad>joy',A15:'sad angry',A17:'proud agree',A18:'sad',A19:'think',A21:'sway',A22:'dance squat',A23:'dance',
 A24:'dance',A26:'conduct',A27:'dance greet',A28:'dance',A29:'dance',A30:'dance',A46:'sway',A47:'puppet puppeteer',A50:'sway',
 A51:'greet>shy',A52:'greet>shy',A58:'surprise',A60:'sad',A61:'apologize',A62:'apologize',A63:'apologize',A71:'dance'
}
const mood={thrill:['joy'],hasty:['joy','sad'],rescue:['sad','joy'],swing:['joy','sad','joy'],dip:['sad','joy','sad'],wilt:['sad']}
/** Moments of one intent: [Set, Set, …]. */
export function moments(intent){
 if(!intent)return []
 // A free pose: held arms, with or without swaying.
 if(intent.motion==='compose'){
  const arms=[intent.leftArm,intent.rightArm],tags=new Set()
  if(arms.includes('front'))tags.add('reach');if(arms.includes('open'))tags.add('open')
  if(intent.sway>=30)tags.add('sway');if(intent.dip>=30)tags.add('squat');if(intent.sway>=30&&intent.dip>=30)tags.add('dance')
  if(tags.size)tags.row=0
  return tags.size?[tags]:[]
 }
 if(intent.motion!=='routine')return (single[intent.motion]??'').split('>').filter(Boolean).map(s=>new Set(w(s)))
 const out=[]
 intent.plan.split('-').forEach((row,i)=>{
  const j=i+1,g=k=>intent[k+j],ids=row.split('.'),tags=new Set(),after=[]
  let lead=null
  for(const id of ids){
   if(id==='nuance'){
    const role=g('role')??'peek'
    tags.add(({peek:'think',recoil:'surprise',relief:'relief',joy:'joy',shy:'shy',resolve:'resolve',loss:'sad',pride:'proud'})[role])
   }else if(id==='pulse'){
    const arc=mood[g('role')??'thrill'],air=g('signal')!=='stay'&&g('role')!=='wilt'
    lead=arc.map(t=>new Set(t==='joy'&&air?['joy','jump',...g('spin')?['spin']:[]]:[t]))
   }else if(id==='lag'){
    tags.add('jump').add(g('role')==='retry'?'rewind':'freeze')
    if(g('landing')==='glitch')after.push('greet shy');if(g('landing')==='wilt')after.push('sad fall')
   }else if(id==='receive')w({face:'bump',evade:'dodge squat'}[g('recoil')]??'catch').forEach(t=>tags.add(t))
   else{
    w(rows[id]??'').filter(Boolean).forEach(t=>tags.add(t))
    if(g('spin'))tags.add('spin')
    if(id==='hero'&&g('role')==='burst')after.push('beam')
    if(id==='kneel')tags.add(g('role')==='vow'?'bow':'reach')
    if(id==='skip'){tags.add('rope').add('jump');if(g('landing')==='snag')after.push('stagger worry')}
    if(id==='skyrun'){for(const t of ['airrun','jump','fly'])tags.add(t);if(g('landing')==='panic')after.push('surprise worry')}
    if(id==='gravity')tags.add(g('role')==='freeze'?'surprise':g('role')==='sail'?'flap':'worry')
    if(id==='invert'&&g('role')==='float')tags.add('float')
    if(id==='levitate'){const s=g('signal');const t={left:'greet',right:'greet',both:'greet',pulse:'beam',flail:'worry',shieldLeft:'guard',shieldRight:'guard',flap:'flap'}[s];if(t)tags.add(t)}
    if(id==='airswim'&&g('recoil')==='shrug')after.push('think shy worry')
    if(['shot','spike','dunk','comet'].includes(id)&&g('recoil'))after.push({face:'bump',catch:'catch',evade:'dodge squat'}[g('recoil')])
    if(g('impact'))after.push(g('impact')==='avoid'?'dodge squat':'bump')
   }
  }
  const mine=[...lead?[new Set([...lead[0],...tags]),...lead.slice(1)]:tags.size?[tags]:[],...after.map(s=>new Set(w(s)))]
  for(const m of mine)m.row=i
  out.push(...mine)
 })
 return out
}
