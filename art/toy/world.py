import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kit; from kit import *
kit.reset(); S=kit.S; R=random.Random(7); HERE=os.path.dirname(os.path.abspath(__file__))+'/out/'; os.makedirs(HERE,exist_ok=True)
what=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1; SM=int(sys.argv[3]) if len(sys.argv)>3 else 32
# camera: horizon at 235 px, waterline of the cut at 315 px, 100 px per unit there
cam=bpy.data.cameras.new('c'); c=bpy.data.objects.new('c',cam); S.collection.objects.link(c); S.camera=c; c.location=(0,-10,.8); c.rotation_euler=(math.pi/2,0,0)
cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=36*1000/390; cam.shift_y=-187/390; cam.clip_end=500
sun=bpy.data.lights.new('s','SUN'); sun.energy=3.1; sun.angle=math.radians(14); sun.color=(1,.93,.80); so=bpy.data.objects.new('s',sun); S.collection.objects.link(so); so.rotation_euler=(math.radians(42),math.radians(24),0)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; N=nt.nodes; L=nt.links; bg=N['Background']
tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Window'],sp.inputs[0]); sky=ramp(nt,[(.70,'#FFF0D2'),(.765,'#D9F1EC'),(.86,'#A5DDEE'),(1,'#7CC6E8')],'LINEAR'); L.new(sp.outputs['Y'],sky.inputs[0])
b2=N.new('ShaderNodeBackground'); L.new(sky.outputs[0],b2.inputs[0]); bg.inputs[0].default_value=lin('#CFE9F7'); bg.inputs[1].default_value=.72
lp=N.new('ShaderNodeLightPath'); mx=N.new('ShaderNodeMixShader'); L.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); L.new(bg.outputs[0],mx.inputs[1]); L.new(b2.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['World Output'].inputs[0])

