import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kit; from kit import *
kit.reset(); S=kit.S; R=random.Random(7); HERE=os.path.dirname(os.path.abspath(__file__))+'/out/'; os.makedirs(HERE,exist_ok=True)
what=sys.argv[1]; AREA=sys.argv[4] if len(sys.argv)>4 else 'coral_bay'; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1; SM=int(sys.argv[3]) if len(sys.argv)>3 else 32
CFG={ # sky from the horizon up; water from the bottom of the screen up; top of the sea near to far; floor; sun strength and colour; sky light
'coral_bay':dict(sky=['#FFF0D2','#D9F1EC','#A5DDEE','#7CC6E8'],sea=['#7FE3D8','#5FD2D2','#49BCD0','#9AD9E4'],floor='#FFE3B0',sun=3.1,tone=(1,.93,.80),amb=('#CFE9F7',.72),plants=('#3E9E6E','#8FD98A','#2F8C7C','#74CDA8')),
'north_atlantic':dict(water=[(.0,'#173F5C'),(.20,'#245C7C'),(.30,'#35789A'),(.44,'#5B9FB6'),(.56,'#8CC3CC'),(.64,'#B4DCDC')],sky=['#FCEBD6','#E1E8E6','#B9D2DE','#95BAD0'],sea=['#8FC9D0','#73B3C4','#5C9CB6','#A9CBD6'],floor='#DCD3BE',sun=2.7,tone=(1,.95,.87),amb=('#CFDDEA',.78),plants=('#7C8A3E','#BDC46A','#5E7A4A','#9DB878')),
'amazon_river':dict(water=[(.0,'#3A4F2C'),(.20,'#557038'),(.30,'#74904A'),(.44,'#9DB668'),(.56,'#C6D38C'),(.64,'#DEE4AC')],sky=['#FFF3C4','#F0F2C0','#D2E8BE','#AFDCC8'],sea=['#C5D58E','#AEC57C','#94B26E','#CBD9A4'],floor='#E2C28A',sun=3.2,tone=(1,.95,.72),amb=('#DDEBC4',.75),plants=('#4C8F46','#A3D46C','#3A7A4C','#7FC07A')),
'frozen_fjord':dict(water=[(.0,'#2A4B80'),(.20,'#3C69A0'),(.30,'#5687BC'),(.44,'#80AFD6'),(.56,'#AFD4EA'),(.64,'#D2EAF4')],sky=['#FFE6DC','#F0DCEA','#CDCFEF','#A4B8E6'],sea=['#B8DDEE','#9CCAE4','#82B4D8','#C6D8EC'],floor='#E6EAF2',sun=2.7,tone=(1,.92,.90),amb=('#D6DEF6',.85),plants=('#5A8FA8','#A8D8DC','#6A7FB8','#B4C2EE')),
'sakura_coast':dict(water=[(.0,'#2B4A78'),(.20,'#40698F'),(.30,'#5B8DAB'),(.44,'#85B6C4'),(.56,'#B3D8D8'),(.64,'#DCEBE2')],sky=['#FFEBD8','#FFDCDC','#FBC8D6','#E6B6DA'],sea=['#A8DAD8','#8CC8D0','#7AB2C6','#DCC8D8'],floor='#F4DCCB',sun=3.0,tone=(1,.92,.86),amb=('#F4DCEA',.78),plants=('#4F9A7A','#A4DCA6','#C4688E','#F4B4CC')),
'midnight_trench':dict(water=[(.0,'#0B1236'),(.20,'#131F50'),(.30,'#1D2F6A'),(.44,'#2E4A8A'),(.56,'#456AA8'),(.64,'#6288C0')],sky=['#8C84BE','#5E62A8','#3A448A','#232C66'],sea=['#4E74B4','#40609F','#354F8C','#6A74B0'],floor='#8E8CC0',sun=1.5,tone=(.80,.86,1),amb=('#8C9AE0',.55),plants=('#2C5E8E','#6CC8E0','#4A3E8E','#A48CE8'))}
C=CFG[AREA]
if 'water' in C: kit.WATER[:]=C['water']
# camera: horizon at 235 px, waterline of the cut at 315 px, 100 px per unit there
cam=bpy.data.cameras.new('c'); c=bpy.data.objects.new('c',cam); S.collection.objects.link(c); S.camera=c; c.location=(0,-10,.8); c.rotation_euler=(math.pi/2,0,0)
cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=36*1000/390; cam.shift_y=-187/390; cam.clip_end=500
sun=bpy.data.lights.new('s','SUN'); sun.energy=C['sun']; sun.angle=math.radians(14); sun.color=C['tone']; so=bpy.data.objects.new('s',sun); S.collection.objects.link(so); so.rotation_euler=(math.radians(42),math.radians(24),0)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; N=nt.nodes; L=nt.links; bg=N['Background']
tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Window'],sp.inputs[0]); sky=ramp(nt,list(zip((.70,.765,.86,1),C['sky'])),'LINEAR'); L.new(sp.outputs['Y'],sky.inputs[0])
b2=N.new('ShaderNodeBackground'); L.new(sky.outputs[0],b2.inputs[0]); bg.inputs[0].default_value=lin(C['amb'][0]); bg.inputs[1].default_value=C['amb'][1]
lp=N.new('ShaderNodeLightPath'); mx=N.new('ShaderNodeMixShader'); L.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); L.new(bg.outputs[0],mx.inputs[1]); L.new(b2.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['World Output'].inputs[0])

