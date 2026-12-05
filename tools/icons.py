# Disegna le icone di kwGames (mochi rosa con stella) in assets/: python3 tools/icons.py assets
import sys
from PIL import Image, ImageDraw
def icon(size, maskable, path):
    S=size*4  # supersample
    im=Image.new('RGBA',(S,S),(0,0,0,0))
    d=ImageDraw.Draw(im)
    bg=(43,24,70,255)
    if maskable: d.rectangle([0,0,S,S],fill=bg)
    else: d.rounded_rectangle([0,0,S-1,S-1],radius=int(S*.22),fill=bg)
    # dots pattern
    for y in range(0,S,int(S/8)):
        for x in range(0,S,int(S/8)):
            r=S*.012; d.ellipse([x+S/16-r,y+S/16-r,x+S/16+r,y+S/16+r],fill=(66,44,104,255))
    sc=.62 if maskable else .78
    cx,cy=S/2,S/2+S*.04*sc
    w,h=S*sc,S*sc*.78
    # mochi body
    d.ellipse([cx-w/2,cy-h/2,cx+w/2,cy+h/2],fill=(255,140,192,255))
    d.ellipse([cx-w/2+w*.08,cy-h/2+h*.06,cx+w/2-w*.08,cy+h/2-h*.2],fill=(255,170,210,255))
    # eyes
    er=w*.055
    for ex in (cx-w*.18,cx+w*.18):
        d.ellipse([ex-er,cy-er*1.3,ex+er,cy+er*1.3],fill=(43,24,70,255))
        d.ellipse([ex-er*.35,cy-er*1.0,ex+er*.25,cy-er*.3],fill=(255,255,255,255))
    # blush
    br=w*.07
    for bx in (cx-w*.3,cx+w*.3):
        d.ellipse([bx-br,cy+h*.12-br*.55,bx+br,cy+h*.12+br*.55],fill=(255,96,150,255))
    # smile
    d.arc([cx-w*.06,cy+h*.02,cx+w*.06,cy+h*.16],20,160,fill=(43,24,70,255),width=int(S*.012))
    # star
    import math
    sx,sy,R=cx+w*.36,cy-h*.48,S*.075*sc/0.78
    pts=[]
    for i in range(10):
        a=-math.pi/2+i*math.pi/5; r=R if i%2==0 else R*.45
        pts.append((sx+r*math.cos(a),sy+r*math.sin(a)))
    d.polygon(pts,fill=(255,216,74,255))
    im=im.resize((size,size),Image.LANCZOS)
    if path.endswith('180.png'):  # apple: opaque
        o=Image.new('RGB',(size,size),bg[:3]); o.paste(im,mask=im); im=o
    im.save(path,optimize=True)
out=sys.argv[1]
icon(192,False,out+'/icon-192.png')
icon(512,False,out+'/icon-512.png')
icon(512,True,out+'/icon-maskable-512.png')
icon(180,True,out+'/icon-180.png')
