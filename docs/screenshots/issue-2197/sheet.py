import glob
from PIL import Image, ImageDraw, ImageFont
F=lambda s: ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',s)
navies=[('0','consortium','Consortium',45),('1','commune','Commune',38),('2','directorate','Directorate',45),('3','knights','Knights',45)]
rows=[('A','As built'),('B','Its own hull cuts nothing'),('C','A new bow lamp, at the floor ahead'),('D','A work light, at the floor under its bow')]
boxes={'near':(330,60,1530,860),'close':(0,300,1200,1000)}
for cam,box in boxes.items():
    for n,slug,name,work in navies:
        w,h=(box[2]-box[0])*3//4,(box[3]-box[1])*3//4
        o=Image.new('RGB',(w*2+6,(h+6)*4-6),(60,66,84))
        for c,(state,sig) in enumerate((('rest',18),('work',work))):
            for r,(k,label) in enumerate(rows):
                f=glob.glob('.dev-loop/harv/gpu/%s/*-%s-%s-%s.png'%(n,state,k,cam)); assert len(f)==1,f
                with Image.open(f[0]) as im: t=im.convert('RGB').crop(box).resize((w,h),Image.LANCZOS)
                d=ImageDraw.Draw(t); s='%s. %s · %s, SIG %d'%(k,label,'at rest' if state=='rest' else 'at work',sig)
                d.rectangle((0,0,d.textlength(s,font=F(24))+20,38),fill=(5,6,16)); d.text((10,3),s,font=F(24),fill='white')
                o.paste(t,(c*(w+6),r*(h+6)))
        o.save('docs/screenshots/issue-2197/gpu/%s-%s.jpg'%(slug,cam),quality=93,subsampling=0)
