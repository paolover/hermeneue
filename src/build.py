import re, json, unicodedata as U, os
S=os.path.dirname(os.path.abspath(__file__))+'/'; O=os.path.dirname(S[:-1])+'/'
AP="᾽’ʼ'᾿"
def nfc(s): return U.normalize('NFC',s)
def bare(w):
    d=U.normalize('NFD',w.lower()); d=''.join(c for c in d if not U.combining(c) and c not in AP)
    return d.replace('ς','σ')
def exact(w):
    d=U.normalize('NFD',w.lower()).replace('\u0300','\u0301')
    if d.count('\u0301')+d.count('\u0342')>1:           # accento d'enclisi
        i=d.rfind('\u0301'); d=d[:i]+d[i+1:]
    return U.normalize('NFC',''.join(c for c in d if c not in AP)).replace('ς','σ')
WORD=re.compile(r"[᾽’]?[\u0370-\u03ff\u1f00-\u1fff\u0300-\u036f]+[᾽’]?")
M=dict(ind='indicativo',cong='congiuntivo',ott='ottativo',imp='imperativo',inf='infinito',part='participio')
T=dict(pres='presente',impf='imperfetto',fut='futuro',aor='aoristo',perf='perfetto',ppf='piuccheperfetto')
V=dict(a='attivo',m='medio',p='passivo',mp='medio-passivo')
C=dict(nom='nominativo',gen='genitivo',dat='dativo',acc='accusativo')
G=dict(m='maschile',f='femminile',n='neutro'); N=dict(s='singolare',p='plurale',d='duale')
def ana(c):
    x=c.split(); o=[M[x[0]],T[x[1]],V[x[2]]]; s=' '.join(o)
    if x[0]=='part': s+=', '+' '.join([C[x[3]],G[x[4]],N[x[5]]])
    elif x[0]!='inf': s+=', %sª persona %s'%(x[3][0],N[x[3][1]])
    return s
# dizionario
D=[];lem={}
for l in open(S+'dict.txt'):
    l=nfc(l.strip())
    if not l: continue
    p=l.split('|')+['']*3
    if p[0] in lem: raise SystemExit('doppio '+p[0])
    e=dict(l=p[0],p=p[1],i=p[2],t=p[3],f=[])
    fs=p[4].split()
    for w in re.findall(r"(?<![-\w])[\u0370-\u03ff\u1f00-\u1fff]+",p[2]):
        if w not in('ὁ','ἡ','ἤ','τό') and 'crasi' not in p[2] and p[0]!='ὅστις': fs.append(w)
    if p[0]=='ὁ': fs=p[4].split()
    e['f']=list(dict.fromkeys([p[0]]+fs)); lem[p[0]]=e; D.append(e)
# testi
subs=[nfc(l.strip()) for l in open(S+'subj.txt') if l.strip()]; si=iter(subs)
X=[];cur=None;missing={};nv=0
for l in open(S+'texts.txt'):
    l=nfc(l.strip())
    if not l: continue
    if l[0]=='#':
        a=l[1:].split('|'); cur=dict(id=a[0],a=a[1],g=a[2],t=a[3],r=a[4],d=a[5],k=a[6],p=[]); X.append(cur)
        assert next(si)=='#'+a[0],a[0]
    elif l[0]=='@': cur['p'].append(dict(r=l[1:].strip(),s=[]))
    elif l[0]=='=':
        s=cur['p'][-1]['s'][-1]; s['i']=l[1:].strip()
        ns=set(int(x) for x in re.findall(r'\{(\d+):',s['i'])); assert ns==set(range(1,len(s['v'])+1)),(s['g'],ns)
    elif l[0]=='~': cur['p'][-1]['s'][-1]['n']=l[1:].strip()
    else:
        vs=[]
        def r(m):
            f,lm,c=m.group(1).split('|'); main=f[0]=='!'; f=f.lstrip('!')
            if lm not in lem: raise SystemExit('manca il verbo '+lm)
            if f not in lem[lm]['f']: lem[lm]['f'].append(f)
            vs.append(dict(f=f,l=lm,c=c,a=ana(c),m=int(main))); return '{%d:%s}'%(len(vs),f)
        g=re.sub(r'\{([^}]*)\}',r,l); nv+=len(vs)
        sub,why=[z.strip() for z in next(si).split(' | ',1)]
        plain=re.sub(r'\{\d+:([^}]*)\}',r'\1',g)
        if sub!='-': assert sub in plain,(sub,plain)
        cur['p'][-1]['s'].append(dict(g=g,v=vs,s='' if sub=='-' else sub,w=why))
