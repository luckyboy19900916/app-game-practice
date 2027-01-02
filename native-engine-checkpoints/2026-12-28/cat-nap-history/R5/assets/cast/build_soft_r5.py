"""R5 genuine GPU morph geometry from our immutable R4 original.
All R4 vertices, skin colors, texture bytes and topology are preserved.
Morph targets are spatial polynomials in each cat's neutral root coordinate:
Q = z^2 + 0.72*x^2, Z=z, X=x. The three basis terms per drift axis are
combined at runtime about the actual grab point. No root translation,
physics or puzzle shape edits. Relative normal derivatives included.
"""
import argparse, pathlib, json, struct, hashlib
import numpy as np
P=pathlib.Path
FROZEN="83878440c250976a4674b227571c30ca196ffb8db15244a99eb196d58fab0ce4"
CATS=["Black","Calico","Snow","Tabby","Kit"]
NAMES=["PullXQ","PullXZ","PullXX","PullZQ","PullZZ","PullZX","YieldY","Respire","Droop","Gather"]
AMP=.24
def sha(data):return hashlib.sha256(data).hexdigest()
def vec(v):return np.array(v,dtype=np.float32)
def main(src,dest):
    assert src.resolve()!=dest.resolve()
    old=src.read_bytes();assert sha(old)==FROZEN
    jslen=struct.unpack_from('<I',old,12)[0]
    j=json.loads(old[20:20+jslen]); start=28+jslen
    orig=old[start:start+j['buffers'][0]['byteLength']]
    binary=bytearray(orig)
    nodes,meshes,acc,views=j['nodes'],j['meshes'],j['accessors'],j['bufferViews']
    # Immutable topology and auxiliary materials are never synthesized or swapped.
    mapped={}
    def descend(idx,pt,cat=None):
        n=nodes[idx]; name=n['name']
        if name in CATS:cat=name;pt=vec([0,0,0])
        assert not any(a in n for a in ('rotation','matrix','scale'))
        off=pt+vec(n.get('translation',[0,0,0]))
        if 'mesh' in n:
            assert n['mesh'] not in mapped and cat
            mapped[n['mesh']]=(cat,off)
        for ch in n.get('children',[]):descend(ch,off,cat)
    descend(0,vec([0,0,0]))
    assert len(mapped)==len(meshes)
    def data(idx):
        a=acc[idx];v=views[a['bufferView']]
        assert a['componentType']==5126 and a['type']=='VEC3'
        assert v.get('byteStride',12)==12
        offset=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(orig,dtype='<f4',count=a['count']*3,offset=offset).reshape((-1,3))
    allpts={cat:[] for cat in CATS};tot=0
    for i,m in enumerate(meshes):
        cat,off=mapped[i]
        for pr in m['primitives']:
            p=data(pr['attributes']['POSITION'])+off;allpts[cat].append(p);tot+=len(p)
    mets={}
    for k,pts in allpts.items():
        p=np.concatenate(pts); low=p.min(0);high=p.max(0)
        mets[k]={'center':((low+high)*.5).tolist(),'span':(high-low).tolist(),'low':low.tolist(),'high':high.tolist()}
    def append(a):
        q=np.asarray(a,dtype='<f4')
        while len(binary)%4:binary.append(0)
        views.append({'buffer':0,'byteOffset':len(binary),'byteLength':q.nbytes})
        acc.append({'bufferView':len(views)-1,'componentType':5126,'count':len(q),'type':'VEC3',
                    'min':q.min(0).tolist(),'max':q.max(0).tolist()})
        binary.extend(q.tobytes());return len(acc)-1
    for i,m in enumerate(meshes):
        cat,off=mapped[i];center=vec(mets[cat]['center']);span=vec(mets[cat]['span'])
        m['extras']={'targetNames':NAMES};m['weights']=[0.]*len(NAMES)
        for pr in m['primitives']:
            p=data(pr['attributes']['POSITION'])+off
            n=data(pr['attributes']['NORMAL'])
            x,z=(p[:,0]-center[0])/span[0],(p[:,2]-center[2])/span[2]
            y=np.maximum(0.,p[:,1]);h=max(.1,float(mets[cat]['high'][1]));q=z*z+.72*x*x
            gq=np.column_stack((1.44*x/span[0],np.zeros(len(p)),2*z/span[2]))
            gz=np.tile([0.,0.,1./span[2]],(len(p),1));gx=np.tile([1./span[0],0.,0.],(len(p),1))
            specs=[]
            for axis in (0,2):
                for f,g in [(q,gq),(z,gz),(x,gx)]:
                    specs.append((axis,AMP*f,AMP*g))
            # Compress from the rug contact towards the belly/crown, never below y=0.
            yp=y/h
            gy=np.column_stack((np.zeros(len(p)),-.34*yp,np.zeros(len(p))))
            specs.append((1,-.17*h*yp*yp,gy))
            # Local breathing: the back/belly changes shape, the paws remain on the rug.
            env=np.maximum(.35,1-1.6*z*z)
            resp=.052*yp*yp*env
            rg=np.column_stack((np.zeros(len(p)),.104*yp*env/h,-.052*yp*yp*3.2*z/span[2]))
            specs.append((1,resp,rg))
            # A small visible hang of the remote underside during lifting; lower skin follows gravity.
            specs.append((1,-.155*q,-.155*gq))
            targets=[]
            for ax,d,g in specs:
                disp=np.zeros_like(p);disp[:,ax]=d
                # Inverse transpose of J for deformation d = e_axis * scalar(p).
                div=1+g[:,ax];assert np.all(div>.35),(cat,ax,float(div.min()))
                nn=n-g*n[:,ax,None]/div[:,None]
                nn/=np.maximum(1e-12,np.linalg.norm(nn,axis=1,keepdims=True))
                nd=nn-n
                targets.append({'POSITION':append(disp),'NORMAL':append(nd)})
            # Held body gathers like soft dough: the width narrows by a spatially
            # varying amount and the length stretches. Entire face and tail share
            # this field. No rigid transform can reproduce it.
            dx=-.27*(p[:,0]-center[0])*(1-1.5*z*z)
            dz=.080*(p[:,2]-center[2])*(1-x*x)
            gather=np.column_stack((dx,np.zeros(len(p)),dz))
            J=np.tile(np.eye(3,dtype=np.float32),(len(p),1,1))
            J[:,0,0]+=-.27*(1-1.5*z*z)
            J[:,0,2]+=.81*(p[:,0]-center[0])*z/span[2]
            J[:,2,0]+=-.160*(p[:,2]-center[2])*x/span[0]
            J[:,2,2]+=.080*(1-x*x)
            gn=np.linalg.solve(J.transpose(0,2,1),n[...,None])[...,0]
            gn/=np.maximum(1e-12,np.linalg.norm(gn,axis=1,keepdims=True))
            targets.append({'POSITION':append(gather),'NORMAL':append(gn-n)})
            pr['targets']=targets
    j['buffers'][0]['byteLength']=len(binary)
    assert orig==bytes(binary[:len(orig)])
    j['asset']['generator']='CatNap R5 spatial grip-dependent original GPU morph geometry'
    jr=json.dumps(j,separators=(',',':')).encode();jr+=b' '*((-len(jr))%4);binary+=b'\0'*((-len(binary))%4)
    out=struct.pack('<III',0x46546c67,2,28+len(jr)+len(binary))+struct.pack('<II',len(jr),0x4e4f534a)+jr+struct.pack('<II',len(binary),0x004e4942)+binary
    dest.write_bytes(out)
    meta={'source':FROZEN,'output':sha(out),'sourceBinSha':sha(orig),'sourceBinBytes':len(orig),'vertices':tot,'morphTargetsPerPrimitive':len(NAMES),'morphNames':NAMES,'morphAmplitude':AMP,'metrics':mets,'bytes':len(out)}
    (dest.parent/'soft_basis.json').write_text(json.dumps(meta,indent=2),encoding='utf-8')
    print(json.dumps(meta,separators=(',',':')))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('r4',type=P);p.add_argument('r5',type=P);a=p.parse_args();main(a.r4,a.r5)
