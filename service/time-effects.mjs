// "Do the jump, leave out the replay" still asks for a jump.
// Consume only a negated time effect, never a negated physical action,
// quantity, side, part of the body, or the character's own decision.
const effect='(?:一時停止|(?:タイム|ヒット)ストップ|時間停止|空中停止|巻き?戻(?:す|し)|逆再生|フリーズ|停止|静止|時を止める)'
const list='(?:し?たり(?:、|,)?'+effect+')*'
const suffix='(?:したり|たり|するの|する|は|を|が|も){0,3}(?:しない(?:で)?|せずに?|無し|なし|抜き|不要|やめて|入れ(?:ずに?|ないで?)|禁止)'
const excluded=new RegExp(effect+list+suffix,'g')
export function omitTimeEffects(text){
 if(!/(?:ジャンプ|跳躍|跳[ねぶん]|ダンス|踊|蹴り|宙返り|回転|飛び|走り)/.test(text))return
 const clean=text.replace(excluded,'')
 if(clean===text)return
 const requested=clean.replace(/^[、,.。]+|[、,.。]+(?:で|だよ|にして|お願いね?)?[。.!]*$/g,'')
 if(/(?:ジャンプ|跳躍|跳[ねぶん]|ダンス|踊|蹴り|宙返り|回転|飛び|走り)/.test(requested))return requested
}
