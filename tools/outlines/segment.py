import sys,re,json,os,warnings;warnings.filterwarnings('ignore')
sys.path.insert(0,'/home/claude/seg/MobileSAM')
import torch,cv2,numpy as np
from mobile_sam import sam_model_registry,SamPredictor
sd=torch.load('/home/claude/seg/MobileSAM/weights/mobile_sam.pt',map_location='cpu',weights_only=True)
m=sam_model_registry['vit_t'](checkpoint=None);m.load_state_dict(sd);m.eval();P=SamPredictor(m)
only=sys.argv[1:]
rooms={};cur=None
for f in sorted(os.listdir('/home/claude/seg/rooms')):
    if not f.endswith('.txt'): continue
    for ln in open('/home/claude/seg/rooms/'+f):
        ln=ln.rstrip('\n')
        if not ln or ln[0]=='#': continue
        if ln[0]=='@': cur=ln[1:];rooms[cur]=[];continue
        a=(ln.split(';')+['']*6)[:6];rooms[cur].append(a)
os.makedirs('/home/claude/seg/out',exist_ok=True)
for rid,items in rooms.items():
    if only and rid not in only: continue
    im=cv2.imread(f'/home/claude/seg/photos/{rid}.jpg');H,W=im.shape[:2];s=W/300
    P.set_image(cv2.cvtColor(im,cv2.COLOR_BGR2RGB))
    S=2;lab=np.full((420*S,300*S),-1,np.int16)   # label map at 600x840
    ids=[]
    for iid,name,where,lean,search,flag in items:
        if iid not in ids: ids.append(iid)
        k=ids.index(iid);full=np.zeros((420*S,300*S),np.uint8)
        pts=[tuple(map(float,q[1:].split(','))) +(1 if q[0]=='+' else 0,) for q in flag.split() if q and q[0] in '+-']
        parts=[p.strip() for p in re.split(r'\s*/\s*',where)]
        for p in parts:
            if p.startswith('P'):
                c=np.array([list(map(float,q.split(','))) for q in p[1:].split()])
                cv2.fillPoly(full,[np.round(c*S).astype(np.int32)],1)
            else:
                b=np.array(list(map(float,p.split(','))));mine=[q for q in pts if b[0]-2<=q[0]<=b[2]+2 and b[1]-2<=q[1]<=b[3]+2]
                kw={}
                if mine: kw=dict(point_coords=np.array([[q[0]*s,q[1]*s] for q in mine]),point_labels=np.array([q[2] for q in mine]))
                ms,sc,_=P.predict(box=b*s,multimask_output=False,**kw)
                mk=cv2.resize(ms[0].astype(np.uint8),(300*S,420*S),interpolation=cv2.INTER_AREA)
                e=np.round(np.array([b[0]-1.5,b[1]-1.5,b[2]+1.5,b[3]+1.5])*S).astype(int);box=np.zeros_like(mk);box[max(0,e[1]):e[3],max(0,e[0]):e[2]]=1
                mk&=box;frac=mk.sum()/max(1,box.sum())
                if frac<.12: print(rid,iid,'thin mask',round(float(frac),2),'score',round(float(sc[0]),2))
                full|=cv2.morphologyEx(mk,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
        lab[full>0]=k
    np.savez_compressed(f'/home/claude/seg/out/{rid}.npz',lab=lab,ids=np.array(ids))
    print(rid,len(ids),'objects, unlabelled',round(float((lab<0).mean()),3),'tiny:',[i for n,i in enumerate(ids) if (lab==n).sum()<60*S*S/4])
