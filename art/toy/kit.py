import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise
def lin(h):
    h=h.lstrip('#'); h=''.join(x*2 for x in h) if len(h)==3 else h; c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
S=bpy.context.scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global S; S=bpy.context.scene
    S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'
    S.cycles.max_bounces=6; S.cycles.diffuse_bounces=3; S.cycles.glossy_bounces=3; S.cycles.transparent_max_bounces=8
    S.cycles.caustics_reflective=False; S.cycles.caustics_refractive=False; S.cycles.sample_clamp_indirect=4
    S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
    return S
def ramp(nt,stops,interp='EASE'):
    r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation=interp; e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for el,(p,c) in zip(e,stops): el.position=p; el.color=lin(c) if isinstance(c,str) else c
    return r
WATER=[(.0,'#0F4E74'),(.20,'#14678A'),(.30,'#1E8AA6'),(.44,'#3DB5BF'),(.56,'#74DAD0'),(.64,'#9DEBDB')]  # by height on screen (0 bottom, 1 top)
def fog(nt,shader,near=.05,far=.93,span=8.5):
    """Everything under water fades into the colour of the water behind it."""
    N=nt.nodes; L=nt.links
    win=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(win.outputs['Window'],sx.inputs[0])
    r=ramp(nt,WATER,'LINEAR'); L.new(sx.outputs['Y'],r.inputs[0])
    em=N.new('ShaderNodeEmission'); L.new(r.outputs[0],em.inputs[0])
    g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0])
    m=N.new('ShaderNodeMapRange'); m.inputs[1].default_value=-.3; m.inputs[2].default_value=span; m.inputs[3].default_value=near; m.inputs[4].default_value=far; L.new(sp.outputs['Y'],m.inputs[0])
    p=N.new('ShaderNodeMath'); p.operation='POWER'; p.inputs[1].default_value=.75; L.new(m.outputs[0],p.inputs[0])
    mix=N.new('ShaderNodeMixShader'); L.new(p.outputs[0],mix.inputs[0]); L.new(shader,mix.inputs[1]); L.new(em.outputs[0],mix.inputs[2])
    return mix.outputs[0]
def mat(col,rough=.55,sss=.0,under=False,attr=None,caustic=0,bump=0,bscale=30,coat=0,emit=0,col2=None,wet=False):
    m=bpy.data.materials.new('m'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links
    b=N['Principled BSDF']; out=N['Material Output']; b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.25
    b.inputs['Specular IOR Level'].default_value=.35
    src=None
    if attr: a=N.new('ShaderNodeVertexColor'); a.layer_name=attr; src=a.outputs[0]
    elif col2: # lighter on top
        g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'],s.inputs[0]); r=ramp(nt,[(.35,col),(.95,col2)]); 
        mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; L.new(s.outputs['Z'],mr.inputs[0]); L.new(mr.outputs[0],r.inputs[0]); src=r.outputs[0]
    else: c=N.new('ShaderNodeRGB'); c.outputs[0].default_value=lin(col); src=c.outputs[0]
    if sss:
        b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.5,.3,.2); b.inputs['Subsurface Scale'].default_value=.12
    if caustic:
        t=N.new('ShaderNodeNewGeometry'); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.3; L.new(t.outputs['Position'],nz.inputs['Vector'])
        ad=N.new('ShaderNodeVectorMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=(.7,.7,0); L.new(nz.outputs['Color'],ad.inputs[0]); L.new(t.outputs['Position'],ad.inputs[2])
        fl=N.new('ShaderNodeVectorMath'); fl.operation='MULTIPLY'; fl.inputs[1].default_value=(1,1,.25); L.new(ad.outputs[0],fl.inputs[0])
        v=N.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=2.6; L.new(fl.outputs[0],v.inputs['Vector'])
        r=ramp(nt,[(0,(1,1,1,1)),(.05,(.45,.45,.45,1)),(.16,(0,0,0,1))]); L.new(v.outputs['Distance'],r.inputs[0])
        s=N.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Normal'],s.inputs[0]); up=N.new('ShaderNodeMapRange'); up.inputs[1].default_value=.1; up.inputs[2].default_value=.9; L.new(s.outputs['Z'],up.inputs[0])
        mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(r.outputs[0],mu.inputs[0]); L.new(up.outputs[0],mu.inputs[1])
        k=N.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=caustic; L.new(mu.outputs[0],k.inputs[0])
        b.inputs['Emission Color'].default_value=lin('#E9FFE0'); L.new(k.outputs[0],b.inputs['Emission Strength'])
    elif emit: L.new(src,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    L.new(src,b.inputs['Base Color'])
    if bump:
        nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=bscale; nz.inputs['Detail'].default_value=3; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02
        tc=N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'],nz.inputs['Vector']); L.new(nz.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    sh=b.outputs[0]
    if under: sh=fog(nt,sh)
    if wet: # the part of the hull below the waterline
        g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],s.inputs[0]); r=ramp(nt,[(.49,(.6,.6,.6,1)),(.5,(0,0,0,1))],'LINEAR'); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; L.new(s.outputs['Z'],mr.inputs[0]); L.new(mr.outputs[0],r.inputs[0])
        em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=lin('#C98A78'); mx=N.new('ShaderNodeMixShader'); L.new(r.outputs[0],mx.inputs[0]); L.new(sh,mx.inputs[1]); L.new(em.outputs[0],mx.inputs[2]); sh=mx.outputs[0]
    L.new(sh,out.inputs['Surface']); return m
