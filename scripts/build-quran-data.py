# Rebuilds public/quran-data (Arabic IndoPak text + ruku/para numbers). Run: python3 scripts/build-quran-data.py
import json, urllib.request as u
B='https://raw.githubusercontent.com/fawazahmed0/quran-api/1/'
get=lambda p:json.load(u.urlopen(B+p))
ar=get('editions/ara-quranindopak.json')['quran']; info=get('info.json')['chapters']
assert len(ar)==6236 and len(info)==114
V=[dict(s=c+1,n=i+1,**m) for c,x in enumerate(info) for i,m in enumerate(x['verses'])]
for g,(v,a) in enumerate(zip(V,ar),1):
    assert (v['s'],v['n'])==(a['chapter'],a['verse'])
    v.update(g=g,t=a['text'].replace('\u200f','').strip()); assert v['t']
# Ruku boundaries come from the ruku sign (U+08D6) printed in the IndoPak text itself
r=0; size=0; prev=0
for v in V:
    if v['s']!=prev: size=0
    if size==0: r+=1
    prev=v['s']; v['ruku']=r; size+=1; v['e']=int('\u08d6' in v['t'])
    if v['e']: size=0
assert r==558 and sum(v['e'] for v in V)==558, (r, sum(v['e'] for v in V))
for v in V: v['c']=sum(1 for x in V if x['ruku']==v['ruku'])
last={v['ruku']:v['juz'] for v in V if v['s']>1}; count={}; para={}
for r in sorted(last): count[last[r]]=count.get(last[r],0)+1; para[r]=count[last[r]]
juz={}
for s in range(1,115):
    L=[v for v in V if v['s']==s]
    json.dump([dict(g=v['g'],n=v['n'],t=v['t'],r=v['ruku']-L[0]['ruku']+1,p=para.get(v['ruku'],0),c=v['c'],e=v['e']) for v in L],open(f'public/quran-data/{s}.json','w'),ensure_ascii=False)
for v in V:
    q=juz.setdefault(v['juz'],[])
    if not q or q[-1][0]!=v['s']: q.append([v['s'],v['n'],v['n']])
    q[-1][2]=v['n']
json.dump(juz,open('public/quran-data/juz.json','w'))
print('OK: 114 surahs, 6236 ayat, juz',len(juz),'rukus',len({v['ruku'] for v in V}))
