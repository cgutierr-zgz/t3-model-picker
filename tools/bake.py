"""Blender 5.2, factory startup. Bake a studio probe and face accessibility."""
from pathlib import Path
import math, json, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

assets=Path(__file__).resolve().parents[1]/'assets'
lines=(assets/'canonical_face_model.obj').read_text().splitlines()
vertices=[tuple(map(float,l.split()[1:])) for l in lines if l.startswith('v ')]
faces=[[int(v.split('/')[0])-1 for v in l.split()[1:]] for l in lines if l.startswith('f ')]
mesh=bpy.data.meshes.new('Face')
mesh.from_pydata(vertices,[],faces)
mesh.update()
tree=BVHTree.FromPolygons(vertices,faces,all_triangles=True)
ao=[]
for v in mesh.vertices:
    n=v.normal.normalized()
    u=n.orthogonal().normalized()
    w=n.cross(u)
    shadow=0
    for i in range(128):
        r=math.sqrt((i+.5)/128)
        a=i*2.39996323
        ray=u*(r*math.cos(a))+w*(r*math.sin(a))+n*math.sqrt(1-r*r)
        hit=tree.ray_cast(v.co+n*.015,ray,3.8)[3]
        if hit is not None:
            shadow+=1-hit/3.8
    ao.append(round(max(.4,1-1.6*shadow/128),4))
(assets/'face-ao.json').write_text(json.dumps(ao)+'\n')
print('Face AO',min(ao),max(ao),flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='BLENDER_EEVEE'
sc.render.resolution_x=sc.render.resolution_y=256
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='Standard'
sc.world=bpy.data.worlds.new('Blackout')
sc.world.color=(.003,.003,.006)
if hasattr(sc,'eevee'):sc.eevee.taa_render_samples=4
def panel(location,scale,color):
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj=bpy.context.object
    obj.scale=scale
    m=bpy.data.materials.new('Bounce')
    m.use_nodes=True
    nodes=m.node_tree.nodes
    emitter=nodes.new('ShaderNodeEmission')
    emitter.inputs['Color'].default_value=(*color,1)
    m.node_tree.links.new(emitter.outputs[0],nodes['Material Output'].inputs[0])
    obj.data.materials.append(m)
panel((0,0,3),(1.2,1.9,.05),(1,.96,.93))
panel((0,0,-1.7),(1.6,7,.05),(.083,.061,.055))
for side in [-1,1]:
    panel((side*1.52,0,-1.64),(.05,7,.03),(.92,.9,1))
    panel((side*3,1,.28),(.04,.23,1.8),(.74,.82,1))
    panel((side*2.5,-2,1),(.1,.45,1.44),(1,.77,.61))
panel((0,-4,1.3),(1.32,.03,.68),(.48,.35,.29))
bpy.ops.object.camera_add()
cam=sc.camera=bpy.context.object
cam.data.angle=math.pi/2
for name,axis,up in [('px',(-1,0,0),'Y'),('nx',(1,0,0),'Y'),('py',(0,0,1),'Y'),('ny',(0,0,-1),'Y'),('pz',(0,-1,0),'Y'),('nz',(0,1,0),'Y')]:
    cam.rotation_euler=Vector(axis).to_track_quat('-Z',up).to_euler()
    sc.render.filepath=str(assets/'studio'/(name+'.png'))
    bpy.ops.render.render(write_still=True)