def angler(wet=True):
    """Everyone aboard. Returns objects around the boat's own origin (waterline)."""
    o=[]; wood=mat('#C98B5A',.5,bump=.15,bscale=9,wet=wet); cream=mat('#FFF1D6',.45,wet=wet); red=mat('#E8755A',.45,wet=wet); inner=mat('#A56B45',.6)
    # hull: rounded dinghy
    nu,nv=36,14; v=[];f=[]
    def sec(u,k,inset=0):
        hw=(.40-inset)*(1-abs(u)**2.6)**.55 if abs(u)<1 else 0; top=.27+.15*u*u+.05*max(0,u)**2; bot=-.19+.17*abs(u)**3+inset
        a=math.pi*k; return (u*(1.02-inset),-hw*math.cos(a)*(1 if True else 1),top-(top-bot)*(math.sin(a)**.62))
    for i in range(nu+1):
        u=-1+2*i/nu; u=max(-.999,min(.999,u))
        for j in range(nv+1): v.append(sec(u,j/nv))
    for i in range(nu):
        for j in range(nv): a=i*(nv+1)+j; f.append((a,a+1,a+nv+2,a+nv+1))
    me=mesh(v,f); h=add(me,wood); me.materials.append(red); me.materials.append(cream); me.materials.append(inner)
    for p in me.polygons:
        t=(p.index%nv+.5)/nv; d=min(t,1-t)*2; p.material_index=2 if d<.16 else (0 if d<.72 else 1)
    s=h.modifiers.new('so','SOLIDIFY'); s.thickness=.05; s.offset=-1 ; x=h.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=1; o.append(h)
    for sgn in (0,1): o.append(tube([Vector(sec(max(-.999,min(.999,-1+2*i/18)),sgn))+Vector((0,0,.012)) for i in range(19)],.036,cream))
    o.append(box((.34,0,.17),(.16,.62,.04),inner,.015)); o.append(box((-.1,0,.16),(.2,.68,.05),inner,.015))
    # life ring on the side
    bm_r=[Vector((-.60+.115*math.cos(a),-.39-.0*a,.10+.115*math.sin(a))) for a in [i/16*math.tau for i in range(17)]]
    for k in range(4): o.append(tube(bm_r[k*4:k*4+5],.036,cream if k%2 else red))
    # cooler
    o+= [box((-.50,.02,.33),(.36,.32,.28),mat('#7EC6DA',.4),.05),box((-.50,.02,.49),(.40,.36,.08),mat('#FFF8EA',.4),.035),tube([(-.62,-.1,.5),(-.62,-.1,.62),(-.38,-.1,.62),(-.38,-.1,.5)],.018,mat('#FFF8EA',.4))]
    o.append(ball((-.36,.05,.56),.05,mat('#FFB35C',.4))) # a little float on the lid
    # the angler, built facing the camera, then turned towards the rod
    p=[]; skin=mat('#FFD3AE',.5,sss=.25); coat=mat('#EE8263',.7,bump=.12,bscale=60); hair=mat('#7A4B35',.6); yel=mat('#FFD166',.65,bump=.1,bscale=70); straw=mat('#F6D98F',.7,bump=.35,bscale=45); band=mat('#D9573F',.5); dark=mat('#2E211C',.15,coat=1); white=mat('#FFFFFF',.3,emit=.5); pink=mat('#FF9E8C',.7); blue=mat('#4F8FB0',.65,bump=.1,bscale=60)
    p.append(lathe([(0,0),(.17,0),(.215,.05),(.225,.14),(.20,.26),(.155,.37),(.10,.43),(0,.45)],coat,loc=(0,0,.12)))
    p.append(lathe([(0,0),(.20,0),(.235,.05),(.238,.12),(.225,.18),(.21,.185)],blue,loc=(0,0,.10)))
    for sx in (-1,1): p.append(tube([(sx*.1,-.20,.28),(sx*.1,-.20,.42),(sx*.09,-.14,.54)],.02,blue)); p.append(ball((sx*.1,-.222,.31),.022,yel))
    p.append(lathe([(.10,-.035),(.15,-.03),(.165,0),(.15,.035),(.10,.04)],yel,loc=(0,0,.565)))
    p.append(blob([((.05,-.16,.53),.05),((.08,-.19,.47),.042),((.10,-.20,.42),.034)],yel,.012,4))
    hz=.83
    p.append(ball((0,0,hz),.265,skin,(1,.95,.93)))
    p.append(blob([((.25*math.sin(a),.25*math.cos(a)*.95+.01,hz+dz),.085) for a in [x/9*2.5-1.25 for x in range(10)] for dz in (-.06,.05,.14)]+[((sx*.235,-.05,hz+.02),.065) for sx in(-1,1)]+[((sx*.24,-.02,hz-.08),.05) for sx in(-1,1)],hair,.02,8))
    for sx in (-1,1):
        p.append(ball((sx*.10,-.237,hz-.005),.036,dark,(.82,.45,1.2))); p.append(ball((sx*.10+.012,-.254,hz+.018),.0105,white)); p.append(ball((sx*.172,-.196,hz-.075),.04,pink,(1,.35,.62),(0,0,sx*.7)))
    p.append(ball((0,-.262,hz-.045),.022,mat('#F9B48D',.5,sss=.2),(1.1,.8,.85)))
    p.append(tube([(-.042,-.240,hz-.098),(0,-.243,hz-.118),(.042,-.240,hz-.098)],.0075,mat('#A5483C',.5)))
    p.append(lathe([(0,.0),(.25,0),(.33,-.012),(.43,-.045),(.445,-.038),(.43,-.022),(.33,.016),(.262,.03),(.25,.10),(.215,.19),(.13,.235),(0,.245)],straw,loc=(0,.03,hz+.125),rot=(-.10,.05,0),wob=.02))
    p.append(lathe([(.262,.028),(.274,.035),(.266,.085),(.25,.09)],band,loc=(0,.03,hz+.125),rot=(-.10,.05,0),wob=0))
    for sx,hx,hy,hzz in ((-1,.045,-.40,.335),(1,.0,-.47,.40)):
        p.append(tube([(sx*.15,-.02,.47),(sx*.27,-.12,.38),(sx*.18,-.30,.32),(hx+sx*.01,hy+.03,hzz)],.068,coat,[1,1.05,.95,.8])); p.append(ball((hx,hy,hzz),.062,skin))
    e=parent(p,loc=(.10,0,.06),rot=(0,0,math.radians(36))); o.append(e)
    return o,p

