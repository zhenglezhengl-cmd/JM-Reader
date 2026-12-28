import sys,struct,hashlib,subprocess,tempfile,io,zipfile,base64
from pathlib import Path
from cryptography import x509
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.serialization import pkcs7
def u(b,i,w=4):return int.from_bytes(b[i:i+w],'little')
def prefix(s):
    k=u(s,0)
    assert k<=len(s)-4
    return s[4:4+k],s[4+k:]
def one(s):
    v,b=prefix(s);assert not b;return v
def verify(path):
    data=Path(path).read_bytes()
    end=len(data)-22
    cd=u(data,end+16)
    assert data[end:end+4]==b'PK\x05\x06' and cd+u(data,end+12)==end
    assert data[cd-16:cd]==b'APK Sig Block 42'
    n=u(data,cd-24,8)
    start=cd-8-n
    assert n==u(data,start,8)
    offset=start+8;found=0
    while offset<cd-24:
        n=u(data,offset,8)
        if u(data,offset+8)==0x7109871a:
            found+=1
            raw=one(one(data[offset+12:offset+8+n]))
        offset+=n+8
    assert offset==cd-24 and found==1
    signed,rest=prefix(raw);sigs,rest=prefix(rest)
    pub=one(rest);record=one(sigs);assert u(record,0)==259
    sig=one(record[4:]);digests,rest=prefix(signed);certs,rest=prefix(rest)
    assert one(rest)==b''
    cert=x509.load_der_x509_certificate(one(certs))
    assert pub==cert.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)
    record=one(digests);assert u(record,0)==259
    expected=one(record[4:])
    chunks=[]
    for section in (data[:start],data[cd:end],data[end:end+16]+start.to_bytes(4,'little')+data[end+20:]):
        stream=io.BytesIO(section)
        while part:=stream.read(1048576):chunks.append(hashlib.sha256(struct.pack('<BI',165,len(part))+part).digest())
    assert hashlib.sha256(struct.pack('<BI',90,len(chunks))+b''.join(chunks)).digest()==expected
    with tempfile.TemporaryDirectory() as folder, zipfile.ZipFile(path) as z:
        d=Path(folder)
        (d/'pub.pem').write_bytes(cert.public_key().public_bytes(serialization.Encoding.PEM,serialization.PublicFormat.SubjectPublicKeyInfo))
        (d/'signature').write_bytes(sig)
        subprocess.run(['openssl','dgst','-sha256','-verify',str(d/'pub.pem'),'-signature',str(d/'signature')],input=signed,check=True)
        cert1=pkcs7.load_der_pkcs7_certificates(z.read('META-INF/JMCOMIC.RSA'))[0]
        assert cert1==cert
        entries=z.read('META-INF/MANIFEST.MF').replace(b'\r\n ',b'').decode().split('\r\n\r\n')[1:-1]
        files=set()
        for entry in entries:
            name,digest=entry.split('\r\n')
            name=name.removeprefix('Name: ')
            assert base64.b64encode(hashlib.sha256(z.read(name)).digest()).decode()==digest.removeprefix('SHA-256-Digest: ')
            files.add(name)
        assert set(z.namelist())-files=={'META-INF/MANIFEST.MF','META-INF/JMCOMIC.RSA','META-INF/JMCOMIC.SF'}
        assert b'X-Android-APK-Signed: 2' in z.read('META-INF/JMCOMIC.SF')
    result=subprocess.run(['java','-m','jdk.jartool/sun.security.tools.jarsigner.Main','-verify',path],capture_output=True,check=True)
    assert b'jar verified.' in result.stdout
    print('JAR v1 verified via JDK. Self-signed persistent certificate without timestamp. Content digests checked for',len(entries),'entries.')
    print('V2 digest and OpenSSL signature verified. Same certificate for v1 and v2.')
    print('Certificate SHA-256',hashlib.sha256(one(certs)).hexdigest())
    print('APK SHA-256',hashlib.sha256(data).hexdigest())
verify(sys.argv[1])
