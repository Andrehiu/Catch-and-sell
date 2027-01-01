"""Toy fish from the game's fish data. python fish.py <id,id|all> <frames|0 for the still> <pixels wide> <samples>"""
import sys,os,json; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,HERE)
import kit; from kit import *
SP=json.load(open(HERE+'fish.json')); OUT=HERE+'out/'
mixc=lambda a,b,t: tuple(a[i]*(1-t)+b[i]*t for i in range(4)); cl=lambda x:max(0,min(1,x))
def build(id,phase,amp):
    """1 unit = 100 px of the old 320×180 drawing, facing -x."""
    s={'ex':.115,'ey':-7,'er':6.5,'th':34,'tl':48,'stem':7,'tail':'fork','x0':30,'x1':236,**SP[id]}; x0,x1=s['x0'],s['x1']; ln=(x1-x0)/100; mid0=(x0+x1)/2; fat=1.12 if s['ht']<50 else 1.0; stem=s['stem']/100; p,q=s['p'],s['q']; pk=p/(p+q); F=lambda u:u**p*(1-u)**q
    sh=lambda t:F(min(.999,max(.0015,t)))/F(pk); bend,wv=s.get('bend',0)/100,s.get('waves',1)
    cz=lambda x: -bend*math.sin(cl((x+ln/2)/ln)*math.pi*wv); wag=lambda x: amp*(max(0,(x+ln/2)/ln)**2)*math.sin(phase-2.6*(x+ln/2)/ln)
    PX=lambda x:(x-mid0)/100; PZ=lambda y:(92-y)/100*fat; X=lambda t:-ln/2+t*ln
    up=lambda t:max(s['ht']/100*sh(t)*fat,stem*min(1,t*2.2)); dn=lambda t:max(s['hb']/100*sh(t)*fat,stem*min(1,t*2.2)); thk=lambda t:max((s['ht']+s['hb'])/200*sh(t)*(.66 if s['ht']<50 else .42),stem*.6*min(1,t*2.2))
    back,mid,bel=[lin(s[k]) for k in('back','mid','belly')]; n,m=48,32; v=[];f=[];col=[];uv=[]
    for i in range(n+1):
        t=i/n; U,D,T=(.012,)*3 if i==0 else (up(t),dn(t),thk(t)); x=X(t)
        for j in range(m):
            a=j/m*math.tau; ca,h=math.cos(a),math.sin(a); z=(U if h>0 else D)*h
            col.append(mixc(mid,back,cl((h-.12)/.5)) if h>0 else mixc(mid,bel,cl((-h-.05)/.5))); uv.append(((x*100+mid0)/320,1-(92-z/fat*100-cz(x)*100)/180)); v.append((x,T*ca*(1-.12*max(0,-h))+wag(x),z+cz(x)))
    for i in range(n):
        for j in range(m): k=(j+1)%m; f.append((i*m+j,(i+1)*m+j,(i+1)*m+k,i*m+k))
    f.append(tuple(range(m))); f.append(tuple(reversed(range(n*m,(n+1)*m))))
    me=mesh(v,f); ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); ul=me.uv_layers.new(name='UV')
    for i,c in enumerate(col): ca.data[i].color=c
    for l in me.loops: ul.data[l.index].uv=uv[l.vertex_index]
    dark=sum(lin(s['mid'])[:3])<.35; bm=mat('#fff',.38,attr='Col',sss=.12,coat=.35); nt=bm.node_tree; N=nt.nodes; L=nt.links; im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(HERE+f'marks/{id}.png'); im.extension='CLIP'; u=N.new('ShaderNodeUVMap'); u.uv_map='UV'; L.new(u.outputs[0],im.inputs[0])
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; vc=[q for q in N if q.type=='VERTEX_COLOR'][0]; L.new(im.outputs['Alpha'],mx.inputs[0]); L.new(vc.outputs[0],mx.inputs[6]); L.new(im.outputs['Color'],mx.inputs[7]); pb=N['Principled BSDF']; L.new(mx.outputs[2],pb.inputs['Base Color'])
    if dark or 'glow' in s: L.new(mx.outputs[2],pb.inputs['Emission Color']); pb.inputs['Emission Strength'].default_value=.28 if dark else .14
    o=[add(me,bm,sub=1)]; fm=mat(s['fin'],.45,sss=.25,coat=.2,emit=.2 if dark else .06)
    def fan(pts,m=fm,thick=.035,rot=None,org=(0,0,0),wagged=True,y=0):
        c=bpy.data.curves.new('f','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=.004; c.bevel_depth=thick*.5; c.bevel_resolution=4; sp=c.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_cyclic_u=True; sp.order_u=3; sp.resolution_u=5
        for i,(a,b) in enumerate(pts): sp.points[i].co=(a,b,0,1)
        t=bpy.data.objects.new('f',c); S=bpy.context.scene; S.collection.objects.link(t); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); M=Matrix.Translation(org)@(rot or Matrix.Identity(4))
        for vv in me.vertices: w=M@Vector((vv.co.x,vv.co.z+y,vv.co.y)); w.y+=wag(w.x) if wagged else wag(org[0]); vv.co=w
        o.append(add(me,m))
    for side,key in((1,'dorsal'),(-1,'anal')):
        for d in s.get(key,[]):
            a,b,h=d[:3]; h=h/100*1.12; kind=d[3] if len(d)>3 else 'soft'; Z=up if side>0 else dn; nb=max(5,int((b-a)*14)); E=lambda t,k:(X(t)+h*k*(.45 if kind=='sickle' else .22),side*(Z(min(1,t))+h*k)+cz(X(t)))
            pts=[(X(a+(b-a)*i/nb),side*(Z(a+(b-a)*i/nb)-.045)+cz(X(a+(b-a)*i/nb))) for i in range(nb+1)]
            kf={'sail':lambda u:math.sin(math.pi*u**.75)**.55,'sickle':lambda u:u/.2 if u<.2 else max(.14,(1-(u-.2)/.8)**2),'long':lambda u:.4+u*.6,'spiny':lambda u:math.sin(math.pi*u)**.4}.get(kind,lambda u:math.sin(math.pi*u)**.5)
            pts+=[E(a+(b-a)*u,kf(u)) for u in [1-i/(nb+3) for i in range(1,nb+3)]]; fan(pts)
    tx,th,tl,k=ln/2,s['th']/100*1.1,s['tl']/100*1.05,s['tail']; bz=cz(tx)
    T={'lunate':[(.45,.62),(.95,1.05),(1.05,.95),(.6,.38),(.3,0)],'fan':[(.4,.75),(.9,1),(1.1,.5),(1.12,0)],'round':[(.35,.85),(.75,.9),(1.08,.45),(1.12,0)],'veil':[(.3,.8),(.75,1.1),(1.05,.85),(.85,.35),(.72,0)],'point':[(.5,.9),(.95,.6),(1.1,0)]}.get(k,[(.45,.62),(.95,1.05),(1.05,.95),(.66,.35),(.42,0)])
    half=[(tx-.07,.05)]+[(tx+tl*a,th*b) for a,b in T]; fan([(a,b+bz) for a,b in half]+[(a,-b+bz) for a,b in reversed(half) if b],thick=.045)
    t=min(.42,s.get('gill',.25)+.10); pec=s.get('pec',26)
    if pec:
        g=pec/26*.9; flap=.25*math.sin(phase+1)
        for sg in(-1,1): fan([(a*g,b*g) for a,b in[(-.02,-.04),(.10,-.09),(.27,-.10),(.33,-.03),(.27,.05),(.10,.055),(-.02,.04)]],thick=.03,rot=Matrix.Rotation(sg*(.55+flap),4,'Z')@Matrix.Rotation(.35,4,'Y'),org=(X(t),sg*thk(t)*.93,-.07+cz(X(t))),wagged=False)
    ex=s['ex']; er=min(10,max(6,s['er']))/100*1.5; ez=-s['ey']/100
    hz=min(.9,abs(ez)/up(ex)) if ez>0 else min(.9,abs(ez)/dn(ex)); ey=thk(ex)*math.sqrt(1-hz*hz); ez+=cz(X(ex)); wh=mat(s.get('eye','#FFFFFF') ,.2,coat=1,emit=.15); bk=mat('#1E1A22',.08,coat=1); hi=mat('#FFFFFF',.3,emit=1)
    for sg in(-1,1):
        o.append(ball((X(ex),sg*(ey-.015),ez),er,wh,(1,.5,1))); o.append(ball((X(ex)-.006,sg*(ey+er*.18),ez),er*.74,bk,(1,.5,1))); o.append(ball((X(ex)-er*.26,sg*(ey+er*.5),ez+er*.3),er*.2,hi))
        if not s.get('noCheek'): cx=ex+.075; o.append(ball((X(cx),sg*thk(cx)*.97,ez-er*1.6),er*.6,mat('#FF9A8A',.7),(1,.25,.6)))
    sy=lambda x: thk(cl((x+ln/2)/ln)) if x>-ln/2 else 0 # how thick the body is there: things on its side sit on that
    for d in s['parts']:
        if d['t']=='ball':
            x,z=PX(d['c'][0]),PZ(d['c'][1]); c=d['fill']
            if d['op']<.6 or not c: continue
            o.append(ball((x,-max(.0,sy(x)*.75 if abs(z-cz(x))<up(cl((x+ln/2)/ln))*.9 else 0),z),d['r']/100*1.1,mat(c,.25,coat=.6,emit=.9 if d['r']>4 and sum(lin(c)[:3])>1.6 else .1)))
        elif d['t']=='tube':
            st=d['stroke'] or '#4A3B2E'; P3=[]
            for a,b in d['p']: x,z=PX(a),PZ(b); on=x>-ln/2 and -dn(cl((x+ln/2)/ln))<z-cz(x)<up(cl((x+ln/2)/ln)); P3.append((x,(-sy(x)*.9 if on else -.03)+wag(x),z))
            o.append(tube(P3,max(.014,d['w']/200*1.1),mat(st,.5,emit=.1)))
        else:
            x=sum(PX(a) for a,_ in d['p'])/len(d['p']); lay=-sy(x)*.95 if x>-ln/2+.05 else 0
            if d['p']: fan([(PX(a),PZ(b)) for a,b in d['p']],m=mat(d['fill'],.5,sss=.05),thick=.03 if lay==0 else .012,y=lay-(.03 if sum(lin(d['fill'])[:3])>2 and lay else 0))
    w0=X(.004); zc=cz(w0); o.append(tube([(w0,-.05,-.045+zc),(w0+.05,-thk(.03)-.012,-.075+zc),(w0+.11,-thk(.06)-.006,-.06+zc)],.008,mat('#6A3A3A',.5))); return o,(mid0-160)/100
