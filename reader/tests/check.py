"""Check the Android resource edits, extract only JS to a tempdir, run offline fixtures."""
import subprocess,sys,tempfile,struct,hashlib,json
from pathlib import Path
from zipfile import ZipFile
TESTS=Path(__file__).resolve().parent
sys.path.insert(0,str(TESTS.parent))
from build import ORIGINAL,STABLE,PREVIEW,label_for,TITLE,BASE_HASH,VERSION,VERSION_CODE,payload
def u32(data,pos):
    return struct.unpack_from('<I',data,pos)[0]
def pool(b,p):
    t,h,size,count,styles,flags,st,sty=struct.unpack_from('<HH6I',b,p)
    assert t==1 and not sty and not styles
    result=[]
    for j in range(count):
        i=p+st+u32(b,p+h+4*j)
        assert p+st<=i<p+size
        if flags&0x100:
            i+=2 if b[i]&128 else 1
            n=b[i];i+=1
            if n&128:
                n=((n&127)<<8)|b[i];i+=1
            s=b[i:i+n].decode('utf8');assert b[i+n]==0
        else:
            n=struct.unpack_from('<H',b,i)[0]
            i+=2;s=b[i:i+2*n].decode('utf-16le');assert b[i+2*n:i+2*n+2]==b'\0\0'
        result.append(s)
    return result
def manifest(b):
    strings=pool(b,8);i=8;tags=[]
    while i<len(b):
        t,h,size=struct.unpack_from('<HHI',b,i)
        assert size%4==0 and size>=8 and i+size<=len(b)
        if t==0x102:
            _,name,start,width,n=struct.unpack_from('<IIHHH',b,i+h);attrs={}
            for j in range(n):
                _,idx,_,_,_,ty,val=struct.unpack_from('<IIIHBBI',b,i+h+start+j*width)
                attrs[strings[idx]]=strings[val] if ty==3 else val
            tags.append((strings[name],attrs))
        i+=size
    assert i==len(b)==u32(b,4)
    return tags
def check(base,apk):
    assert hashlib.sha256(base.read_bytes()).hexdigest()==BASE_HASH
    with ZipFile(base) as old, ZipFile(apk) as z:
        assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))
        before=manifest(old.read('AndroidManifest.xml'));after=manifest(z.read('AndroidManifest.xml'))
        app=after[0][1]['package'];assert app in (STABLE,PREVIEW,ORIGINAL)
        LABEL=label_for(app)
        before[0][1].update(versionName=VERSION,versionCode=VERSION_CODE)
        from privacy import APP, GATE, classes
        assert z.read('classes2.dex')==classes()
        index=next(i for i,t in enumerate(before) if t[0]=='application')
        before[index][1]['name']=APP
        before.insert(index+1,('activity',dict(name=GATE,exported=0)))
        assert [(tag,{k:v.replace(ORIGINAL,app) if isinstance(v,str) else v for k,v in a.items()}) for tag,a in before]==after
        assert json.loads(z.read('assets/capacitor.config.json'))['appId']==app
        assert old.read('classes.dex')==z.read('classes.dex')
        from ui import check_ui
        check_ui(old,z,LABEL)
        res=z.read('resources.arsc')
        assert len(res)==u32(res,4)
        assert pool(res,12)==[LABEL if s==TITLE else s.replace(ORIGINAL,app) for s in pool(old.read('resources.arsc'),12)]
        assert res[12+u32(res,16)+12:12+u32(res,16)+12+len(app)*2].decode('utf-16le')==app
        expected=payload(base,app)
        assert all(z.read(n)==v[0] for n,v in expected.items())
        aligned=0
        for info in z.infolist():
            if info.compress_type==0:
                z.fp.seek(info.header_offset+26)
                a,b=struct.unpack('<HH',z.fp.read(4))
                assert (info.header_offset+30+a+b)%4==0
                aligned+=1
        print('Package',app,'Version',VERSION,'Verified privacy module and unchanged permissions. Aligned entries:',aligned,flush=True)
        print('Payload files',len(expected),'Changed',sum(n not in old.namelist() or z.read(n)!=old.read(n) for n in expected),flush=True)
        with tempfile.TemporaryDirectory() as temp:
            for a,archive in [('base',old),('fixed',z)]:
                folder=Path(temp)/a
                for n in archive.namelist():
                    if not n.startswith('assets/public/') or not n.endswith('.js'):continue
                    dest=folder/n[len('assets/public/'):]
                    assert dest.resolve().is_relative_to(folder.resolve())
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    dest.write_bytes(archive.read(n))
                if a=='fixed':
                    subprocess.run(['node',str(TESTS/'compare.cjs'),str(Path(temp)/'base'),str(folder)],check=True)
                    subprocess.run(['node','-e',"""const fs=require('fs'),vm=require('vm'),path=require('path'),dir=process.argv[1];
let count=0;for(const s of fs.readdirSync(dir,{recursive:true})){if(s.endsWith('.js')){new vm.Script(fs.readFileSync(path.join(dir,s),'utf8'),{filename:s});count++}}console.log('JS syntax OK',count);""",str(folder)],check=True)
                    subprocess.run(['node',str(TESTS/'offline.cjs'),str(folder)],check=True)
                    subprocess.run(["node",str(TESTS/"transfer.cjs"),str(folder)],check=True)
                    subprocess.run(["node",str(TESTS/"watch.cjs"),str(folder)],check=True)
                    subprocess.run(["node",str(TESTS/"continuous.cjs"),str(folder)],check=True)
                    subprocess.run(["node",str(TESTS/"interface.cjs"),str(folder)],check=True)
                    subprocess.run(['node',str(TESTS/'gesture.cjs'),str(folder)],check=True)
                    subprocess.run(['node',str(TESTS/'diagnostics.cjs'),str(folder)],check=True)
                    subprocess.run(['node',str(TESTS/'worker.cjs'),str(folder)],check=True)
                    subprocess.run(['node',str(TESTS/'network.cjs'),str(folder)],check=True)
                    subprocess.run(['node',str(TESTS/'conditions.cjs'),str(folder)],check=True)
                    subprocess.run(['node',str(TESTS/'render.cjs'),str(folder)],check=True)
                    subprocess.run(['node',str(TESTS/'discovery.cjs'),str(folder)],check=True)
                subprocess.run(['node',str(TESTS/('baseline.cjs' if a=='base' else 'regression.cjs')),str(folder)],check=True)
if __name__=='__main__':check(Path(sys.argv[1]),Path(sys.argv[2]))
