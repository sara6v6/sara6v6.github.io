"""Offline replayable constrained coding on the distributed English synthetic corpus."""
import argparse, hashlib, json, re, urllib.request, datetime
from pathlib import Path

def digest(b): return hashlib.sha256(b).hexdigest()
def write(path,obj): path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
p=argparse.ArgumentParser()
p.add_argument('assets',type=Path)
p.add_argument('weights',type=Path)
p.add_argument('output',type=Path)
a=p.parse_args()
a.output.mkdir(parents=True,exist_ok=True)
corpus=json.loads((a.assets/'corpus.json').read_text())
book=json.loads((a.assets/'codebook.json').read_text())
file_hash=digest(a.weights.read_bytes())
allruns=[]
for doc in corpus['documents']:
 for seg in doc['segments']:
  if doc['id']=='D04': continue # privacy exercise excluded from all inference
  source=seg['text'][0]
  units=re.split(r'(?<=[.!?])\s+',source)
  choices={c['id']:c['definition'][0] for c in book['codes'] if c['id'] in ['OBS','INT','UNC','ACT','GAP','ALT']}
  reasons=['The wording reports a visible action.','The writer offers a possible explanation.','The writer names a limit to what is known.','The writer proposes another action.','Context is insufficient to choose a code.']
  alts=['Consider whether the surrounding passage changes this reading.','An observation and an interpretation may coexist.','A missing explanation is not evidence of a cause.']
  schema={'type':'object','properties':{k:{'type':'string','enum':v} for k,v in {'code':list(choices)+['NONE'],'quote':units,'rationale':reasons,'alternative':alts}.items()},'required':['code','quote','rationale','alternative'],'additionalProperties':False}
  prompt='Select one candidate code and one verbatim evidence sentence. Choose a rationale and alternative from the schema. Abstain with NONE if evidence is insufficient. No teacher evaluation. Definitions: '+json.dumps(choices)+'\nSynthetic excerpt: '+source
  body={'model':'local','messages':[{'role':'user','content':prompt}],'temperature':0,'seed':42,'max_tokens':240,'response_format':{'type':'json_schema','json_schema':{'name':'coding','schema':schema}}}
  raw=json.dumps(body,ensure_ascii=False).encode()
  start=datetime.datetime.now(datetime.timezone.utc).isoformat()
  run={'id':'SM2-'+seg['id'],'segment':seg['id'],'book':'1.0','model':'SmolLM2-135M-Instruct Q4_K_M','weightsSha256':file_hash,'source':'recorded_local_model','language':'en','timestamp':start,'promptVersion':'constrained-en-1','requestSha256':digest(raw),'reviewRequired':True}
  evidence={'requestUTF8':raw.decode(),'run':run}
  try:
   req=urllib.request.Request('http://127.0.0.1:19286/v1/chat/completions',raw,{'Content-Type':'application/json'})
   response=urllib.request.urlopen(req,timeout=90).read()
   evidence['responseUTF8']=response.decode()
   run['responseSha256']=digest(response)
   out=json.loads(json.loads(response)['choices'][0]['message']['content'])
   if not all(out.get(k) in prop['enum'] for k,prop in schema['properties'].items()): raise ValueError('out-of-schema choice')
   q=out['quote']; i=source.index(q)
   run.update(out,span=[i,i+len(q)],status='valid')
  except Exception as exc: run.update(status='unavailable',error=type(exc).__name__)
  write(a.output/(seg['id']+'.json'),evidence)
  allruns.append(run)
  write(a.assets/'runs.json',allruns)
  print(seg['id'],run['status'],flush=True)