# forme riconosciute per flessione regolare (senza accento)
def gen(e):
    b=bare(e['l']); i=e['i']; out=set()
    if e['p'] in('s','np'):
        if re.match(r'-(ου|οῦ)\b',i) and b.endswith(('οσ','ον')):
            st=b[:-2]; out={st+x for x in(['οσ','ου','ω','ον','ε','οι','ων','οισ','ουσ'] if b.endswith('οσ') else['ον','ου','ω','α','ων','οισ'])}
        elif re.match(r'-(ης|ῆς|ας|ᾶς)\b',i): out={b[:-1]+x for x in['η','ησ','ην','α','ασ','αν','αι','ων','αισ']}
        elif i.startswith('-ου') and b.endswith(('ησ','ασ')): out={b[:-2]+x for x in['ησ','ου','η','ην','α','αι','ων','αισ','ασ']}
        elif i.startswith('-εως') and b.endswith('ισ'): out={b[:-2]+x for x in['ισ','εωσ','ει','ιν','εισ','εων','εσι','εσιν']}
        else:
            m=re.match(r'([\u0370-\u03ff\u1f00-\u1fff]+)',i)
            if m and bare(m[1]).endswith('οσ'):
                st=bare(m[1])[:-2]; out={st+x for x in(['οσ','ι','α','ων','ε'] if 'τό' in i else['οσ','ι','α','εσ','ων','ασ'])}
            elif m and bare(m[1]).endswith('ουσ') and 'τό' in i: st=bare(m[1])[:-3]; out={st+x for x in['οσ','ουσ','ει','η','ων','εσι','εσιν']}
    elif e['p'] in('agg','pron','num') and b.endswith(('οσ','οι')) and e['l'] not in('ὅσος',):
        st=b[:-2]; out={st+x for x in['οσ','ου','ω','ον','ε','οι','ων','οισ','ουσ','η','ησ','ην','α','ασ','αν','αι','αισ']}
        for f in list(e['f']):
            q=bare(f)
            if q.endswith(('τεροσ','τατοσ')): out|={q[:-2]+x for x in['ου','ω','ον','οι','ων','οισ','ουσ','α','ασ','αν','αι','η','ησ','ην']}
    elif e['p']=='agg' and b.endswith('ησ'): st=b[:-2]; out={st+x for x in['ησ','ουσ','ει','η','εσ','εισ','ων','εσι','εσιν']}
    elif e['p']=='v':
        if b.endswith(('αω','εω','οω')):
            k=b[-2]; st=b[:-2]
            en={'α':['ω','ασ','α','ωμεν','ατε','ωσι','ωσιν','αν','ων','ωντοσ','ωντεσ','ωμαι','αται','ωνται','ασθαι'],'ε':['ω','εισ','ει','ουμεν','ειτε','ουσι','ουσιν','ειν','ων','ουντοσ','ουντεσ','ουμαι','ειται','ουνται','εισθαι'],'ο':['ω','οισ','οι','ουμεν','ουτε','ουσι','ουσιν','ουν','ων']}[k]
            out={st+x for x in en}
        elif b.endswith('ω'): out={b[:-1]+x for x in['ω','εισ','ει','ομεν','ετε','ουσι','ουσιν','ειν','ων','ουσα','ον','οντοσ','οντι','οντα','οντεσ','οντων','οντασ','ομαι','εται','ομεθα','εσθε','ονται','εσθαι','ομενοσ','ομενου','ομενον','ομενοι','ομενη','οιμι','οι','η','ησ','ωμεν','ωσι','ωσιν','ε','ετω']}
        elif b.endswith('ομαι') and not b.endswith(('αομαι','εομαι')): out={b[:-4]+x for x in['ομαι','εται','ομεθα','εσθε','ονται','εσθαι','ομενοσ','ομενου','ομενον','ομενοι','ομενη','ηται']}
        if not b.endswith(('αω','εω','οω','αομαι','εομαι')) and b.endswith(('ω','ομαι')) and not re.match('(απ|επι|υπ|κατα|παρ|περι|προ|συ|συμ|ξυ|εξ|ανα|δια|μετα|αποκ|εφ|αφ|καθ)',b):
            st=b[:-1] if b.endswith('ω') else b[:-4]
            st='η'+st[1:] if st[0] in 'αε' and st[1:2] not in 'ιυ' else 'ω'+st[1:] if st[0]=='ο' and st[1:2] not in 'ιυ' else st if st[0] in 'ηωιυ' else 'ε'+('ρ' if st[0]=='ρ' else '')+st if st[0] not in 'αεο' else ''
            if st: out|={st+x for x in(['ον','εσ','ε','εν','ομεν','ετε'] if b.endswith('ω') else[])+['ομην','ου','ετο','ομεθα','εσθε','οντο']}
        for f in list(e['f']):
            q=bare(f)
            for a,en in(('σα',['σασ','σε','σεν','σαμεν','σατε','σαν']),('ξα',['ξασ','ξε','ξεν','ξαμεν','ξατε','ξαν']),('ψα',['ψασ','ψε','ψεν','ψαμεν','ψατε','ψαν']),('κα',['κασ','κε','κεν','καμεν','κατε','κασι','κασιν','καν']),('θην',['θεισ','θεντοσ','θεντεσ','θεντα','θεισα','θηναι','θησ','θη','θημεν','θητε','θησαν']),('ομην',['ου','ετο','ομεθα','εσθε','οντο']),('αμην',['ω','ατο','αμεθα','ασθε','αντο'])):
                if q.endswith(a): out|={q[:-len(a)]+x for x in en}
            if q.endswith('ον') and re.search(r'(aor|impf)[^,]*'+re.escape(f),i): out|={q[:-2]+x for x in['ον','εσ','ε','εν','ομεν','ετε']}
    return out
