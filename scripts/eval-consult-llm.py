"""Independent routing trial with original synthetic prompts on Colab CPU."""
import torch,json,time
from transformers import AutoModelForCausalLM, AutoTokenizer
name="Qwen/Qwen2.5-0.5B-Instruct"
tok=AutoTokenizer.from_pretrained(name,padding_side="left")
model=AutoModelForCausalLM.from_pretrained(name,torch_dtype=torch.float32).eval()
samples=[
 ("なし","両手から気を飛ばすようなポーズ","A"),
 ("なし","仲良しが手を振ってこちらに走ってくる","B"),
 ("なし","真上にぴょんと跳びたい","C"),
 ("ジャンプ","もっと高くしてほしい","D"),
 ("両手で放つ","構えを長くして","E"),
 ("手を振りながら足踏み","逆の手に変えて","F"),
 ("なし","晩ご飯を決めてください","G"),
 ("なし","お辞儀して","G")]
system="あなたは日本語の振付編集者。次の動作や修正から最適なものを英大文字一文字で答える。A 腰で溜めて前に放つ B 友人に手を振りながら歩く C ジャンプ D 跳躍を高くする E 溜めを延ばす F 左右反転 G 該当なし"
texts=[tok.apply_chat_template([{"role":"system","content":system},{"role":"user","content":f"前の動きは{x}。依頼「{s}」"}],tokenize=False,add_generation_prompt=True) for x,s,y in samples]
ids=[tok.encode(k,add_special_tokens=False)[0] for k in "ABCDEFG"]
result=[]
with torch.inference_mode():
 for i in range(0,len(samples),2):
  token=tok(texts[i:i+2],padding=True,return_tensors='pt')
  logits=model(**token).logits[:,-1,ids]
  result+=["ABCDEFG"[j] for j in logits.argmax(-1).tolist()]
print('target',''.join(x[2] for x in samples),'predicted',''.join(result))
json.dump(result,open('consult-llm.json','w'))
