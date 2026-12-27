import json,re,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
D=json.load(open('/home/claude/design-friend/src/data/deck.json'));O=json.load(open('/home/claude/design-friend/src/data/outlines.json'))
CH='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';f=ImageFont.load_default(11);T=[]
for c in D:
    a=[]
    for l,r in re.findall(r'([A-Za-z])(\d*)',O[c['id']]): a+= [CH.index(l)]*(int(r) if r else 1)
    lab=np.array(a).reshape(210,150);im=cv2.imread(f"photos/{c['id']}.jpg")[:,:,::-1];k=im.shape[1]/300
    for n,i in enumerate(c['items']):
        if i.get('background'): continue
        m=(lab==n).astype(np.uint8);ys,xs=np.where(m);l,t,r,b=xs.min()*2,ys.min()*2,xs.max()*2+2,ys.max()*2+2
        s=max(r-l,b-t,30)*1.5;cx,cy=(l+r)/2,(t+b)/2;x0,y0=cx-s/2,cy-s/2
        M=np.float32([[150/(s*k),0,-x0*150/s],[0,150/(s*k),-y0*150/s]]);cr=cv2.warpAffine(im,M,(150,150),flags=cv2.INTER_AREA,borderValue=(230,230,230))
        M2=np.float32([[150/(s/2),0,-x0*150/s],[0,150/(s/2),-y0*150/s]]);mm=cv2.warpAffine(m,M2,(150,150),flags=cv2.INTER_NEAREST)
        cs,_=cv2.findContours(mm,0,2);cr=cr.copy();cv2.drawContours(cr,cs,-1,(255,0,80),1);T.append((c['id'],i['name'],cr))
print(len(T))
per=12*7
for p in range(0,len(T),per):
    S=Image.new('RGB',(12*154,7*184),'white');d=ImageDraw.Draw(S)
    for j,(r,n,cr) in enumerate(T[p:p+per]):
        x,y=j%12*154,j//12*184;S.paste(Image.fromarray(cr),(x,y));w=n.split();ln='';row=0
        for q in [r]+w:
            if d.textlength(ln+' '+q,font=f)>150: d.text((x+1,y+151+row*14),ln,fill='black',font=f);ln=q;row+=1
            else: ln=(ln+' '+q).strip()
        d.text((x+1,y+151+row*14),ln,fill='black',font=f)
    S.save(f'n{p//per}.jpg',quality=88)
