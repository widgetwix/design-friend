# Turns the outlines into src/data/deck.json items and src/data/outlines.json
import json,re,os,cv2,numpy as np,shutil,sys
APP='/home/claude/design-friend/';D=APP+'src/data/deck.json'
Q=dict(d='density',c='color',p='depth',e='era',f='formality',t='pattern',n='finish')
rooms={};cur=None
for f in sorted(os.listdir('rooms')):
    for ln in open('rooms/'+f):
        ln=ln.rstrip('\n')
        if not ln or ln[0]=='#': continue
        if ln[0]=='@': cur=ln[1:];rooms[cur]={};continue
        i,n,w,l,s,fl=(ln.split(';')+['']*6)[:6]
        r=rooms[cur].setdefault(i,dict(name=n,parts=[],lean=l,search=s,bg=False));r['parts']+=[p.strip() for p in re.split(r'\s*/\s*',w)];r['bg']|='bg' in fl.split()
deck=json.load(open(D));out={};new=[]
CH='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
ALT={'c39':('oil portraits','gold-framed pictures'),'c40':('a portrait in a gold frame','a gold-framed picture'),'c52':('framed portrait drawings','black-framed pictures'),'c53':('a mountain wall hanging','a large wall hanging')}
for c in deck:
    if c['id'] not in rooms: print('left out',c['id'],c['style']);continue
    z=np.load(f"out/{c['id']}.npz");lab=z['lab'];ids=list(z['ids']);items=[]
    # 150 x 210 cells: each takes the object that fills most of it
    b=lab.reshape(210,4,150,4).transpose(0,2,1,3).reshape(210,150,16)
    cnt=np.stack([(b==k).sum(2) for k in range(len(ids))],2);cell=cnt.argmax(2)
    keep=[]
    for k,i in enumerate(ids):
        r=rooms[c['id']][i];m=(cell==k)
        if m.sum()<4: print(c['id'],i,'too small to see, dropped',m.sum());cell[m]=-1;continue
        if any(p.startswith('P') for p in r['parts']):
            g=cv2.dilate(m.astype(np.uint8),np.ones((5,5),np.uint8));n,cc=cv2.connectedComponents(g);A=[((cc==j)&m).sum() for j in range(1,n)]
            bx=[]
            for j in range(1,n):
                if A[j-1]<max(4,.12*max(A)): continue
                y,x=np.where((cc==j)&m);bx.append([int(x.min()*2),int(y.min()*2),int(x.max()*2+2),int(y.max()*2+2)])
        else: bx=[[int(round(float(v))) for v in p.split(',')] for p in r['parts']]
        # a part drawn inside a larger part is not a second one
        A=lambda q:(q[2]-q[0])*(q[3]-q[1]);inn=lambda a,b:max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
        bx=[a for n,a in enumerate(bx) if not any(n!=j and A(b2)>A(a) and inn(a,b2)>.6*A(a) for j,b2 in enumerate(bx))]
        items.append(dict(id=i,name=r['name'],boxes=bx,lean={Q[q[0]]:float(q[1:]) for q in r['lean'].split()},search=r['search'] or None,**({'background':True} if r['bg'] else {})));keep.append(k)
    # cells of dropped objects go to whatever surrounds them
    for y,x in zip(*np.where(cell<0)):
        w=cell[max(0,y-4):y+5,max(0,x-4):x+5];w=w[w>=0];cell[y,x]=np.bincount(w).argmax()
    m={k:n for n,k in enumerate(keep)};flat=[m[v] for v in cell.flatten()];s='';j=0
    while j<len(flat):
        e=j
        while e<len(flat) and flat[e]==flat[j]: e+=1
        s+=CH[flat[j]]+(str(e-j) if e-j>1 else '');j=e
    c['items']=items;out[c['id']]=s
    if c['id'] in ALT: a,b2=ALT[c['id']];c['alt']=c['alt'].replace(a,b2)
    c['rights']='cleared'
    src=f"blurred/{c['id']}.jpg";src=src if os.path.exists(src) else f"photos/{c['id']}.jpg";shutil.copy(src,APP+c.get('photo').join(['public/','']))
    new.append(c)
json.dump(new,open(D,'w'),indent=1,ensure_ascii=False);json.dump(out,open(APP+'src/data/outlines.json','w'),indent=0)
for f in os.listdir(APP+'public/rooms'):
    if f[:-4] not in rooms: os.remove(APP+'public/rooms/'+f);print('removed',f)
print(len(new),'rooms',sum(len(c['items']) for c in new),'objects',os.path.getsize(APP+'src/data/outlines.json')//1024,'KB outlines',os.path.getsize(D)//1024,'KB deck')
