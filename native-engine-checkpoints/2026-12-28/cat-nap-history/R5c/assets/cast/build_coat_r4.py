"""R4 original soft coat: retain all model topology, rigs and UVs from our R3.
Produces a fully embedded GLB and prints a concise reproducibility record.
Pass the frozen R3 Cast.glb as input and a separate R4 output.
"""
from pathlib import Path
import argparse,binascii,hashlib,json,struct,zlib
import numpy as np

FROZEN="60e51a48376b98ff4ba5667472a94caf6ae9ecf4bdbb5cf1b693759d404314ea"
def sha(data): return hashlib.sha256(data).hexdigest()
def png(rgb):
    buf=np.uint8(np.clip(rgb,0,1)*255+.5)
    h,w,n=buf.shape
    def ch(k,b): return struct.pack(">I",len(b))+k+b+struct.pack(">I",binascii.crc32(k+b)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ch(b'IDAT',zlib.compress(b''.join(b'\0'+row.tobytes() for row in buf),9))+ch(b'IEND',b'')
def coat(size=512):
    # Soft directional patches, never noisy independent per-pixel white specks.
    # Periodic author field plus tapered hand-drawn clumps with curled tips.
    rng=np.random.default_rng(751024)
    y,x=np.mgrid[:size,:size].astype('f4')/size
    tau=2*np.pi
    def tile(nx,ny):
        a=rng.uniform(-1,1,(ny,nx));xx=x*nx; yy=y*ny
        u=xx%1;v=yy%1;u=u*u*(3-2*u);v=v*v*(3-2*v)
        i=xx.astype('i4');j=yy.astype('i4')
        return (a[j%ny,i%nx]*(1-u)+a[j%ny,(i+1)%nx]*u)*(1-v)+(a[(j+1)%ny,i%nx]*(1-u)+a[(j+1)%ny,(i+1)%nx]*u)*v
    field=tile(3,5)*.52+tile(9,13)*.30+tile(19,31)*.18
    fine=tile(66,24)*.57+tile(43,40)*.32+tile(111,87)*.11
    color=.925+.045*field+.025*fine
    height=.34*field+.11*fine
    # Many fine down fibres grouped in irregular, directional islands.
    def mark(cx,cy,length,width,bend,angle,strength):
        pad=int(np.ceil(length+3*width+3))
        rx=np.arange(int(cx)-pad,int(cx)+pad+1);ry=np.arange(int(cy)-pad,int(cy)+pad+1)
        Y,X=np.meshgrid(ry-cy,rx-cx,indexing='ij')
        st=(X*np.cos(angle)+Y*np.sin(angle))/length
        lateral=-X*np.sin(angle)+Y*np.cos(angle)-bend*np.maximum(0,1-st*st)
        edge=np.clip(1-st*st,0,1)
        width2=width*(.21+.79*edge)
        d=np.exp(-1.8*(lateral/width2)**2)*edge**.85
        # Gentle dark base and sunny outside edge, both co-directed rather than noisy.
        rim=np.exp(-2.1*((lateral-.94*width2)/width2)**2)*edge**1.35
        iy=ry%size; ix=rx%size
        color[np.ix_(iy,ix)]+=strength*(-.080*d+.060*rim)
        height[np.ix_(iy,ix)]+=strength*(.074*d-.030*rim)
    for _ in range(545):
        cx,cy=rng.uniform(0,size,2)
        heading=1.57+.22*np.sin(tau*cx/size)+.19*np.sin(tau*(cy/size+cx/size)) +rng.uniform(-.12,.12)
        gain=rng.uniform(.50,1.)
        for j in range(rng.integers(2,5)):
            mark(cx+(j-1.2)*rng.uniform(1.6,3.),cy+rng.uniform(-2.7,2.7),rng.uniform(4.5,11.8),rng.uniform(.68,1.55),rng.uniform(-1.5,.8),heading+rng.uniform(-.22,.22),gain)
    # Coarser silken bands and restraint at minification; no animation of the hair field.
    color=np.clip(color,.67,1.)
    dy=(np.roll(height,-1,0)-np.roll(height,1,0))*2.7
    dx=(np.roll(height,-1,1)-np.roll(height,1,1))*2.7
    normals=np.stack([-dx,dy,np.ones_like(dx)],axis=-1); normals/=np.linalg.norm(normals,axis=-1,keepdims=True)
    return png(np.repeat(color[...,None],3,axis=-1)),png(.5+.5*normals)

def main(src,dest):
    assert src.resolve()!=dest.resolve()
    orig=src.read_bytes(); assert sha(orig)==FROZEN
    jslen,typ=struct.unpack_from('<II',orig,12); j=json.loads(orig[20:20+jslen])
    start=20+jslen+8; binary=bytearray(orig[start:start+j['buffers'][0]['byteLength']])
    originalGeometry=sha(json.dumps((j['meshes'],j['nodes'],j['accessors']),sort_keys=True).encode())
    maps=dict(zip(('furColor','furNormal'),coat()))
    for img in j['images']:
        if img['name'] not in maps:continue
        im=maps[img['name']]
        while len(binary)%4:binary.append(0)
        # R3 views stay untouched for direct audit; material samples only the new map.
        img['bufferView']=len(j['bufferViews'])
        j['bufferViews'].append({'buffer':0,'byteOffset':len(binary),'byteLength':len(im)})
        binary.extend(im)
    for mat in j['materials']:
        if mat['name'].startswith('fur_'):
            pbr=mat['pbrMetallicRoughness']
            pbr['roughnessFactor']={'fur_black':.83,'fur_calico':.89,'fur_tabby':.86,'fur_snow':.94,'fur_kit':.93,'fur_paw':.94}.get(mat['name'],.90)
            mat['normalTexture']['scale']=.21
            if mat['name']=='fur_black':
                # A subtle blue-grey undercoat rather than brown plastic in broad sunlight.
                mat['emissiveFactor']=[.0077,.0099,.015]
                pbr['baseColorFactor']=[.963,1.,1.,1.]
    assert originalGeometry==sha(json.dumps((j['meshes'],j['nodes'],j['accessors']),sort_keys=True).encode())
    assert orig[start:start+j['buffers'][0]['byteLength']]==bytes(binary[:j['buffers'][0]['byteLength']])
    j['buffers'][0]['byteLength']=len(binary); j['asset']['generator']='CatNap R4 original groom / R3 immutable geometry'
    jraw=json.dumps(j,separators=(',',':')).encode();jraw+=b' '*((-len(jraw))%4);binary+=b'\0'*((-len(binary))%4)
    glb=struct.pack('<III',0x46546c67,2,28+len(jraw)+len(binary))+struct.pack('<II',len(jraw),0x4e4f534a)+jraw+struct.pack('<II',len(binary),0x004e4942)+binary
    dest.write_bytes(glb)
    print(json.dumps({'source':FROZEN,'result':sha(glb),'bytes':len(glb),'unchangedMeshNodeAccessor':originalGeometry,'fibreAlbedo':sha(maps['furColor']),'fibreNormal':sha(maps['furNormal'])}))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('r3',type=Path);p.add_argument('r4',type=Path);a=p.parse_args();main(a.r3,a.r4)