if __name__=='__main__':
    ids=list(SP) if sys.argv[1]=='all' else sys.argv[1].split(','); N=int(sys.argv[2]); px=int(sys.argv[3]); SM=int(sys.argv[4])
    for id in ids:
        for k in range(max(1,N)):
            kit.reset(); S=kit.S
            sun=bpy.data.lights.new('s','SUN'); sun.energy=3.2; sun.angle=.35; sun.color=(1,.97,.88); so=bpy.data.objects.new('s',sun); S.collection.objects.link(so); so.rotation_euler=(math.radians(38),math.radians(18),0)
            w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; g=nt.nodes.new('ShaderNodeTexCoord'); se=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Generated'],se.inputs[0]); r=ramp(nt,[(0,'#3E97B0'),(.5,'#8FD8DC'),(1,'#F2FFF4')]); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; nt.links.new(se.outputs['Z'],mr.inputs[0]); nt.links.new(mr.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value=.85
            cam=bpy.data.cameras.new('c'); c=bpy.data.objects.new('c',cam); S.collection.objects.link(c); S.camera=c; cam.type='ORTHO'; cam.ortho_scale=3.3; a=math.radians(-16); c.location=(20*math.sin(a),-20*math.cos(a),1.6); c.rotation_euler=(math.pi/2-.08,0,a)
            o,dx=build(id,k/max(1,N)*math.tau,.17 if N else .05); parent(o,loc=(dx,0,0)); render(OUT+(f'swim_{id}_{k}.png' if N else f'still_{id}.png'),px,int(px*.5625),SM,True)