def angler(wet=True,tier=0):
    """Everyone aboard. Returns objects around the boat's own origin (waterline)."""
    o=[]; HC=[('#C98B5A','#FFF1D6','#E8755A'),('#E2694F','#FFF1D6','#B84C3A'),('#6FB486','#FFD98A','#4E8F6A'),('#4A76A8','#FF9C7C','#355A86'),('#FFFAF0','#7CC0E0','#5FA4C8'),('#FFC94F','#FFF1D6','#E8A030')][tier]
    wood=mat(HC[0],.5,bump=.12 if tier==0 else 0,bscale=9,wet=wet,coat=0 if tier==0 else .3); cream=mat(HC[1],.45,wet=wet); red=mat(HC[2],.45,wet=wet); inner=mat('#A56B45',.6); white=mat('#FFF8EA',.4); glass=mat('#9EDDEA',.15,coat=1,emit=.1); coral=mat('#EE7A5E',.45)
    big=0 if tier==0 else .06
    nu,nv=36,14; v=[];f=[]
    def sec(u,k,inset=0):
        hw=(.40+big-inset)*(1-abs(u)**2.6)**.55 if abs(u)<1 else 0; top=.27+big*.6+.15*u*u+(.05+big)*max(0,u)**2; bot=-.19+.17*abs(u)**3+inset
        a=math.pi*k; return (u*(1.02+big*.8-inset),-hw*math.cos(a),top-(top-bot)*(math.sin(a)**.62))
    if tier<5:
        for i in range(nu+1):
            u=max(-.999,min(.999,-1+2*i/nu)); v+=[sec(u,j/nv) for j in range(nv+1)]
        for i in range(nu):
            for j in range(nv): a=i*(nv+1)+j; f.append((a,a+1,a+nv+2,a+nv+1))
        me=mesh(v,f); h=add(me,wood); [me.materials.append(x) for x in (red,cream)]
        for p in me.polygons: t=(p.index%nv+.5)/nv; d=min(t,1-t)*2; p.material_index=2 if d<.16 else (0 if d<.72 else 1)
        q=h.modifiers.new('so','SOLIDIFY'); q.thickness=.05; q.offset=-1; x=h.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=1; o.append(h)
        for sgn in (0,1): o.append(tube([Vector(sec(max(-.999,min(.999,-1+2*i/18)),sgn))+Vector((0,0,.012)) for i in range(19)],.036,cream))
        o+=[box((.34,0,.17),(.16,.62,.04),inner,.015),box((-.1,0,.16),(.2,.68,.05),inner,.015)]
        bm_r=[Vector((-.60+.115*math.cos(a),-.39-big,.10+.115*math.sin(a))) for a in [i/16*math.tau for i in range(17)]]
        if tier in(0,1): 
            for k in range(4): o.append(tube(bm_r[k*4:k*4+5],.036,white if k%2 else coral))
        else:
            for x in (-.55,-.1,.35): o+= [ball((x,-.44*(1-abs(x)**2.6)**.55-.005,.09),.07,white,(1,.35,1)),ball((x,-.44*(1-abs(x)**2.6)**.55-.022,.09),.048,glass,(1,.35,1))]
    if tier in(0,1):
        o+=[box((-.50,.02,.33),(.36,.32,.28),mat('#7EC6DA',.4),.05),box((-.50,.02,.49),(.40,.36,.08),white,.035),tube([(-.62,-.1,.5),(-.62,-.1,.62),(-.38,-.1,.62),(-.38,-.1,.5)],.018,white),ball((-.36,.05,.56),.05,mat('#FFB35C',.4))]
    if tier==1:
        sail=mat('#FFF4DE',.7,bump=.15,bscale=30); stripe=mat('#F4A08A',.7); o.append(tube([(-.30,.22,.2),(-.30,.22,1.0),(-.30,.22,1.72)],.028,mat('#B98255',.6)))
        V=[];F=[];n=14
        for a in range(n+1):
            z=.62+1.02*a/n; w=.66*(1-a/n)**.8+.02
            for b in range(9): t=b/8; V.append((-.34-w*t,.22-.16*math.sin(math.pi*t)*math.sin(math.pi*min(1,a/n+.12)),z-.06*t))
        for a in range(n):
            for b in range(8): k=a*9+b; F.append((k,k+1,k+10,k+9))
        m=mesh(V,F); q=add(m,sail); m.materials.append(stripe)
        for p in m.polygons: p.material_index=1 if (p.index//8)//2%3==1 else 0
        x=q.modifiers.new('so','SOLIDIFY'); x.thickness=.03; o.append(q); o.append(ball((-.30,.22,1.74),.045,mat('#FFC94F',.4)))
    if tier==2:
        o+=[box((-.52,.05,.58),(.62,.5,.62),white,.06),box((-.52,.05,.93),(.80,.66,.09),mat('#FFB84F',.5),.04),box((-.67,-.2,.66),(.2,.04,.24),glass,.05),box((-.38,-.2,.66),(.2,.04,.24),glass,.05)]
        for k in range(5): o.append(ball((-.84+.16*k,-.28,.90),.045,mat(['#F2726F','#FFF1D6','#7CC0E0'][k%3],.5)))
        o+=[box((-.52,.05,1.06),(.24,.2,.16),mat('#C98B5A',.6),.03),blob([((-.60,.03,1.18),.07),((-.50,0,1.21),.08),((-.42,.05,1.17),.06)],mat('#6FBF73',.7,col2='#A8E28C'),.02,4)]
    if tier==3:
        o+=[box((-.50,.05,.52),(.74,.5,.46),white,.06),box((-.44,.05,.90),(.50,.42,.34),white,.06),box((-.44,-.165,.93),(.40,.04,.15),glass,.04),lathe([(0,0),(.11,0),(.11,.30),(.13,.32),(.13,.36),(0,.36)],coral,loc=(-.72,.08,.72),n=28),lathe([(.112,.10),(.118,.11),(.118,.19),(.112,.20)],white,loc=(-.72,.08,.72),n=28)]
        o+=[ball((-.66,-.2,.50),.06,glass,(1,.35,1)),ball((-.42,-.2,.50),.06,glass,(1,.35,1)),blob([((-.76,.1,1.2),.06),((-.84,.1,1.30),.08),((-.95,.1,1.36),.06)],mat('#FFFFFF',.9,emit=.1),.02,4)]
    if tier==4:
        o+=[blob([((-.78+.07*k,y,.40+.02*k),.13) for k in range(9) for y in(-.12,.12)],white,.03,5),box((-.50,.0,.66),(.62,.42,.30),glass,.11),box((-.52,.0,.84),(.66,.48,.06),white,.03),tube([(-.74,.1,.86),(-.74,.1,1.1),(-.74,.1,1.32)],.016,white),leaf(.34,.10,mat('#FF9DB8',.5),.1,.015,loc=(-.74,.1,1.25),rot=(1.57,0,math.pi),sub=1,cup=0)]
    if tier==5:
        o+=[ball((-.02,0,.10),1,wood,(1.10,.46,.34),seg=64),ball((-.02,0,.10),1,cream,(1.108,.30,.20),seg=64),lathe([(.30,0),(.34,.02),(.34,.07),(.30,.09),(.26,.07)],cream,loc=(.10,0,.40)),lathe([(0,0),(.23,0),(.25,.05),(.24,.34),(.20,.40),(0,.42)],wood,loc=(-.52,0,.36)),tube([(-.52,0,.7),(-.52,0,1.0),(-.50,0,1.08),(-.40,0,1.09)],.04,cream),ball((-.37,0,1.09),.055,glass)]
        for x,rr in ((-.62,.13),(-.16,.13),(.30,.13)): y=-.46*math.sqrt(max(0,1-((x+.02)/1.1)**2))*.985; o+= [lathe([(rr*.72,-.02),(rr,-.01),(rr,.03),(rr*.72,.035)],cream,loc=(x,y,.13),rot=(math.pi/2,0,0),n=32),ball((x,y,.13),rr*.8,glass,(1,.3,1))]
        o.append(ball((-.52,-.235,.57),.085,glass,(1,.35,1)))
        for a in(0,2.1,4.2): o.append(ball((-1.14,.13*math.cos(a),.10+.13*math.sin(a)),.11,cream,(.35,.8,.8)))
    # the angler, built facing the camera, then turned towards the rod
    p=[]; skin=mat('#FFD3AE',.5,sss=.25); coat=mat('#EE8263',.7,bump=.12,bscale=60); hair=mat('#8A5236',.55,bump=.25,bscale=22); hair2=mat('#A0623E',.55,bump=.25,bscale=22); yel=mat('#FFD166',.65,bump=.1,bscale=70); straw=mat('#F6D98F',.7,bump=.35,bscale=45); band=mat('#D9573F',.5); dark=mat('#2E211C',.15,coat=1); white=mat('#FFFFFF',.3,emit=.5); cream=mat('#FFF1D6',.45); pink=mat('#FF9E8C',.7); blue=mat('#4F8FB0',.65,bump=.1,bscale=60)
    p.append(lathe([(0,0),(.17,0),(.215,.05),(.225,.14),(.20,.26),(.155,.37),(.10,.43),(0,.45)],coat,loc=(0,0,.12)))
    p.append(lathe([(0,0),(.20,0),(.235,.05),(.238,.12),(.225,.18),(.21,.185)],blue,loc=(0,0,.10)))
    for sx in (-1,1): p.append(tube([(sx*.1,-.20,.28),(sx*.1,-.20,.42),(sx*.09,-.14,.54)],.02,blue)); p.append(ball((sx*.1,-.222,.31),.022,yel))
    p.append(lathe([(.10,-.035),(.15,-.03),(.165,0),(.15,.035),(.10,.04)],yel,loc=(0,0,.565)))
    p.append(blob([((.05,-.16,.53),.05),((.08,-.19,.47),.042),((.10,-.20,.42),.034)],yel,.012,4))
    hz=.84; HR=.285
    p.append(ball((0,0,hz),HR,skin,(1.03,.94,.92)))
    def on(a,z,out=1.0): # a point on the head: angle from the front, height
        q=math.sqrt(max(0,1-(z/(HR*.92))**2)); return (HR*1.03*q*math.sin(a)*out,-HR*.94*q*math.cos(a)*out,hz+z)
    # a fluffy bob: full at the back and sides, soft locks over the forehead
    H=[]
    for a in [x/10*3.9+1.19 for x in range(11)]+[x/10*3.9+1.385 for x in range(10)]:
        for z,r in ((.17,.088),(.10,.092),(.03,.092),(-.04,.09),(-.11,.082),(-.17,.066)): H.append((on(a,z,.97),r))
    for sx in (-1,1): H+=[(on(sx*1.22,z,1.04),r) for z,r in ((.12,.078),(.05,.07),(-.02,.064),(-.09,.056),(-.15,.044))]
    for a in (-1.0,-.6,-.2,.2,.6,1.0): H.append((on(a,.16,.96),.075))
    p.append(blob(H,hair,.016,14))
    for a0,a1,z1,r in ((-1.0,-1.06,.035,.075),(-.60,-.74,.06,.085),(-.18,-.36,.075,.088),(.24,.06,.085,.088),(.60,.50,.065,.082),(.98,.98,.035,.072)): # fringe
        p.append(blob([(on(a0+(a1-a0)*t,.165+(z1-.165)*t,1.0),r*(1-.5*t**1.8)) for t in (0,.2,.4,.6,.8,1)],hair2,.009,4))
    for sx in (-1,1):
        p.append(ball(on(sx*.43,-.045,1.0),.052,dark,(.80,.42,1.15),(0,0,sx*.43))); q=on(sx*.43,-.045,1.0)
        p.append(ball((q[0]+.014,q[1]-.021,q[2]+.022),.0145,white)); p.append(ball((q[0]-.012,q[1]-.021,q[2]-.022),.0075,white))
        p.append(ball(on(sx*.78,-.125,.985),.05,pink,(1,.3,.62),(0,0,sx*.78)))
    p.append(ball(on(0,-.085,1.01),.017,mat('#F7A988',.5,sss=.2),(1.15,.8,.85)))
    p.append(tube([on(-.16,-.128,1.0),on(-.07,-.150,1.005),on(.07,-.150,1.005),on(.16,-.128,1.0)],.0075,mat('#A5483C',.5)))
    hat=dict(loc=(0,.055,hz+.19),rot=(-.13,.06,0))
    p.append(lathe([(0,.0),(.23,0),(.32,-.008),(.43,-.035),(.447,-.028),(.43,-.010),(.32,.02),(.245,.035),(.235,.10),(.20,.175),(.12,.215),(0,.225)],straw,wob=.02,**hat))
    p.append(lathe([(.245,.03),(.258,.037),(.250,.083),(.234,.088)],band,**hat))
    for sx,hx,hy,hzz in ((-1,.045,-.40,.335),(1,.0,-.47,.40)):
        p.append(tube([(sx*.15,-.02,.47),(sx*.27,-.12,.38),(sx*.18,-.30,.32),(hx+sx*.01,hy+.03,hzz)],.068,coat,[1,1.05,.95,.8])); p.append(ball((hx,hy,hzz),.062,skin))
    e=parent(p,loc=(.10,0,.06),rot=(0,0,math.radians(26))); o.append(e)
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
    r=ramp(n,list(zip((0,.06,.3,1),C['sea'])),'LINEAR'); n.links.new(mr.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.22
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
    add(mesh(v,f),u(C['floor'],.8,caustic=.36 if AREA!='midnight_trench' else .10,bump=.25,bscale=70))
    RK=dict(coral_bay=(u('#6E7FB0',.75,col2='#9AD0B0',caustic=.3,bump=.2,bscale=12),u('#8C78B4',.75,col2='#F0B8C8',caustic=.3,bump=.2,bscale=12)),north_atlantic=(u('#6C7C8C',.75,col2='#AEB9A4',caustic=.2,bump=.2,bscale=12),u('#7A7488',.75,col2='#B8B49C',caustic=.2,bump=.2,bscale=12)),amazon_river=(u('#7A6A4E',.75,col2='#A8B66A',caustic=.2,bump=.2,bscale=12),u('#6A7A52',.75,col2='#B4C878',caustic=.2,bump=.2,bscale=12)),frozen_fjord=(u('#8FB4DC',.35,col2='#F4FBFF',caustic=.2,bump=.2,bscale=12),u('#A8A8DC',.35,col2='#FFFFFF',caustic=.2,bump=.2,bscale=12)),sakura_coast=(u('#8C8AA8',.75,col2='#E8C4CC',caustic=.2,bump=.2,bscale=12),u('#7C9AA0',.75,col2='#BCD8B8',caustic=.2,bump=.2,bscale=12)),midnight_trench=(u('#3E4688',.6,col2='#7A78C0',caustic=.2,bump=.2,bscale=12),u('#503E88',.6,col2='#9A74C4',caustic=.2,bump=.2,bscale=12)))
    rock,rock2=RK[AREA]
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
    def brain(x,y,r,c,c2): ball((x,y,fl(x,y)+r*.25),r,u(c,.65,col2=c2,caustic=.2,bump=1,bscale=7/r*.5),(1,1,.78))
    def tubes(x,y,c,c2,sd):
        rr=random.Random(sd)
        for i in range(6):
            r=rr.uniform(.07,.105); h=rr.uniform(.28,.68); px=x+rr.uniform(-.2,.2); py=y+rr.uniform(-.1,.1)
            lathe([(0,h*.55),(r*.55,h*.6),(r*.62,h*.95),(r*.8,h*1.02),(r*1.08,h),(r,h*.85),(r*.8,h*.4),(r*.95,0)],u(c,.6,col2=c2),loc=(px,py,fl(px,py)),rot=(rr.uniform(-.1,.1),rr.uniform(-.2,.2),0),n=24)
    def star(x,y,c,rz):
        B=[]; 
        for k in range(5): a=k/5*math.tau+rz; B+= [((math.cos(a)*d*.15,math.sin(a)*d*.15,.02),.045-.022*d) for d in (0,.25,.5,.75,1)]
        blob(B,u(c,.7,bump=.5,bscale=60),.008,4,loc=(x,y,fl(x,y)+.01),rot=(.35,0,0))
    def shroom(x,y,h,c,c2,sd): # glowing mushrooms of the deep
        rr=random.Random(sd); z=fl(x,y); tube([(x,y,z),(x+.03,y,z+h*.5),(x,y,z+h)],.045*h+.02,u(c2,.5,emit=.35)); lathe([(0,.16*h+.05),(.12*h+.06,.12*h+.04),(.26*h+.06,0),(.24*h+.05,-.03),(0,.0)],u(c,.4,emit=1.0),loc=(x,y,z+h),rot=(rr.uniform(-.1,.1),rr.uniform(-.2,.2),0),n=32)
    def crystal(x,y,s_,c,c2,sd):
        rr=random.Random(sd)
        for k in range(5): h=s_*rr.uniform(.5,1.1); q=lathe([(0,0),(.10*s_,0),(.12*s_,h*.7),(0,h)],u(c,.12,col2=c2,coat=1,emit=0),loc=(x+(k-2)*.12*s_,y+rr.uniform(-.1,.1),fl(x,y)-.05),rot=(rr.uniform(-.15,.15),(k-2)*.24,rr.uniform(0,1)),n=6,sub=0); b=q.modifiers.new('b','BEVEL'); b.width=.012; b.segments=3
    def log(pts,r_,m): tube(pts,r_,m,[1.1,1,.95,.85][:len(pts)])
    def anem(x,y,c,c2,sd):
        rr=random.Random(sd); m=u(c,.5,col2=c2,sss=.2); z=fl(x,y); ball((x,y,z),.10,m,(1,1,.8))
        for k in range(16): a=k*2.4; d=.05+.09*(k/16); tube([(x+d*.5*math.cos(a),y+d*.5*math.sin(a),z+.03),(x+d*1.1*math.cos(a),y+d*1.1*math.sin(a),z+.17),(x+d*1.9*math.cos(a+.3),y+d*1.9*math.sin(a+.3),z+.25-d*.4)],.019,m)
    def rocks_(k=1): rk(-1.9,2.2,1.0*k,rock,1,1.9); rk(-2.7,3.6,1.5*k,rock2,2,2.0); rk(2.05,2.6,1.05*k,rock2,3,1.7); rk(2.9,4.4,1.6*k,rock,4,1.9); rk(.55,5.4,1.1*k,rock,5,1.1); rk(-.9,6.6,1.5*k,rock2,6,1.3); rk(.25,.55,.26,rock,8,.7); rk(-1.25,.35,.3,rock2,9,.8)
    if AREA=='coral_bay':
        branch(-1.42,.55,1.75,'#F2605F','#FFA08E',11); branch(1.34,.7,1.8,'#F98F3C','#FFD27E',12); branch(-.62,1.9,1.5,'#EA76B4','#FFBBDD',13); branch(.98,2.3,1.6,'#F2605F','#FFA08E',14); branch(1.95,1.3,1.5,'#A878E4','#DABCFF',15); branch(-1.95,1.7,1.7,'#F9B03C','#FFE08E',16); branch(.10,3.4,1.5,'#A878E4','#DABCFF',17); branch(-1.2,3.2,1.5,'#F2605F','#FFA08E',18)
        brain(-.98,.55,.24,'#F2B84B','#FFE29A'); brain(.72,.75,.20,'#8ED0A8','#C9F2CF'); brain(1.72,.2,.24,'#F58CA0','#FFC6CC'); brain(.30,2.6,.34,'#F2B84B','#FFE29A'); brain(-.35,.9,.15,'#F58CA0','#FFC6CC'); brain(-1.95,.9,.22,'#A896E6','#D3C8FF')
        tubes(.55,1.5,'#6FC3D8','#BDEBF2',21); tubes(-1.75,1.5,'#F2B84B','#FFE29A',22)
        star(.42,-.25,'#FF8F5E',.3); star(-.45,.05,'#FFB7C5',1)
    if AREA=='north_atlantic':
        rk(-1.35,.9,.55,rock,31,1.2); rk(1.25,1.0,.62,rock2,32,1.1); anem(-.75,.55,'#F08A6A','#FFC8A0',1); anem(.62,.45,'#E8B04C','#FFE29A',2); anem(1.75,.25,'#D878A0','#FFC0D4',3); anem(-1.72,.25,'#F08A6A','#FFC8A0',4); branch(.15,2.6,1.4,'#E8825C','#FFBE94',13); branch(-.9,2.2,1.2,'#C88AB0','#F0C4DC',17)
        for x,y in((-.35,.35),(.98,-.1),(-1.2,-.1)): ball((x,y,fl(x,y)+.06),.10,u('#6A5A8C',.6,col2='#A08CC4',bump=2,bscale=40),(1,1,.8))
        am=u('#7C8494',.45,col2='#B8C0C8'); z=fl(.35,1.3); tube([(.35,1.3,z-.1),(.45,1.3,z+.4),(.55,1.3,z+.85)],.05,am); tube([(.0,1.3,z+.25),(.12,1.3,z+.02),(.36,1.3,z-.05),(.66,1.3,z+.06),(.78,1.3,z+.30)],.055,am); tube([(.36,1.3,z+.72),(.56,1.3,z+.70),(.74,1.3,z+.66)],.035,am); tube([Vector((.57+.08*math.cos(a),1.3,z+.94+.08*math.sin(a))) for a in [k/10*math.tau for k in range(11)]],.022,am)
        star(.15,-.25,'#F0A05A',.3)
    if AREA=='amazon_river':
        bark=u('#8A6444',.8,col2='#B89468',bump=.8,bscale=9); log([(-2.4,1.6,-2.3),(-1.2,1.3,-1.9),(-.2,1.2,-2.35),(.5,1.1,-2.65)],.17,bark); log([(2.5,2.2,-.4),(1.9,2.0,-1.2),(1.7,1.8,-2.0),(1.3,1.6,-2.8)],.15,bark); log([(2.6,1.7,-1.0),(2.2,1.6,-1.7),(2.3,1.5,-2.3),(2.0,1.4,-2.8)],.10,bark); log([(-2.4,2.6,-.2),(-2.0,2.5,-1.1),(-1.75,2.4,-1.9),(-1.9,2.2,-2.8)],.14,bark)
        pl=u('#5DA84E',.5,col2='#B8E07A'); pr=u('#C8605A',.5,col2='#F4A08A')
        for x,y,m_,sd,h in((-.75,1.0,pl,1,.9),(.75,1.4,pr,2,.8),(1.35,.6,pl,3,.75),(-1.5,.5,pr,4,.7),(.15,2.4,pl,5,1.0),(-.3,2.8,pr,6,.8)):
            rr=random.Random(sd)
            for k in range(8): a=k/8*6.28; leaf(h*rr.uniform(.6,.95),.075,m_,.55,.018,loc=(x,y,fl(x,y)),rot=(0,-1.1+rr.uniform(-.25,.2),a),sub=1)
        for k in range(14): x,y=R.uniform(-1.8,1.8),R.uniform(-.5,1.6); leaf(.20,.055,u(R.choice(['#D98A4A','#E8B45C','#B8643E']),.7),.1,.012,loc=(x,y,fl(x,y)+.03),rot=(0,0,R.uniform(0,6)),sub=1,n=5)
    if AREA=='frozen_fjord':
        for x,y,z_,c_,c2_,sd in((-1.35,.8,.75,'#8CC8F0','#F0FBFF',1),(1.35,.9,.85,'#A8A4F0','#EEE8FF',2),(.45,2.4,.9,'#8CC8F0','#F0FBFF',3),(-.5,2.9,.8,'#F0A8D0','#FFE6F2',4),(1.9,.3,.5,'#F0A8D0','#FFE6F2',5)): crystal(x,y,z_,c_,c2_,sd)
        anem(-.55,.5,'#F4A6C0','#FFE0EA',1); anem(.7,.5,'#F8F4FF','#FFFFFF',2); anem(-1.8,.2,'#8CD8D8','#D8FAF4',3); star(.15,-.15,'#F48CA0',.3); star(-.95,.05,'#A48CE8',1)
        ic=u('#C4E4F6',.2,col2='#FFFFFF',coat=.6)
        for x,y,w_,sd in((1.55,2.2,.5,1),(-.2,3.8,.6,2)): rr=random.Random(sd); blob([((rr.uniform(-.5,.5)*w_,rr.uniform(-.2,.2),-.1-rr.uniform(0,.75)*w_),.26*w_+.06) for _ in range(9)],ic,.04,5,loc=(x,y,0))
    if AREA=='sakura_coast':
        st=u('#A8A4B0',.8,col2='#D8D0CC',bump=.5,bscale=16); x,y=.42,1.5; z=fl(x,y)
        for d in (box((x,y,z+.06),(.46,.4,.16),st,.03),box((x,y,z+.32),(.17,.17,.42),st,.03),box((x,y,z+.58),(.40,.36,.10),st,.03),box((x,y,z+.75),(.28,.26,.26),st,.04),box((x,y-.13,z+.75),(.15,.03,.15),u('#FFD98A',.4,emit=1),.02)): pass
        lathe([(0,.28),(.10,.20),(.38,.02),(.36,-.04),(0,-.04)],st,loc=(x,y,z+.92),n=4,rot=(0,0,math.pi/4),sub=0); ball((x,y,z+1.22),.06,st)
        branch(-1.35,.6,1.6,'#F08CB0','#FFCFE0',11); branch(1.45,.8,1.6,'#F2746C','#FFB4A4',12); branch(-.55,2.1,1.4,'#F7C6D4','#FFF0F4',13); branch(1.9,1.5,1.4,'#F08CB0','#FFCFE0',15); branch(-1.9,1.9,1.5,'#F2746C','#FFB4A4',16); tubes(-.95,1.2,'#8CC8C0','#D4F2E4',21); brain(.75,.6,.18,'#F7B8C8','#FFE6EC'); brain(-.75,.4,.2,'#8CC8A8','#D0F0D0'); star(.1,-.2,'#F2746C',.3)
        for k in range(22): x,y=R.uniform(-1.9,1.9),R.uniform(-.7,1.4); ball((x,y,fl(x,y)+.02),.035,u('#FFC6D6',.6),(1,.7,.25),(0,0,R.uniform(0,3)))
    if AREA=='midnight_trench':
        for x,y,h_,c_,c2_,sd in((-1.45,.6,.85,'#5CD8F0','#7C9CE8',1),(-1.15,.45,.5,'#5CD8F0','#7C9CE8',2),(1.35,.7,.95,'#D888F4','#9C84E8',3),(1.68,.5,.55,'#D888F4','#9C84E8',4),(-.35,2.2,1.0,'#F48CC4','#A884E0',5),(.75,2.5,.9,'#5CD8F0','#7C9CE8',6),(.25,.7,.32,'#F4D06C','#C4A0E0',7),(-.05,.55,.22,'#F4D06C','#C4A0E0',8)): shroom(x,y,h_,c_,c2_,sd)
        crystal(-.75,.9,.6,'#7C6CF0','#C8D0FF',1); crystal(1.9,1.3,.8,'#4CB8E8','#C8F4FF',2); crystal(.62,1.3,.5,'#D070E0','#FFD8FF',3); branch(-1.95,1.6,1.5,'#4C7CE8','#9CDCFF',16); branch(.15,3.0,1.4,'#8C5CE0','#DCB8FF',17); anem(.95,.15,'#58E0D0','#D0FFF4',1)
        for k in range(26): x,y=R.uniform(-1.9,1.9),R.uniform(-.6,2.4); ball((x,y,fl(x,y)+.02),R.uniform(.018,.035),u(R.choice(['#8CF0FF','#F0B8FF','#FFF0A0']),.4,emit=1.2))
    g1=u(C['plants'][0],.6,col2=C['plants'][1])
    for gx,gy in [(-.2,2.9),(.55,.45),(-1.15,1.3),(1.1,1.5),(-.9,.1),(1.05,-.15),(-1.6,2.6)]:
        for k in range(7): a=R.uniform(0,6.3); h=R.uniform(.18,.36); leaf(h,.022,g1,.35,.014,loc=(gx+.07*math.cos(a),gy+.07*math.sin(a),fl(gx,gy)-.02),rot=(0,-1.25+R.uniform(-.2,.2),a),sub=1,n=5)
    for i in range(16):
        x,y=R.uniform(-2,2),R.uniform(-.7,2.4); ball((x,y,fl(x,y)+.01),R.uniform(.025,.06),u(R.choice(['#C9B7A6','#F4E6D2','#A9B6BE','#E8C6B4']),.6),(1,.8,.6))
    far=mat({'coral_bay':'#A9D8DA','north_atlantic':'#A8C0C8','amazon_river':'#B4CF9C','frozen_fjord':'#B8C4E4','sakura_coast':'#D4BCD4','midnight_trench':'#4A5494'}[AREA],.9,col2={'coral_bay':'#CDEBE4','north_atlantic':'#CBDAD8','amazon_river':'#DCE8B8','frozen_fjord':'#F4F4FF','sakura_coast':'#F4D8E0','midnight_trench':'#7C80C0'}[AREA])
    def hills(z=0): blob([((1,0,-1.2+z),2.6),((5,0,-1+z),3.0),((-5,0,-1.5+z),3.2),((11,0,-.6+z),3.6),((-10,0,-.9+z),3.4)],far,.25,10,loc=(0,46,0))
    trunk=mat('#B98255',.7,bump=.5,bscale=10)
    def tree(x,y,z,s_,m_,sd):
        rr=random.Random(sd); tube([(x,y,z-.1),(x+.05*s_,y,z+.4*s_),(x,y,z+.8*s_)],.09*s_,trunk,[1.3,1,.8]); blob([((rr.uniform(-.5,.5)*s_,rr.uniform(-.3,.3)*s_,(.95+rr.uniform(-.2,.45))*s_),rr.uniform(.26,.42)*s_) for _ in range(9)],m_,.06*s_,4,loc=(x,y,z),rough=.1*s_,rs=3,seed=sd)
    def hut(hx,hy,hz_,w1,roof,k=1.0): box((hx,hy,hz_+.27*k),(.62*k,.5*k,.5*k),mat(w1,.6),.05*k); box((hx+.04*k,hy-.25*k,hz_+.2*k),(.17*k,.06,.34*k),mat('#8CCBD6',.5),.03); lathe([(0,.42*k),(.2*k,.25*k),(.52*k,0),(.5*k,-.05*k),(0,-.05*k)],mat(roof,.6,bump=.5,bscale=12),loc=(hx,hy,hz_+.55*k),n=4,rot=(0,0,math.pi/4),sub=0)
    if AREA=='coral_bay':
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
    if AREA=='north_atlantic':
        hills(-.2); st=mat('#8C8C90',.85,col2='#A8C48C',bump=.6,bscale=4); blob([((x,rr_,z),q) for x,rr_,z in((1.2,0,-.35),(2.2,.1,-.15),(3.2,.2,.05),(4.4,.2,.1),(5.6,0,.1)) for q in (.95,)],st,.07,5,loc=(.5,12,0),rough=.18,rs=1.6); blob([((-5.6,0,-.5),1.1),((-4.4,0,-.7),.95),((-3.6,0,-.75),.85)],st,.07,5,loc=(0,13,0),rough=.15,rs=1.6)
        lx,ly,lz=2.55,11.7,.68; cr=mat('#FFF4E4',.5); rd=mat('#E2604C',.5); lathe([(0,0),(.34,0),(.30,.5),(.26,1.05),(.23,1.5),(0,1.5)],cr,loc=(lx,ly,lz))
        for z0,z1,r0,r1 in((.28,.56,.328,.302),(.86,1.12,.285,.262)): lathe([(r0*.9,z0),(r0,z0),(r1,z1),(r1*.9,z1)],rd,loc=(lx,ly,lz),sub=0)
        lathe([(0,1.5),(.34,1.5),(.34,1.57),(0,1.57)],rd,loc=(lx,ly,lz)); lathe([(0,1.57),(.18,1.57),(.18,1.85),(0,1.85)],mat('#FFE08A',.3,emit=1.2),loc=(lx,ly,lz)); lathe([(0,2.10),(.10,2.02),(.26,1.85),(0,1.84)],rd,loc=(lx,ly,lz)); hut(3.45,11.6,.80,'#FFF4E4','#E2604C',.95)
        for gx,gz in((.2,2.9),(.9,3.3),(-.9,3.5)): tube([(gx-.20,14,gz+.03),(gx-.09,14,gz+.10),(gx,14,gz),(gx+.09,14,gz+.10),(gx+.20,14,gz+.03)],.022,mat('#FFFFFF',.7,emit=.2))
    if AREA=='amazon_river':
        g_=[mat('#4E9A52',.8,col2='#A4D868'),mat('#3E8A58',.8,col2='#86CC78'),mat('#78B04A',.8,col2='#D4E878')]; far2=mat('#A4C88C',.9,col2='#D8E8AC'); blob([((x,0,.2+.5*math.sin(x*1.7)),1.5) for x in range(-12,13,2)],far2,.14,6,loc=(0,30,0),rough=.3,rs=.9); rr=random.Random(5)
        for k in range(17): x=-7.6+k*.95; 
        for x,y,q,sd in((-3.6,12,1.7,1),(-2.6,13,1.35,2),(-4.4,12.5,2.0,3),(-1.7,14,1.0,4),(2.0,13.5,1.25,5),(2.9,12,1.75,6),(3.8,12.5,1.95,7),(1.2,14.5,.9,8)): tree(x,y,-.05,q,g_[sd%3],sd)
        blob([((x,0,-.25),.55) for x in (-5,-4.2,-3.4,-2.6,-1.9,1.5,2.2,3.0,3.8,4.6)],mat('#8CB85C',.8,col2='#D0E88C'),.05,5,loc=(0,11.4,0))
        pad=mat('#6FB05A',.5,col2='#A8DC78')
        for x,y,q in((1.25,.55,.24),(1.72,1.1,.30),(1.05,1.7,.2),(-1.85,1.3,.28),(.55,2.6,.25),(1.6,2.8,.34)): lathe([(0,.0),(q*.9,.0),(q,.03),(q,.045),(q*.88,.02),(0,.02)],pad,loc=(x,y,.02)).visible_shadow=False
        fw=mat('#FFB4CC',.5,sss=.2); 
        for k in range(8): leaf(.13,.035,fw,-.5,.014,loc=(1.72,1.1,.05),rot=(0,-.5,k/8*6.28),sub=1,n=5)
        ball((1.72,1.1,.10),.035,mat('#FFE08A',.4))
    if AREA=='frozen_fjord':
        mt=mat('#8C9CCC',.8,col2='#FFFFFF',bump=.3,bscale=2); mt2=mat('#A4A8DC',.8,col2='#FFFFFF')
        def peak(x,y,w_,h_,m_,sd): q=lathe([(0,h_),(w_*.06,h_*.97),(w_*.22,h_*.74),(w_*.42,h_*.46),(w_*.7,h_*.18),(w_,-.3)],m_,loc=(x,y,0),n=40); tx=bpy.data.textures.new('n','CLOUDS'); tx.noise_scale=w_*.35; d=q.modifiers.new('d','DISPLACE'); d.texture=tx; d.strength=w_*.22; d.texture_coords='GLOBAL'; lathe([(0,h_*1.03),(w_*.08,h_*1.0),(w_*.22,h_*.80),(w_*.30,h_*.66),(w_*.24,h_*.62)],mat('#FFFFFF',.7,emit=.12),loc=(x,y,0),n=40).modifiers.new('d','DISPLACE').strength=w_*.05
        for a in((-6.5,34,4.6,4.3,mt,1),(-2.0,36,4.0,3.2,mt2,2),(3.2,34,4.4,3.9,mt,3),(7.4,33,4.6,4.6,mt2,4)): peak(*a)
        sn=mat('#FFFFFF',.8,emit=.06); blob([((-4.6,0,-.55),1.1),((-3.4,0,-.65),1.0),((-2.4,0,-.72),.85),((2.6,0,-.7),.9),((3.6,0,-.6),1.0),((4.7,0,-.5),1.1)],sn,.07,8,loc=(0,12,0)); pn=mat('#5E9A94',.8,col2='#F0FAFA')
        for x,y,q in((-3.3,11.8,1.0),(-2.6,11.9,.75),(-3.9,12,1.25),(2.5,11.9,.8),(3.15,11.7,1.1),(3.8,12,.9)):
            for k in range(3): lathe([(0,.62*q),(.10*q,.42*q),((.40-.09*k)*q,.02*q),((.36-.09*k)*q,-.03*q),(0,0)],pn,loc=(x,y,(.28+.30*k)*q),n=24)
        ic=mat('#F4FBFF',.3,coat=.5)
        for x,y,q in((1.5,2.2,.5),(-.2,3.8,.6),(1.0,7,.9),(-2.3,6,.8),(2.6,9,.9)): blob([((-.4*q,0,0),.26*q),((0,.05,.03),.32*q),((.4*q,0,0),.24*q),((.1*q,0,.14*q),.22*q)],ic,.03,5,loc=(x,y,0),scale=(1,1,.6))
        for z,c_,w_ in((6.6,'#A4F0CC',1),(7.6,'#D0B8F8',.8)): # northern lights
            V=[(-16+32*k/60,60,z+w_*1.1*math.sin(k*.16+z)+d_) for k in range(61) for d_ in(0,1.5*w_)]; m_=bpy.data.materials.new('a'); m_.use_nodes=True; n=m_.node_tree; em=n.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=lin(c_); tr=n.nodes.new('ShaderNodeBsdfTransparent'); mi=n.nodes.new('ShaderNodeMixShader'); mi.inputs[0].default_value=.42; n.links.new(tr.outputs[0],mi.inputs[1]); n.links.new(em.outputs[0],mi.inputs[2]); n.links.new(mi.outputs[0],n.nodes['Material Output'].inputs[0]); q=add(mesh(V,[(2*k,2*k+1,2*k+3,2*k+2) for k in range(60)]),m_); q.visible_diffuse=False
    if AREA=='sakura_coast':
        hills(-.5); fj=mat('#9CA4D0',.8,col2='#B8B4DC'); lathe([(0,5.6),(.9,5.55),(1.5,4.5),(3.0,2.5),(5.4,.7),(7.5,-.4)],fj,loc=(3.5,48,0)); q=lathe([(0,5.68),(.94,5.62),(1.56,4.5),(2.15,3.65),(2.0,3.6)],mat('#FFFFFF',.7,emit=.12),loc=(3.5,48,0),wob=0)
        gr=mat('#8CC48C',.8,col2='#C8E8A4',bump=.4,bscale=3.5); blob([((-4.8,0,-.3),1.2),((-3.6,0,-.45),1.0),((-2.6,0,-.6),.9),((3.4,0,-.55),.9),((4.5,0,-.4),1.1)],gr,.07,8,loc=(0,12,0)); pk=mat('#F49CB8',.8,col2='#FFD6E2'); pk2=mat('#F8B4CC',.8,col2='#FFEAF0')
        for a in((-3.5,11.8,.35,1.35,pk,1),(-2.5,12,.1,1.1,pk2,2),(-4.3,12.2,.5,1.6,pk2,3),(3.5,12,.2,1.25,pk,4),(2.75,12.2,.05,.95,pk2,5)): tree(*a)
        tr=mat('#E2553F',.5); tx_,ty_=1.9,7.5; 
        for sx in(-1,1): tube([(tx_+sx*.50,ty_,-.3),(tx_+sx*.47,ty_,.6),(tx_+sx*.44,ty_,1.30)],.065,tr)
        box((tx_,ty_,1.02),(1.12,.1,.10),tr,.02); tube([(tx_-.82,ty_,1.44),(tx_-.4,ty_,1.35),(tx_+.4,ty_,1.35),(tx_+.82,ty_,1.44)],.085,tr); tube([(tx_-.84,ty_,1.53),(tx_-.4,ty_,1.44),(tx_+.4,ty_,1.44),(tx_+.84,ty_,1.53)],.05,mat('#5A4A5C',.5)); box((tx_,ty_-.02,1.19),(.14,.1,.22),tr,.02)
        for k in range(26): ball((R.uniform(-1.9,1.9),R.uniform(.3,3),.02),.03,mat('#FFC6D6',.6),(1,.7,.3))
    if AREA=='midnight_trench':
        hills(-.5); dk=mat('#3C4684',.9,col2='#6C74B4'); blob([((-5.4,0,-.4),1.3),((-4.0,0,-.65),1.0),((4.0,0,-.6),1.1),((5.2,0,-.4),1.3)],dk,.08,8,loc=(0,13,0)); w_=mat('#FFF6D8',.6,emit=1.1)
        ball((6.0,60,7.4),1.25,mat('#FFF2CC',.8,emit=.95)); rr=random.Random(3)
        for k in range(60): q=ball((rr.uniform(-13,13),62,rr.uniform(2.2,15)),rr.uniform(.035,.085),w_,seg=10)
        hut(-3.45,12.4,.42,'#8C88C0','#5A5498',.7); ball((-3.43,12.1,.60),.07,mat('#FFD98A',.4,emit=2.5))
    # clouds
    cl=mat({'midnight_trench':'#7C80BC','sakura_coast':'#FFF4F6'}.get(AREA,'#FFFFFF'),.9,emit=.10 if AREA!='midnight_trench' else .02)
    def cloud(x,y,z,s,sd):
        rr=random.Random(sd); n=7; B=[((i-(n-1)/2)*.62*s,rr.uniform(-.2,.2)*s,abs(math.sin((i+.7)/n*math.pi))*.42*s*rr.uniform(.7,1.3)) for i in range(n)]; c=blob([(p,(.42+.34*math.sin((i+.5)/n*math.pi))*s*rr.uniform(.85,1.1)) for i,p in enumerate(B)],cl,.11*s,9,loc=(x,y,z),scale=(1,1,.72)); c.visible_shadow=False
    cloud(-7.6,40,4.6,1.5,1); cloud(5.9,40,5.3,1.15,2); cloud(1.0,46,2.0,1.0,5); cloud(9.3,46,2.5,1.1,3)

def kelp():
    u=lambda *a,**k: mat(*a,under=True,**k); P=C['plants']; gl=.35 if AREA=='midnight_trench' else 0; k1=u(P[0],.5,col2=P[1],sss=.1,emit=gl); k2=u(P[2],.5,col2=P[3],sss=.1,emit=gl)
    for x,y,h,m,sd in [(-1.86,-.1,1.75,k1,1),(-1.66,.1,1.2,k2,2),(-2.02,.3,2.0,k2,3),(1.78,.0,1.5,k1,4),(1.97,.1,2.05,k2,5),(1.60,.25,1.0,k2,6)]:
        rr=random.Random(sd); pts=[Vector((x+.07*math.sin(t*5+sd),y,-2.85+h*t)) for t in [i/14 for i in range(15)]]
        tube(pts,.022,m,[1-.5*i/14 for i in range(15)])
        for i in range(2,15): 
            sd_=1 if i%2 else -1; leaf(.30*(1-.45*i/14),.062,m,.25,.016,loc=pts[i],rot=(math.pi/2*0+1.15,-.75,0 if sd_>0 else math.pi),sub=1,n=6)

if what=='bg':
    scenery(); objs,p=angler(); e=parent(objs,loc=(-.62,.62,.0),scale=1.12)
    for o in objs+p:
        if o.type!='EMPTY': o.visible_camera=False # its shadow and reflection stay on the water
    render(HERE+f'bg_{AREA}.png',int(390*Q),int(844*Q),SM)
if what=='all': scenery(); kelp(); objs,p=angler(tier=list(CFG).index(AREA)); parent(objs,loc=(-.62,.62,.0),scale=1.12); render(HERE+f'all_{AREA}.png',int(390*Q),int(844*Q),SM)
if what=='front': kelp(); render(HERE+f'front_{AREA}.png',int(390*Q),int(844*Q),SM,True)
if what in('boat','face','ship'):
    t=int(sys.argv[5]) if len(sys.argv)>5 else 0; objs,p=angler(tier=t)
    if what=='ship':
        for o in p: o.hide_render=True
    parent(objs,loc=(-.62,.62,.0),scale=1.12)
    k=S.render; k.use_border=k.use_crop_to_border=True; k.border_min_x=0; k.border_max_x=260/390; k.border_min_y=1-340/844; k.border_max_y=1-116/844
    render(HERE+f'{what}_{t}.png',int(390*Q),int(844*Q),SM,what!='face')
