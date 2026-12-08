"""Exploratory elicitation. Outputs never become codebook entries automatically."""
import json,hashlib,urllib.request,datetime,sys
from pathlib import Path
p=Path(sys.argv[1]);out=Path(sys.argv[2]);d=json.loads((p/'corpus.json').read_text())['documents'][0]
rows=[]
for s in d['segments'][:3]:
 prompt='Read the fictional teaching note. Propose one short open code, an exact phrase copied from the text as evidence, and a missing piece of context. Do not score the teacher. Text: '+s['text'][0]
 props={k:{'type':'string','maxLength':100} for k in ['concept','quote','missingContext']}
 body=json.dumps({'model':'local','messages':[{'role':'user','content':prompt}],'temperature':0,'seed':42,'max_tokens':160,'response_format':{'type':'json_schema','json_schema':{'name':'concept','schema':{'type':'object','properties':props,'required':list(props),'additionalProperties':False}}}}).encode()
 raw=urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:19286/v1/chat/completions',body,{'Content-Type':'application/json'}),timeout=60).read()
 digest=lambda b:hashlib.sha256(b).hexdigest()
 row={'id':'OPEN-'+s['id'],'segment':s['id'],'promptVersion':'open-en-1','model':'SmolLM2-135M-Instruct Q4_K_M','language':'en','source':'recorded_local_model','requestSha256':digest(body),'responseSha256':digest(raw),'timestamp':datetime.datetime.now(datetime.timezone.utc).isoformat()}
 try:
  o=json.loads(json.loads(raw)['choices'][0]['message']['content']);ok=all(isinstance(o.get(k),str) and 0<len(o[k])<=100 for k in props) and o['quote'] in s['text'][0]
  row.update(output=o,valid=ok)
 except Exception: row['valid']=False
 rows.append(row);(out/(row['id']+'.json')).write_text(json.dumps({'requestUTF8':body.decode(),'responseUTF8':raw.decode(),'run':row},indent=2))
(p/'concepts.json').write_text(json.dumps(rows,indent=2))

