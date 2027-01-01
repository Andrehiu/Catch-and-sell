import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kit; from kit import *
SP=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/fish.json')); OUT=os.path.dirname(os.path.abspath(__file__))+'/out/'
def mixc(a,b,t): return tuple(a[i]*(1-t)+b[i]*t for i in range(4))
def build(id,phase,amp,fat=1.14,stripe=None,bars=None,spots=None,yaw=0):
    """A toy fish from the game's own fish specs: 1 unit = 100 px of the old drawing, facing -x."""
    s={'ex':.13,'ey':-8,'er':7,'th':30,'tl':42,'stem':7,'tail':'fork','fin':'#9FB0A8',**SP[id]}; x0=s.get('x0',30); x1=s.get('x1',236); ln=(x1-x0)/100; stem=s.get('stem',7)/100; p,q=s['p'],s['q']; pk=p/(p+q); F=lambda u:(u**p*(1-u)**q) if 0<u<1 else 0; sh=lambda t:F(t)/F(pk)
    wag=lambda x: amp*(max(0,(x+ln/2)/ln)**2)*math.sin(phase-2.6*(x+ln/2)/ln)
    back,mid,bel,fin=[lin(s[k]) for k in('back','mid','belly','fin')]
    n,m=40,28; v=[];f=[];col=[]
    for i in range(n+1):
        t=i/n; te=t**1.0; k=sh(min(.999,max(.001,te))); tail=stem*min(1,t*2.2); up=max(s['ht']/100*k*fat,tail); dn=max(s['hb']/100*k*fat,tail); th=max((s['ht']+s['hb'])/200*k*.66,tail*.6); 
        if i==0: up=dn=th=.012
        x=-ln/2+t*ln
        for j in range(m):
            a=j/m*math.tau; ca,sa=math.cos(a),math.sin(a); z=(up if sa>0 else dn)*sa; y=th*ca*(1-.12*max(0,-sa))
            h=sa; c=mixc(mid,back,max(0,min(1,(h-.12)/.5))) if h>0 else mixc(mid,bel,max(0,min(1,(-h-.05)/.5)))
            if stripe and abs(h-stripe[1])<stripe[2]: c=mixc(c,lin(stripe[0]),.9*(1-abs(h-stripe[1])/stripe[2])**.4)
            if bars:
                for b in bars[1]:
                    d=abs(t-b)/bars[2]
                    if d<1: c=mixc(c,lin(bars[0]),.55*(1-d)**.5*max(0,min(1,h+.6)))
            if spots:
                for sx,sz,r in spots[1]:
                    d=math.hypot(t-sx,(h-sz)*.35)/r
                    if d<1: c=mixc(c,lin(spots[0]),.85)
            v.append((x,y+wag(x),z)); col.append(c)
    for i in range(n):
        for j in range(m): k=(j+1)%m; f.append((i*m+j,(i+1)*m+j,(i+1)*m+k,i*m+k))
    f.append(tuple(range(m))); f.append(tuple(reversed(range(n*m,(n+1)*m))))
    me=mesh(v,f); ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT')
    for i,c in enumerate(col): ca.data[i].color=c
    o=[add(me,mat('#fff',.38,attr='Col',sss=.12,coat=.35),sub=1)]
    fm=mat(s['fin'],.45,sss=.25,coat=.2)
    topz=lambda t: max(s['ht']/100*sh(min(.999,max(.001,t)))*fat,stem*min(1,t*2.2)); botz=lambda t: max(s['hb']/100*sh(min(.999,max(.001,t)))*fat,stem*min(1,t*2.2))
    def fan(pts,thick=.035,y=0,rot=None,org=(0,0,0),wagged=True):
        """A puffy fin from a closed outline."""
        c=bpy.data.curves.new('f','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=.004; c.bevel_depth=thick*.5; c.bevel_resolution=4; sp=c.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_cyclic_u=True; sp.order_u=3; sp.resolution_u=6
        for i,(a,b) in enumerate(pts): sp.points[i].co=(a,b,0,1)
        t=bpy.data.objects.new('f',c); S=bpy.context.scene; S.collection.objects.link(t); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
        M=Matrix.Translation(org)@(rot or Matrix.Identity(4))
        for vv in me.vertices:
            w=M@Vector((vv.co.x,vv.co.z,vv.co.y)); w.y+=(wag(w.x) if wagged else wag(org[0])); vv.co=w
        o.append(add(me,fm))
    X=lambda t:-ln/2+t*ln
    for side,key in((1,'dorsal'),(-1,'anal')):
        for d in s.get(key,[]):
            a,b,h=d[:3]; h=h/100*1.15; kind=d[3] if len(d)>3 else ''; Z=topz if side>0 else botz
            lead=.30 if kind in('sickle','sail') else .38; pts=[]
            for i in range(5): t=a+(b-a)*i/4; pts.append((X(t),side*(Z(t)-.045)))
            prof=[(1.02,.25),(.8,.38),(.55,.6),(lead,1.0),(.12,.72)] if kind=='sickle' else [(1.05,.55),(.85,.85),(.55,1.02),(.28,.95),(.05,.5)]
            for u,k in prof: t=a+(b-a)*u; pts.append((X(t)+.05*k,side*(Z(min(1,t))+h*k)))
            fan(pts)
    tx=ln/2; th,tl=s['th']/100*1.1,s['tl']/100*1.05; k=s['tail']
    if k in('fork','lunate'): inn=.42 if k=='fork' else .3; T=[(tx-.07,.05),(tx+tl*.45,th*.62),(tx+tl*.95,th*1.05),(tx+tl*1.05,th*.95),(tx+tl*.66,th*.35),(tx+tl*inn,0),(tx+tl*.66,-th*.35),(tx+tl*1.05,-th*.95),(tx+tl*.95,-th*1.05),(tx+tl*.45,-th*.62),(tx-.07,-.05)]
    else: T=[(tx-.07,.05),(tx+tl*.4,th*.8),(tx+tl*.9,th),(tx+tl*1.12,th*.5),(tx+tl*1.12,-th*.5),(tx+tl*.9,-th),(tx+tl*.4,-th*.8),(tx-.07,-.05)]
    fan(T,.045)
    t=.36; yy=(s['ht']+s['hb'])/200*sh(t)*.66
    flap=.25*math.sin(phase+1)
    for sg in(-1,1): fan([(-.02,-.04),(.10,-.09),(.27,-.10),(.33,-.03),(.27,.05),(.10,.055),(-.02,.04)],.03,rot=Matrix.Rotation(sg*(.55+flap),4,'Z')@Matrix.Rotation(.35,4,'Y'),org=(X(t),sg*yy*.93,-.06),wagged=False)
    ex=s['ex']; er=min(9,s.get('er',7))/100*1.6; ez=-s['ey']/100; kz=sh(ex); hz=ez/(s['ht']/100*kz*fat); ey=(s['ht']+s['hb'])/200*kz*.66*math.sqrt(max(.05,1-hz*hz))
    wh=mat('#FFFFFF',.2,coat=1); bk=mat('#1E1A22',.08,coat=1); hi=mat('#FFFFFF',.3,emit=1)
    for sg in(-1,1):
        o.append(ball((X(ex),sg*(ey-.015),ez),er,wh,(1,.5,1))); o.append(ball((X(ex)-.006,sg*(ey+er*.18),ez),er*.74,bk,(1,.5,1))); o.append(ball((X(ex)-er*.26,sg*(ey+er*.5),ez+er*.3),er*.2,hi))
        o.append(ball((X(ex+.085),sg*ey*1.0,ez-er*1.7),er*.62,mat('#FF9A8A',.7),(1,.25,.6)))
    # small smile
    mo=mat('#6A3A3A',.5); w0=X(.004)
    o.append(tube([(w0+.0,-.05,-.045),(w0+.05,-.09,-.075),(w0+.11,-.125*min(1,sh(.06)*1.2),-.06)],.008,mo)); return o
LOOK={'giant_trevally':dict(spots=('#4B5660',[(.42,.45,.022),(.5,.6,.02),(.58,.42,.022),(.66,.55,.018),(.36,.62,.018)])),'mangrove_jack':dict(bars=('#8A2E22',[.35,.5,.65,.8],.05)),'yellowstripe_scad':dict(stripe=('#FFCF3A',.12,.24)),'indian_mackerel':dict(stripe=('#3F8C8A',.45,.12))}
if __name__=='__main__':
    ids=sys.argv[1].split(','); N=int(sys.argv[2]); px=int(sys.argv[3]); SM=int(sys.argv[4])
    for id in ids:
        for k in (range(N) if len(sys.argv)<6 else [int(sys.argv[5])]):
            kit.reset(); S=kit.S
            sun=bpy.data.lights.new('s','SUN'); sun.energy=3.2; sun.angle=.35; sun.color=(1,.97,.88); so=bpy.data.objects.new('s',sun); S.collection.objects.link(so); so.rotation_euler=(math.radians(38),math.radians(18),0)
            w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; g=nt.nodes.new('ShaderNodeTexCoord'); se=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Generated'],se.inputs[0]); r=ramp(nt,[(0,'#3E97B0'),(.5,'#8FD8DC'),(1,'#F2FFF4')]); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; nt.links.new(se.outputs['Z'],mr.inputs[0]); nt.links.new(mr.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value=.75
            cam=bpy.data.cameras.new('c'); c=bpy.data.objects.new('c',cam); S.collection.objects.link(c); S.camera=c; cam.type='ORTHO'; cam.ortho_scale=3.2; a=math.radians(-16); c.location=(20*math.sin(a),-20*math.cos(a),1.6); c.rotation_euler=(math.pi/2-.08,0,-a*-1); c.rotation_euler[2]=a
            o=build(id,k/N*math.tau,.17,**LOOK.get(id,{})); parent(o,loc=(-.12,0,0))
            render(f'{OUT}f_{id}_{k:02d}.png',px,int(px*.5625),SM,True)
