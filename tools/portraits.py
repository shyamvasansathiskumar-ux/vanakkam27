"""Crops cut-out portraits (ph/cut, sources in ph/in) to one 4:5 frame. Writes webp without metadata."""
import glob,os,cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
casc=cv2.CascadeClassifier('tools/hc/cv2/data/haarcascade_frontalface_default.xml')
for f in sorted(glob.glob('ph/cut/*.png')):
    k=os.path.basename(f)[:-4]; im=np.array(Image.open(f).convert('RGBA')); src=np.array(Image.open('ph/in/'+k+'.png').convert('RGB'))
    a=im[...,3].astype(np.float32)/255; h,w=a.shape; solid=a>.5
    lab,n=nd.label(solid)
    if n>1: solid=lab==(1+int(np.argmax(nd.sum(solid,lab,range(1,n+1)))))
    solid=nd.binary_fill_holes(nd.binary_closing(solid,iterations=max(2,w//70)))
    near=nd.binary_dilation(solid,iterations=max(2,w//200)); a2=np.clip((a-.3)/.5,0,1)*near
    core=nd.binary_erosion(solid,iterations=max(2,w//110)); a2=np.maximum(a2,cv2.GaussianBlur(core.astype(np.float32),(0,0),max(1,w/400)))
    c=casc.detectMultiScale(cv2.cvtColor(src,cv2.COLOR_RGB2GRAY),1.1,5,minSize=(w//8,w//8))
    if not len(c): print('NOFACE',k); continue
    c=max(c,key=lambda z:z[2]); bw=c[2]*.84; cx=c[0]+c[2]/2; top=np.argmax(solid.any(1))
    fw=min(bw/.40,w,(h-top)/.94/1.25); fh=fw*1.25; y0=top-fh*.06
    if y0+fh>h: y0=h-fh
    x0=min(max(cx-fw/2,0),w-fw)
    if fw>=w*.98: x0=(w-fw)/2
    OW,OH=520,650; s=OW/fw; pm=np.dstack([src,(a2*255).astype(np.uint8)]).astype(np.float32); pm[...,:3]*=pm[...,3:]/255
    out=np.clip(cv2.warpAffine(pm,np.float32([[s,0,-x0*s],[0,s,-y0*s]]),(OW,OH),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC),0,255)
    al=np.maximum(out[...,3:],1); out[...,:3]=np.clip(out[...,:3]*255/al,0,255)
    Image.fromarray(out.astype(np.uint8),'RGBA').save(f'ph/out/{k}.webp',quality=78,method=6)
