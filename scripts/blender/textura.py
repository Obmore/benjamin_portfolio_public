"""Textures for the workbench model: cutting mat, scope screen, charging-post display.

Run from a working folder that has a tex/ subfolder: python textura.py (needs Pillow).
"""
import math
from PIL import Image, ImageDraw, ImageFont

# cutting mat: dark green-grey with a dot grid and a ruler edge
W,H=4400,1900
im=Image.new('RGB',(W,H),(14,17,16)); d=ImageDraw.Draw(im)
step=40
for y in range(step,H,step):
    for x in range(step,W,step):
        big = (x//step)%5==0 and (y//step)%5==0
        r=3 if big else 1.6
        c=(70,78,74) if big else (44,50,48)
        d.ellipse((x-r,y-r,x+r,y+r),fill=c)
for x in range(0,W,step):
    d.line((x,H-30,x,H-(14 if (x//step)%5 else 0)-30),fill=(60,66,63),width=2)
im.save('tex/alatet.png')
# instrument screen: grid + cyan waveform
W,H=1100,680
im=Image.new('RGB',(W,H),(4,10,12)); d=ImageDraw.Draw(im)
for i in range(1,10): d.line((i*W/10,0,i*W/10,H),fill=(18,40,46),width=2)
for j in range(1,8): d.line((0,j*H/8,W,j*H/8),fill=(18,40,46),width=2)
pts=[(x, H*0.42 - (110*math.sin(x/38)*math.exp(-((x-W*0.55)/330)**2) + 18*math.sin(x/7))) for x in range(0,W,2)]
for wd,col in ((14,(20,70,80)),(7,(60,170,190)),(3,(190,240,248))): d.line(pts,fill=col,width=wd,joint='curve')
pts2=[(x, H*0.78 + 26*(1 if math.sin(x/60)>0 else -1)) for x in range(0,W,2)]
for wd,col in ((8,(70,55,20)),(3,(242,184,75))): d.line(pts2,fill=col,width=wd)
f=ImageFont.load_default(size=26)
d.text((24,18),'CH1 200mV  5ms/div',fill=(111,211,232),font=f); d.text((W-250,18),'f = 49.98 Hz',fill=(111,211,232),font=f)
im.save('tex/muszer.png')
# charging post display
W,H=400,690
im=Image.new('RGB',(W,H),(6,8,8)); d=ImageDraw.Draw(im)
f2=ImageFont.load_default(size=44); f3=ImageFont.load_default(size=30)
d.rounded_rectangle((40,60,360,300),radius=30,outline=(123,216,176),width=8)
d.rounded_rectangle((60,80,60+int(280*0.72),280),radius=18,fill=(123,216,176))
d.text((40,340),'72 %',fill=(244,236,221),font=f2)
for k,t in enumerate(['1  ●  töltés','2  ○  szabad','3  ●  töltés']): d.text((40,430+k*60),t,fill=(187,175,153),font=f3)
im.save('tex/oszlop.png')
