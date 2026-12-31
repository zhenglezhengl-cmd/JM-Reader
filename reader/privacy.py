"""Static manifest edit for the pinned, UTF-16 base. Keep launcher and all permission declarations."""
import hashlib
from pathlib import Path
from struct import pack, unpack_from, pack_into
APP="app.jm.ui.Privacy"
GATE="app.jm.ui.Challenge"
DEX="f212f8cd5fe1f314c1c362a527ad891c45dac5d87c3bdb506108709e57aad626"

def classes():
    data=Path(__file__).with_name("native").joinpath("classes2.dex").read_bytes()
    if hashlib.sha256(data).hexdigest()!=DEX:raise ValueError("privacy module digest")
    return data

def register(data):
    b=bytearray(data)
    p=8
    kind,h,size,n,styles,flags,start,st=unpack_from("<HH6I",b,p)
    if (kind,h,n,styles,flags,start,st)!=(1,28,77,0,0,336,0):raise ValueError("unexpected pool")
    def idx(s):
        raw=pack("<H",len(s))+s.encode("utf-16le")+bytes(2)
        return next(i for i in range(n) if b.startswith(raw,p+start+unpack_from("<I",b,p+h+4*i)[0]))
    ns,name,exp,activity,application=map(idx,["http://schemas.android.com/apk/res/android","name","exported","activity","application"])
    extra=bytearray()
    offsets=bytearray()
    for s in (APP,GATE):
        offsets+=pack("<I",size-start+len(extra))
        extra+=pack("<H",len(s))+s.encode("utf-16le")+bytes(2)
    extra+=bytes(-len(extra)%4)
    b[p+size:p+size]=extra
    b[p+start:p+start]=offsets
    size+=len(extra)+len(offsets)
    pack_into("<II",b,p+4,size,n+2)
    pack_into("<I",b,p+20,start+len(offsets))
    null=0xffffffff
    def named(i):return pack("<IIIHBBI",ns,name,i,8,0,3,i)
    pos=p+size
    while pos<len(b):
        k,header,span=unpack_from("<HHI",b,pos)
        if k==258 and unpack_from("<I",b,pos+20)[0]==application:
            if header!=16 or span!=256:raise ValueError("unexpected application")
            b[pos+96:pos+96]=named(n)
            pack_into("<I",b,pos+4,span+20)
            pack_into("<H",b,pos+28,12)
            attr=named(n+1)+pack("<IIIHBBI",ns,exp,null,8,0,18,0)
            gate=pack("<HHIIIII6H",258,16,36+len(attr),1,null,null,activity,20,20,2,0,0,0)+attr
            gate+=pack("<HHIIIII",259,16,24,1,null,null,activity)
            b[pos+span+20:pos+span+20]=gate
            pack_into("<I",b,4,len(b))
            return bytes(b)
        pos+=span
    raise ValueError("application not found")
