"""Build from the exact release. Use --preview for a side-by-side APK.
Use Android SDK apksigner with the appropriate signing key for installable builds.
"""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_STORED,ZIP_DEFLATED
import hashlib,struct,json,argparse,sys
from discovery import web
from presentation import apply_ui
import privacy
BASE_HASH='5327c8a2b6fa2c2ac0d9af9c194a4a3cec7e85f73fc0ec6388b83c6fc35ce789'
ORIGINAL='app.local.jmreader.shelf'
STABLE='app.local.jmreader.glass'
PREVIEW='app.local.jmreader.trial'
TITLE='JM 阅藏'
LABEL='JMComic'
from release_version import VERSION, VERSION_CODE
def label_for(app):
    return 'JMComic 预览' if app==PREVIEW else LABEL
SKIP={'META-INF/MANIFEST.MF','META-INF/FILTER.RSA','META-INF/FILTER.SF'}
def u32(b,p):
    return struct.unpack_from('<I',b,p)[0]
def put(b,p,v):
    struct.pack_into('<I',b,p,v)
def replace_pool(b,offset,old,new):
    # Standalone, unstyled first string pool. Preserve indices and following chunk boundaries.
    kind,head,size,count,styles,flags,start,style_start=struct.unpack_from('<HH6I',b,offset)
    if kind!=1 or styles or style_start or flags not in (0,256):raise ValueError('unexpected Android resource table')
    def encode(x):
        if flags==256:
            v=x.encode()
            return bytes([len(x),len(v)])+v+b'\0'
        return struct.pack('<H',len(x))+x.encode('utf-16le')+b'\0\0'
    before,after=encode(old),encode(new)
    pos=offset+head
    idx=[j for j in range(count) if b.startswith(before,offset+start+u32(b,pos+4*j))]
    if len(idx)!=1:raise ValueError('unexpected string index for '+old)
    body=offset+start
    anchor=u32(b,pos+4*idx[0])
    delta=len(after)-len(before)
    for j in range(count):
        p=pos+4*j
        k=u32(b,p)
        if k>anchor:put(b,p,k+delta)
    extra=(-delta)%4
    b[offset+size:offset+size]=bytes(extra)
    b[body+anchor:body+anchor+len(before)]=after
    put(b,offset+4,size+delta+extra)
    put(b,4,len(b))
def adjust_manifest(blob,app):
    b=bytearray(blob)
    replace_pool(b,8,'2.1.15',VERSION)
    # Map the manifest's versionCode attribute via its framework resource ID.
    i=8;version_idx=None;writes=0
    while i<len(b):
        t,h,n=struct.unpack_from('<HHI',b,i)
        if n<8 or n%4 or i+n>len(b):raise ValueError('malformed AXML')
        if t==0x180:
            ids=[u32(b,j) for j in range(i+h,i+n,4)]
            version_idx=ids.index(0x0101021b)
        if t==0x102:
            a,w,count=struct.unpack_from('<HHH',b,i+h+8)
            for j in range(count):
                p=i+h+a+j*w
                if u32(b,p+4)==version_idx and u32(b,p+16)==20115:
                    put(b,p+16,VERSION_CODE);writes+=1
        i+=n
    if writes!=1:raise ValueError('versionCode mismatch')
    if app!=ORIGINAL:
        old=ORIGINAL.encode('utf-16le')
        if b.count(old)!=4:raise ValueError('package references changed')
        b=b.replace(old,app.encode('utf-16le'))
    return bytes(b)
def adjust_resources(blob,app):
    b=bytearray(blob)
    replace_pool(b,12,TITLE,label_for(app))
    for enc in ('utf8','utf-16le'):
        source=ORIGINAL.encode(enc)
        if b.count(source)!=1:raise ValueError('package references changed')
        if app!=ORIGINAL:b=b.replace(source,app.encode(enc))
    return bytes(b)
def payload(apk,app=STABLE):
    if hashlib.sha256(Path(apk).read_bytes()).hexdigest()!=BASE_HASH:raise ValueError('expected original JM-Reader 2.1.15 SHA-256')
    if app not in (STABLE,ORIGINAL,PREVIEW):raise ValueError("unexpected package")
    out={}
    with ZipFile(apk) as z:
        for entry in z.infolist():
            path=entry.filename
            if path in SKIP:continue
            raw=z.read(entry)
            if path=='AndroidManifest.xml':raw=privacy.register(adjust_manifest(raw,app))
            elif path=='resources.arsc':raw=adjust_resources(raw,app)
            elif path in ('assets/capacitor.config.json','assets/public/manifest.json','assets/public/index.html'):
                raw=raw.replace(ORIGINAL.encode(),app.encode()).replace(TITLE.encode(),label_for(app).encode())
            elif path=='assets/public/service-worker.js':
                from patch import service_worker
                raw=service_worker(raw)
            else:raw=web(path,raw)
            out[path]=(apply_ui(path,raw),entry.compress_type)
    out['classes2.dex']=(privacy.classes(),ZIP_STORED)
    return out
def pack(output,files):
    with ZipFile(output,'w',allowZip64=False) as z:
        for name,(data,method) in files.items():
            ent=ZipInfo(name,(2026,12,28,0,0,0));ent.compress_type=method
            if method==ZIP_STORED:
                pad=(-(z.fp.tell()+30+len(name.encode())))%4
                if pad:ent.extra=struct.pack('<HH',0xf00d,pad)+bytes(pad)
            z.writestr(ent,data)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base',type=Path);parser.add_argument('output',type=Path)
    variant=parser.add_mutually_exclusive_group()
    variant.add_argument('--original-id',dest='app',action='store_const',const=ORIGINAL)
    variant.add_argument('--preview',dest='app',action='store_const',const=PREVIEW)
    parser.set_defaults(app=STABLE)
    args=parser.parse_args()
    if args.output.exists():sys.exit('Refusing to overwrite existing output')
    files=payload(args.base,args.app)
    pack(args.output,files)
    print('Unsigned',args.output,args.app,VERSION,len(files))
