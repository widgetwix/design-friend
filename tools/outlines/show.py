import sys,numpy as np,cv2,glob,colorsys
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.load_default(12)
def draw(r):
    z=np.load(f'out/{r}.npz');lab=z['lab'];ids=z['ids'];im=cv2.cvtColor(cv2.resize(cv2.imread(f'photos/{r}.jpg'),(600,840)),cv2.COLOR_BGR2RGB)
    col=np.array([[int(255*c) for c in colorsys.hsv_to_rgb((i*.381)%1,1,1)] for i in range(len(ids))])
    o=(im*.55+col[lab]*.45).astype(np.uint8)
    ed=np.zeros(lab.shape,bool);ed[:-1]|=lab[1:]!=lab[:-1];ed[:,:-1]|=lab[:,1:]!=lab[:,:-1];o[ed]=255
    p=Image.fromarray(o);d=ImageDraw.Draw(p)
    for i,n in enumerate(ids):
        m=(lab==i).astype(np.uint8)
        if m.sum()<20: continue
        dt=cv2.distanceTransform(cv2.copyMakeBorder(m,1,1,1,1,cv2.BORDER_CONSTANT),cv2.DIST_L2,3);y,x=np.unravel_index(dt.argmax(),dt.shape);w=d.textlength(str(n),font=f)
        d.rectangle([x-w/2-2,y-7,x+w/2+2,y+7],fill=(0,0,0));d.text((x-w/2,y-7),str(n),fill='white',font=f)
    d.text((3,3),r,fill='white',font=f);return p
rs=sys.argv[2:]
S=Image.new('RGB',(605*3,845*((len(rs)+2)//3)),'white')
for i,r in enumerate(rs): S.paste(draw(r),(i%3*605,i//3*845))
S.save(sys.argv[1],quality=85)
