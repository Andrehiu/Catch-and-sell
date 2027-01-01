import base64,io,json,os,re
REPO=os.environ['REPO']  # path of the game's folder
from PIL import Image
def u(im,q=88): b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
A={'bg':u(Image.open('out/bg.png').convert('RGB'),90),'boat':u(Image.open('out/boat.png')),'kelp':u(Image.open('out/kelp.png'))}
for f in ['giant_trevally','mangrove_jack','yellowstripe_scad']:
    s=Image.new('RGBA',(4800,225))
    for i in range(12): s.paste(Image.open(f'out/f_{f}_{i:02d}.png'),(i*400,0))
    A[f]=u(s,86); A[f+'_one']=u(Image.open(f'out/f_{f}_00.png'),90)
h=open('proto.src.html').read().replace('@ART',json.dumps(A))
h=re.sub(r'@(coin|ic_\w+)',lambda m:'data:image/webp;base64,'+base64.b64encode(open(f'{REPO}/public/art/{m[1]}.webp','rb').read()).decode(),h)
open('index.html','w').write(h); print(len(h)//1024,'KB')