def add(me,m,name='o',smooth=True,sub=0,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1)):
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=scale
    if m: me.materials.append(m)
    if smooth and hasattr(me,'polygons'): me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if sub: x=o.modifiers.new('s','SUBSURF'); x.levels=sub; x.render_levels=sub
    return o
def mesh(v,f): me=bpy.data.meshes.new('me'); me.from_pydata([tuple(x) for x in v],[],f); me.update(); return me
def ball(p,r,m,sc=(1,1,1),rot=(0,0,0),seg=40):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=r); me=bpy.data.meshes.new('b'); bm.to_mesh(me); return add(me,m,loc=p,scale=sc,rot=rot)
def box(p,s,m,r=.04,rot=(0,0,0)):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); me=bpy.data.meshes.new('c'); bm.to_mesh(me)
    for v in me.vertices: v.co=Vector((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))
    o=add(me,m,loc=p,rot=rot); b=o.modifiers.new('b','BEVEL'); b.width=r; b.segments=5; return o
def lathe(prof,m,loc=(0,0,0),rot=(0,0,0),n=48,wob=0,sub=1,scale=(1,1,1)):
    v=[];f=[]
    for r,z in prof:
        for i in range(n):
            a=i/n*math.tau; v.append((r*math.cos(a),r*math.sin(a),z+wob*math.sin(a*2+.6)*(r**2)*9))
    for j in range(len(prof)-1):
        for i in range(n): k=(i+1)%n; f.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    return add(mesh(v,f),m,sub=sub,loc=loc,rot=rot,scale=scale)
def tube(pts,r,m,taper=None,res=10):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=min(4,len(pts)); s.resolution_u=res
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=taper[i] if taper else 1
    return add(c,m)
def blob(balls,m,vox=.02,it=10,fac=.6,loc=(0,0,0),rough=0,rs=3,seed=0,scale=(1,1,1),rot=(0,0,0)):
    """Balls melted together: the soft clay look."""
    bm=bmesh.new()
    for p,r in balls:
        t=bmesh.ops.create_icosphere(bm,subdivisions=3,radius=r); bmesh.ops.translate(bm,verts=t['verts'],vec=Vector(p))
    me=bpy.data.meshes.new('bl'); bm.to_mesh(me); o=add(me,m,loc=loc,scale=scale,rot=rot)
    a=o.modifiers.new('r','REMESH'); a.mode='VOXEL'; a.voxel_size=vox; a.use_smooth_shade=True
    if rough:
        tx=bpy.data.textures.new('n','CLOUDS'); tx.noise_scale=1/rs; d=o.modifiers.new('d','DISPLACE'); d.texture=tx; d.strength=rough; d.texture_coords='GLOBAL'
    b=o.modifiers.new('s','SMOOTH'); b.factor=fac; b.iterations=it; return o
def path(a,b,bend,r0,r1,n=12):
    a=Vector(a);b=Vector(b);bend=Vector(bend); return [(a.lerp(b,i/(n-1))+bend*math.sin(math.pi*i/(n-1)),r0+(r1-r0)*i/(n-1)) for i in range(n)]
def leaf(l,w,m,bend=.5,thick=.02,loc=(0,0,0),rot=(0,0,0),n=10,sub=2,cup=.25):
    """A puffy leaf along +x that droops."""
    v=[];f=[]
    for i in range(n+1):
        t=i/n; ww=w*(math.sin(math.pi*min(1,t*.94+.05))**.7); x=l*t; z=-bend*l*t*t
        for y,dz in ((-ww,-cup*ww),(0,0),(ww,-cup*ww)): v.append((x,y,z+dz))
    for i in range(n):
        for k in (0,1): a=i*3+k; f.append((a,a+3,a+4,a+1))
    o=add(mesh(v,f),m,loc=loc,rot=rot); s=o.modifiers.new('so','SOLIDIFY'); s.thickness=thick; s.offset=0; x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=sub; return o
def parent(objs,loc=(0,0,0),rot=(0,0,0),scale=1):
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent=e
    e.location=loc; e.rotation_euler=rot; e.scale=(scale,)*3; return e
def render(path,w,h,samples=48,transparent=False):
    S.render.resolution_x=w; S.render.resolution_y=h; S.render.resolution_percentage=100; S.cycles.samples=samples; S.render.film_transparent=transparent; S.render.filepath=path; bpy.ops.render.render(write_still=True)
