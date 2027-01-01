"""Packs the rendered toys (out/*.png) into the game's pictures: REPO=<the game's folder> python pack.py. Needs Pillow."""
import glob,json,os
from PIL import Image
OUT=os.environ['REPO']+'/public/art/'; n=0
def save(im,name,q): global n; im.save(OUT+name+'.webp','WEBP',quality=q,method=6); n+=os.path.getsize(OUT+name+'.webp')
def fit(im,w,h): im=im.crop(im.getbbox()); k=min(w/im.width,h/im.height); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); o=Image.new('RGBA',(w,h)); o.paste(im,((w-im.width)//2,h-im.height)); return o
for id in json.load(open('fish.json')):
    if os.path.exists(f'out/still_{id}.png'): im=Image.open(f'out/still_{id}.png'); save(im,f'fish_{id}',86); save(im.resize((224,126),Image.LANCZOS),f'fish_{id}_s',86)
    f=[f'out/swim_{id}_{k}.png' for k in range(8)]
    if all(map(os.path.exists,f)):
        s=Image.new('RGBA',(288*4,162*2))
        for k,p in enumerate(f): s.paste(Image.open(p),(k%4*288,k//4*162))
        save(s,f'swim_{id}',80)
for p in glob.glob('out/bg_*.png'):
    a=p[7:-4]; bg=Image.open(p).convert('RGB'); save(bg,f'scene_{a}',84); fr=Image.open(f'out/front_{a}.png') if os.path.exists(f'out/front_{a}.png') else None
    if fr: bg.paste(fr,(0,0),fr)
    save(bg.resize((240,519),Image.LANCZOS),f'thumb_{a}',82)
for p in glob.glob('out/front_*.png'): # only the strips at the sides hold plants
    f=Image.open(p); o=Image.new('RGBA',(240,480)); o.paste(f.crop((0,740,120,1220)),(0,0)); o.paste(f.crop((660,740,780,1220)),(120,0)); save(o,p[4:-4],84)
for t,name in enumerate(['','skiff','riverboat','icebreaker','cruiser','submersible']):
    if os.path.exists(f'out/boat_{t}.png'): save(Image.open(f'out/boat_{t}.png').resize((650,560),Image.LANCZOS),f'angler_{t}',88)
    if name and os.path.exists(f'out/ship_{t}.png'): save(fit(Image.open(f'out/ship_{t}.png'),500,300),f'boat_{name}',88)
print(n//1024,'KB')