def scenery():
    u=lambda *a,**k: mat(*a,under=True,**k)
    # top water
    v=[];f=[];nx,ny=90,120
    for j in range(ny+1):
        y=.0+70*(j/ny)**2.6
        for i in range(nx+1): x=(i/nx-.5)*(6+y*.9); v.append((x,y,.022*noise.noise(Vector((x*1.5,y*1.1,0)))*min(1,y*3+.0)))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; f.append((a,a+1,a+nx+2,a+nx+1))
    m=bpy.data.materials.new('sea'); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; g=n.nodes.new('ShaderNodeNewGeometry'); s=n.nodes.new('ShaderNodeSeparateXYZ'); n.links.new(g.outputs['Position'],s.inputs[0]); mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs[2].default_value=40; n.links.new(s.outputs['Y'],mr.inputs[0])
    r=ramp(n,[(0,'#7FE3D8'),(.06,'#5FD2D2'),(.3,'#49BCD0'),(1,'#9AD9E4')],'LINEAR'); n.links.new(mr.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.22
    nz=n.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=3.2; mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,.55,1); n.links.new(g.outputs['Position'],mp.inputs[0]); n.links.new(mp.outputs[0],nz.inputs['Vector']); bp=n.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.06; n.links.new(nz.outputs[0],bp.inputs['Height']); n.links.new(bp.outputs[0],b.inputs['Normal'])
    o=add(mesh(v,f),m); o.visible_shadow=False
    # back wall of water, lit by itself
    bm=bpy.data.materials.new('wall'); bm.use_nodes=True; n=bm.node_tree; em=n.nodes.new('ShaderNodeEmission'); t=n.nodes.new('ShaderNodeTexCoord'); s=n.nodes.new('ShaderNodeSeparateXYZ'); n.links.new(t.outputs['Window'],s.inputs[0]); r=ramp(n,WATER,'LINEAR'); n.links.new(s.outputs['Y'],r.inputs[0]); n.links.new(r.outputs[0],em.inputs[0]); n.links.new(em.outputs[0],n.nodes['Material Output'].inputs[0])
    wl=add(mesh([(-9,10,-9),(9,10,-9),(9,10,-.02),(-9,10,-.02)],[(0,1,2,3)]),bm,smooth=False); wl.visible_shadow=False; wl.visible_diffuse=False
    # sea floor
    fl=lambda x,y:-2.75+.16*noise.noise(Vector((x*.55,y*.5,3)))+.30*math.exp(-((x-1.6)**2+(y-3)**2)/1.6)+.26*math.exp(-((x+1.9)**2+(y-2.4)**2)/1.5)+.055*y+.02*math.sin(y*9+1.4*math.sin(x*1.7))
    v=[];f=[];nx,ny=110,150
    for j in range(ny+1):
        y=-4.2+14.6*j/ny
        for i in range(nx+1): x=(i/nx-.5)*9; v.append((x,y,fl(x,y)))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; f.append((a,a+1,a+nx+2,a+nx+1))
    add(mesh(v,f),u('#FFE3B0',.8,caustic=.36,bump=.25,bscale=70))
    rock=u('#6E7FB0',.75,col2='#9AD0B0',caustic=.3,bump=.2,bscale=12); rock2=u('#8C78B4',.75,col2='#F0B8C8',caustic=.3,bump=.2,bscale=12)
    def rk(x,y,s,m,sd,h=1): rr=random.Random(sd); blob([((rr.uniform(-.5,.5)*s,rr.uniform(-.35,.35)*s,rr.uniform(0,.55)*s*h),rr.uniform(.3,.5)*s) for _ in range(7)],m,.035*max(.6,s),9,loc=(x,y,fl(x,y)-.05),rough=.12*s,rs=2.2,seed=sd)
    rk(-1.9,2.2,1.0,rock,1,1.9); rk(-2.7,3.6,1.5,rock2,2,2.0); rk(2.05,2.6,1.05,rock2,3,1.7); rk(2.9,4.4,1.6,rock,4,1.9); rk(.55,5.4,1.1,rock,5,1.1); rk(-.9,6.6,1.5,rock2,6,1.3); rk(.25,.55,.26,rock,8,.7); rk(-1.25,.35,.3,rock2,9,.8)
    def branch(x,y,s,c,c2,sd):
        rr=random.Random(sd); B=[]
        def grow(p,d,l,r,k):
            q=p+d*l; B.extend(path(p,q,Vector((rr.uniform(-.05,.05),0,0)),r,r*.86,9)); 
            if k==0: B.append((q,r*1.12)); return
            for a in ((-.55,.5) if k!=2 else (-.7,0,.65)):
                nd=(Matrix.Rotation(a+rr.uniform(-.15,.15),3,'Y')@d); nd.y+=rr.uniform(-.35,.35); grow(q,nd.normalized(),l*.78,r*.84,k-1)
        grow(Vector((0,0,0)),Vector((rr.uniform(-.1,.1),0,1)),.24,.085,2)
        blob([(p*s,r*s) for p,r in B],u(c,.6,col2=c2,sss=.15,caustic=.15),.017*s,5,loc=(x,y,fl(x,y)-.03))
    branch(-1.42,.55,1.75,'#F2605F','#FFA08E',11); branch(1.34,.7,1.8,'#F98F3C','#FFD27E',12); branch(-.62,1.9,1.5,'#EA76B4','#FFBBDD',13); branch(.98,2.3,1.6,'#F2605F','#FFA08E',14); branch(1.95,1.3,1.5,'#A878E4','#DABCFF',15); branch(-1.95,1.7,1.7,'#F9B03C','#FFE08E',16); branch(.10,3.4,1.5,'#A878E4','#DABCFF',17); branch(-1.2,3.2,1.5,'#F2605F','#FFA08E',18)
    def brain(x,y,r,c,c2): ball((x,y,fl(x,y)+r*.25),r,u(c,.65,col2=c2,caustic=.2,bump=1,bscale=7/r*.5),(1,1,.78))
    brain(-.98,.55,.24,'#F2B84B','#FFE29A'); brain(.72,.75,.20,'#8ED0A8','#C9F2CF'); brain(1.72,.2,.24,'#F58CA0','#FFC6CC'); brain(.30,2.6,.34,'#F2B84B','#FFE29A'); brain(-.35,.9,.15,'#F58CA0','#FFC6CC'); brain(-1.95,.9,.22,'#A896E6','#D3C8FF')
    def tubes(x,y,c,c2,sd):
        rr=random.Random(sd)
        for i in range(6):
            r=rr.uniform(.07,.105); h=rr.uniform(.28,.68); px=x+rr.uniform(-.2,.2); py=y+rr.uniform(-.1,.1)
            lathe([(0,h*.55),(r*.55,h*.6),(r*.62,h*.95),(r*.8,h*1.02),(r*1.08,h),(r,h*.85),(r*.8,h*.4),(r*.95,0)],u(c,.6,col2=c2),loc=(px,py,fl(px,py)),rot=(rr.uniform(-.1,.1),rr.uniform(-.2,.2),0),n=24)
    tubes(.55,1.5,'#6FC3D8','#BDEBF2',21); tubes(-1.75,1.5,'#F2B84B','#FFE29A',22)
    def star(x,y,c,rz):
        B=[]; 
        for k in range(5): a=k/5*math.tau+rz; B+= [((math.cos(a)*d*.15,math.sin(a)*d*.15,.02),.045-.022*d) for d in (0,.25,.5,.75,1)]
        blob(B,u(c,.7,bump=.5,bscale=60),.008,4,loc=(x,y,fl(x,y)+.01),rot=(.35,0,0))
    star(.42,-.25,'#FF8F5E',.3); star(-.45,.05,'#FFB7C5',1)
    g1=u('#5DBB6E',.6,col2='#B6EE92')
    for gx,gy in [(-.2,2.9),(.55,.45),(-1.15,1.3),(1.1,1.5),(-.9,.1),(1.05,-.15),(-1.6,2.6)]:
        for k in range(7): a=R.uniform(0,6.3); h=R.uniform(.18,.36); leaf(h,.022,g1,.35,.014,loc=(gx+.07*math.cos(a),gy+.07*math.sin(a),fl(gx,gy)-.02),rot=(0,-1.25+R.uniform(-.2,.2),a),sub=1,n=5)
    for i in range(16):
        x,y=R.uniform(-2,2),R.uniform(-.7,2.4); ball((x,y,fl(x,y)+.01),R.uniform(.025,.06),u(R.choice(['#C9B7A6','#F4E6D2','#A9B6BE','#E8C6B4']),.6),(1,.8,.6))
    # island and hills
    sand=mat('#FFE6B5',.8,bump=.15,bscale=14); gr=mat('#79C36F',.8,col2='#B6E58C',bump=.5,bscale=3.5); gr2=mat('#8FD0A6',.8,col2='#C3EDC0'); far=mat('#A9D8DA',.9,col2='#CDEBE4')
    blob([((-5.2,0,-.35),1.15),((-3.6,-.2,-.5),1.1),((-2.1,-.3,-.62),1.0),((-1.1,-.3,-.66),.8),((-6.8,0,-.2),1.3)],sand,.07,12,loc=(1.0,12,0),scale=(1,1,.62))
    blob([((-5.6,.6,.25),1.25),((-4.1,.7,.15),1.0),((-3.0,.8,-.05),.72),((-7,.8,.5),1.5)],gr,.06,10,loc=(1.0,12.2,0),rough=.12,rs=1.5)
    blob([((6,0,-.2),2.0),((8.5,0,.1),2.5),((3.6,0,-.5),1.4)],gr2,.14,10,loc=(-.6,26,0)); blob([((1,0,-1.2),2.6),((5,0,-1),3.0),((-5,0,-1.5),3.2),((11,0,-.6),3.6)],far,.25,10,loc=(0,46,0))
    trunk=mat('#B98255',.7,bump=.5,bscale=10); lf=mat('#4FA866',.6,col2='#8FD67E'); nut=mat('#8A5A3A',.5)
    def palm(x,y,z,h,ln,sd):
        rr=random.Random(sd); top=Vector((x+ln,y,z+h)); tube([(x,y,z-.1),(x+ln*.15,y,z+h*.4),(x+ln*.6,y,z+h*.8),top],.085,trunk,[1.35,1,.85,.8])
        for k in range(8): a=k/8*math.tau+rr.uniform(-.2,.2); leaf(rr.uniform(.85,1.05)*h*.55,.15*h*.6,lf,.62,.035,loc=top,rot=(0,-.42,a),sub=1,cup=.5)
        for k in range(3): ball(top+Vector((.1*math.cos(k*2.1+4),-.08+.06*math.sin(k*2.1),-.09)),.075,nut,seg=16)
    palm(-1.35,11.4,.05,1.75,.38,1); palm(-2.35,11.9,.25,2.1,-.28,2); palm(-3.3,11.6,.3,1.6,-.3,3)
    # a little hut
    hx,hy=.55,11.3; box((hx,hy,.27),(.62,.5,.5),mat('#FFF1D6',.6),.05); box((hx+.04,hy-.25,.2),(.17,.06,.34),mat('#8CCBD6',.5),.03); lathe([(0,.42),(.2,.25),(.52,.0),(.5,-.05),(0,-.05)],mat('#EE8263',.6,bump=.5,bscale=12),loc=(hx,hy,.55),n=4,rot=(0,0,math.pi/4),sub=0).modifiers.new('b','BEVEL').width=.05
    # clouds
    cl=mat('#FFFFFF',.9,emit=.10)
    def cloud(x,y,z,s,sd):
        rr=random.Random(sd); n=7; B=[((i-(n-1)/2)*.62*s,rr.uniform(-.2,.2)*s,abs(math.sin((i+.7)/n*math.pi))*.42*s*rr.uniform(.7,1.3)) for i in range(n)]; c=blob([(p,(.42+.34*math.sin((i+.5)/n*math.pi))*s*rr.uniform(.85,1.1)) for i,p in enumerate(B)],cl,.11*s,9,loc=(x,y,z),scale=(1,1,.72)); c.visible_shadow=False
    cloud(-7.6,40,4.6,1.5,1); cloud(5.9,40,5.3,1.15,2); cloud(1.0,46,2.0,1.0,5); cloud(9.3,46,2.5,1.1,3)

