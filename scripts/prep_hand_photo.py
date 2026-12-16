# Cuts the generated hand photo out of its white backdrop (keeping the soft shadow as
# transparency) and paints the green display black. Usage: prep_hand.py in.png out.webp
import sys, numpy as np
from PIL import Image, ImageFilter
im=Image.open(sys.argv[1]).convert('RGB'); a=np.asarray(im).astype(np.float32)
r,g,b=a[...,0],a[...,1],a[...,2]
green=(g>r+50)&(g>b+50)
d=255-a.min(axis=2)                       # distance from white
T=70.0
light=d<T
h,w=d.shape
# Backdrop = light pixels connected to the picture's border (grown outwards step by step).
bg=np.zeros((h,w),bool)
bg[0,:]=light[0,:]; bg[-1,:]=light[-1,:]; bg[:,0]=light[:,0]; bg[:,-1]=light[:,-1]
bg|=d<8                                   # pure white pockets closed in by the fingers
while True:
    g2=bg.copy()
    g2[1:,:]|=bg[:-1,:]; g2[:-1,:]|=bg[1:,:]; g2[:,1:]|=bg[:,:-1]; g2[:,:-1]|=bg[:,1:]
    g2&=light
    if (g2==bg).all(): break
    bg=g2
alpha=np.ones((h,w),np.float32)
alpha[bg]=np.clip((d[bg]-10)/(T-10),0,1)   # the backdrop is slightly off-white: treat that as fully clear
# soften the cut by one pixel
alpha=np.asarray(Image.fromarray((alpha*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32)/255
alpha[~bg & (alpha>0.98)]=1
al=np.clip(alpha,1e-3,1)[...,None]
rgb=np.where(bg[...,None], np.clip((a-(1-al)*255)/al,0,255), a)
rgb[green]=(5,5,7)
out=np.dstack([rgb,alpha*255]).astype(np.uint8)
Image.fromarray(out,'RGBA').save(sys.argv[2],'WEBP',quality=76,alpha_quality=80,method=6)
print('transparent share',round(float((alpha<0.05).mean()),3))
