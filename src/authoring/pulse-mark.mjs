// Height is not always the most revealing frame of a performance.
// Keep the preview marker separate from the physical apex used for flight.
const marks={
 thrill:['lift',.60],rescue:['back',.60],hasty:['soften',.454],
 swing:['back',.60],dip:['soften',.622],wilt:['sink',.792],
 paused:['frozen',.5],thaw:['stalled',.722],retry:['rewind',.539]
}

export function phaseTime(piece,phase){
 let i=1
 while(piece.marks[i][1]<phase)i++
 const [a,from]=piece.marks[i-1],[b,to]=piece.marks[i]
 return a+(b-a)*(phase-from)/(to-from)
}

export function pulseFocus({start,pulse}){
 const [key,phase]=marks[pulse.key]
 return Math.round(60*(start+phaseTime(pulse.pieces.find(p=>p.key===key),phase)))/60
}
