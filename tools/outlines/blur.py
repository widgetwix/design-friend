import cv2,numpy as np
from PIL import Image
# room: {item: (inset share of the frame's short side, blur strength)}
A={'c31':{'frame':.12},'c35':{'art':.06},'c37':{'poster':.06},'c38':{'portrait':.12,'pictures':.12},
'c46':{'art':.1,'smallart':.12},'c47':{'photos':.1},'c49':{'art':.05,'frame':.06,'right':.08},
'c50':{'poster':.1},'c52':{'portraits':.09},'c53':{'hanging':.03},'c54':{'art':.02},'c56':{'calendar':.05,'record':.03}}
EXTRA={}
QUADS=[('c46',[[192,80],[224,72],[224,101],[192,106]],0),('c46',[[144,160],[168,159],[168,182],[144,182]],0),('c50',[[21,84],[42,84],[42,119],[21,119]],1),('c53',[[118,177],[175,177],[175,242],[118,242]],0)]
crops=[]
for r,its in A.items():
    im=cv2.imread(f'photos/{r}.jpg');H,W=im.shape[:2];z=np.load(f'out/{r}.npz');ids=list(z['ids']);out=im.copy()
    for it,ins in its.items():
        m=(z['lab']==ids.index(it)).astype(np.uint8)
        n,cc,st,_=cv2.connectedComponentsWithStats(m)
        # pieces of one picture split by something in front are joined
        for k in range(1,n):
            if st[k,4]<60: continue
            one=cv2.resize((cc==k).astype(np.uint8)*255,(W,H),interpolation=cv2.INTER_LINEAR)
            c=max(cv2.findContours((one>127).astype(np.uint8),0,2)[0],key=cv2.contourArea);hull=cv2.convexHull(c)
            full=np.zeros((H,W),np.uint8);cv2.fillPoly(full,[hull],255)
            if (r,it) in EXTRA:
                full[:]=0;cv2.fillPoly(full,[(np.array(EXTRA[(r,it)].pop(0) if EXTRA[(r,it)] else [[0,0]],float)*W/300).astype(np.int32)],255)
                if not full.any(): continue
            short=min(cv2.minAreaRect(c)[1]);d=max(2,int(short*ins))
            pad=cv2.copyMakeBorder(full,1,1,1,1,cv2.BORDER_CONSTANT)[1:-1,1:-1]
            # pictures that run off the photo keep their blur to its edge
            big=cv2.copyMakeBorder(full,40,40,40,40,cv2.BORDER_REPLICATE)
            inner=cv2.erode(big,np.ones((2*d+1,2*d+1),np.uint8))[40:-40,40:-40]
            bgk=[i for i,nm in enumerate(ids) if nm in('walls','backwall','opening')];wallm=cv2.resize(np.isin(z['lab'],bgk).astype(np.uint8)*255,(W,H),interpolation=cv2.INTER_NEAREST);one2=cv2.max(one,wallm);vis=cv2.dilate((one2>127).astype(np.uint8)*255,np.ones((3,3),np.uint8));inner=cv2.min(inner,vis)
            s=max(6,short*.13)
            # blur only from the picture's own pixels, so the frame does not bleed in
            w=(inner>127).astype(np.float32);x,y,ww,hh=cv2.boundingRect(inner);p=int(3*s);x0,y0,x1,y1=max(0,x-p),max(0,y-p),min(W,x+ww+p),min(H,y+hh+p)
            a=out[y0:y1,x0:x1].astype(np.float32);wc=w[y0:y1,x0:x1]
            num=cv2.GaussianBlur(a*wc[...,None],(0,0),s);den=cv2.GaussianBlur(wc,(0,0),s)[...,None]
            b=num/np.maximum(den,1e-3);al=cv2.GaussianBlur(wc,(0,0),1.2)[...,None]*np.maximum(wc[...,None],0)
            out[y0:y1,x0:x1]=np.clip(a*(1-al)+b*al,0,255).astype(np.uint8)
            q=40;X0,Y0,X1,Y1=max(0,x-q),max(0,y-q),min(W,x+ww+q),min(H,y+hh+q)
            pr=np.hstack([im[Y0:Y1,X0:X1],out[Y0:Y1,X0:X1]]);f=260/pr.shape[0];crops.append((f'{r} {it}',cv2.resize(pr,None,fx=f,fy=f,interpolation=cv2.INTER_AREA)))
    for rr,q,leaf in QUADS:
        if rr!=r: continue
        k=W/300;w=np.zeros((H,W),np.uint8);cv2.fillPoly(w,[(np.array(q)*k).astype(np.int32)],255)
        if leaf: o=out.astype(int);w[(o[...,1]>o[...,2]+4)]=0;w=cv2.morphologyEx(w,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
        else:
            ok=[i for i,nm in enumerate(ids) if nm in('art','hanging','backwall','walls')];w=cv2.min(w,cv2.resize(np.isin(z['lab'],ok).astype(np.uint8)*255,(W,H),interpolation=cv2.INTER_NEAREST))
        w=w.astype(np.float32)/255;s=(18 if leaf else 24);a=out.astype(np.float32);f=cv2.GaussianBlur(a*w[...,None],(0,0),s)/np.maximum(cv2.GaussianBlur(w,(0,0),s),1e-3)[...,None]
        al=(cv2.GaussianBlur(w,(0,0),1)*w)[...,None];out=np.clip(a*(1-al)+f*al,0,255).astype(np.uint8)
    cv2.imwrite(f'blurred/{r}.jpg',out,[1,92])
rows=[];row=[];w=0
for n,c in crops:
    cv2.putText(c,n,(4,14),0,.45,(0,0,255),1)
    if w+c.shape[1]>1800: rows.append(row);row=[];w=0
    row.append(c);w+=c.shape[1]
rows.append(row)
S=np.full((264*len(rows),1800,3),255,np.uint8)
for i,ro in enumerate(rows):
    x=0
    for c in ro: c=c[:260,:1800-x];S[i*264:i*264+260,x:x+c.shape[1]]=c;x+=c.shape[1]
cv2.imwrite('v2.jpg',S,[1,88]);print(S.shape)