def kelp():
    u=lambda *a,**k: mat(*a,under=True,**k); k1=u('#3E9E6E',.5,col2='#8FD98A',sss=.1); k2=u('#2F8C7C',.5,col2='#74CDA8',sss=.1)
    for x,y,h,m,sd in [(-1.86,-.1,1.75,k1,1),(-1.66,.1,1.2,k2,2),(-2.02,.3,2.0,k2,3),(1.78,.0,1.5,k1,4),(1.97,.1,2.05,k2,5),(1.60,.25,1.0,k2,6)]:
        rr=random.Random(sd); pts=[Vector((x+.07*math.sin(t*5+sd),y,-2.85+h*t)) for t in [i/14 for i in range(15)]]
        tube(pts,.022,m,[1-.5*i/14 for i in range(15)])
        for i in range(2,15): 
            sd_=1 if i%2 else -1; leaf(.30*(1-.45*i/14),.062,m,.25,.016,loc=pts[i],rot=(math.pi/2*0+1.15,-.75,0 if sd_>0 else math.pi),sub=1,n=6)

if what=='bg':
    scenery(); objs,p=angler(); e=parent(objs,loc=(-.62,.62,.0),scale=1.12); 
    for o in objs+p:
        if o.type!='EMPTY': o.visible_camera=False
    render(HERE+'bg.png',int(390*Q),int(844*Q),SM)
if what=='all':
    scenery(); kelp(); objs,p=angler(); parent(objs,loc=(-.62,.62,.0),scale=1.12); render(HERE+'all.png',int(390*Q),int(844*Q),SM)
if what=='kelp': kelp(); render(HERE+'kelp.png',int(390*Q),int(844*Q),SM,True)
if what=='boat': objs,p=angler(); parent(objs,loc=(-.62,.62,.0),scale=1.12); render(HERE+'boat.png',int(390*Q),int(844*Q),SM,True)