ex={};loose={};n=0
for k,e in enumerate(D):
    for f in e['f']: ex.setdefault(exact(f),[]); ex[exact(f)].append(k) if k not in ex[exact(f)] else 0; loose.setdefault(bare(f),set()).add(k)
probable={}
for k,e in enumerate(D):
    for f in gen(e):
        if f not in loose: probable.setdefault(f,set()).add(k)
tot=0;amb={}
for x in X:
    for p in x['p']:
        for s in p['s']:
            t=re.sub(r'\{\d+:([^}]*)\}',' ',s['g']); 
            for w in WORD.findall(t):
                tot+=1
                if exact(w) in ex:
                    if len(ex[exact(w)])>1: amb[w]=[D[j]['l'] for j in ex[exact(w)]]
                elif bare(w) in loose: amb['~'+w]=[D[j]['l'] for j in loose[bare(w)]]
                elif bare(w) in probable: 
                    if len(probable[bare(w)])>1: amb['?'+w]=[D[j]['l'] for j in probable[bare(w)]]
                else: missing[w]=x['id']
print('testi',len(X),'frasi',sum(len(p['s']) for x in X for p in x['p']),'verbi',nv,'parole',tot+nv,'lemmi',len(D),'forme',len(ex)+len(probable))
print('MANCANO',missing); print('AMB',amb)
try: next(si); print('SOGGETTI IN ECCESSO')
except StopIteration: pass
json.dump(X,open(O+'testi.json','w'),ensure_ascii=False,indent=0)
rows=[dict(l=e['l'],p=e['p'],i=e['i'],t=e['t'],f=e['f'],g=sorted(f for f in gen(e) if f not in loose)) for e in D]
open(O+'dizionario.json','w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]')
