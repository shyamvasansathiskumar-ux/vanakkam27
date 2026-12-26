"""Models Aadhi, a blackbuck bust, as a signed distance field and samples it into evenly spaced, shaded points."""
import numpy as np
from scipy.spatial import cKDTree
rng=np.random.default_rng(7)
def L(v):return np.sqrt((v*v).sum(-1))
def ell(p,c,r):
    q=(p-np.array(c));r=np.array(r);k0=L(q/r);k1=L(q/(r*r));return k0*(k0-1)/np.maximum(k1,1e-9)
def cone(p,a,b,r1,r2):
    a=np.array(a,float);b=np.array(b,float);ba=b-a;t=np.clip(((p-a)@ba)/(ba@ba),0,1);return L(p-a-t[...,None]*ba)-(r1+(r2-r1)*t)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
S=np.linspace(0,1,140)
def horncurve():
    s=S;base=np.array([.062,.46,-.03]);d=np.array([.40,1,-.20]);d/=np.linalg.norm(d)
    u=np.cross(d,[0,0,1.]);u/=np.linalg.norm(u);v=np.cross(d,u)
    ph=2*np.pi*3.25*s**.92+2.4;rad=.066*np.minimum(1,s*7)*(1-.45*s)
    return base+d*(s*1.30)[:,None]+u*(rad*np.cos(ph))[:,None]+v*(rad*np.sin(ph))[:,None],(.056*(1-s)**.75+.007)
HC,HR=horncurve();HT=cKDTree(HC)
def horn(p):
    q=p.copy();q[:,0]=np.abs(q[:,0]);d,i=HT.query(q,k=2)
    a=HC[i[:,0]];b=HC[i[:,1]];ba=b-a;t=np.clip(((q-a)*ba).sum(1)/np.maximum((ba*ba).sum(1),1e-12),0,1)
    dd=L(q-a-ba*t[:,None]);s=S[i[:,0]]+(S[i[:,1]]-S[i[:,0]])*t
    return dd-(np.interp(s,S,HR)+.0075*np.sin(s*2*np.pi*30)*(s<.8)*(1-s)),s
def ear(p):
    q=p.copy();q[:,0]=np.abs(q[:,0]);c=np.array([.155,.375,-.10]);ax=np.array([.90,.40,-.10]);ax/=np.linalg.norm(ax)
    f=np.array([0.12,.05,1.]);f-=ax*(f@ax);f/=np.linalg.norm(f);w=np.cross(ax,f)
    r=q-c;x=r@ax;y=r@w;z=r@f;Ln=.34;t=np.clip(x/Ln,0,1);hw=.078*np.sin(np.pi*np.clip(t*.86+.1,0,1))**.8+.004
    outer=np.sqrt((y/np.maximum(hw,.004))**2+(z/.034)**2+((np.maximum(x-Ln*.97,0)+np.maximum(-x,0))/.03)**2)
    d=(outer-1)*np.minimum(hw,.034)
    hollow=np.sqrt((y/np.maximum(hw*.74,.004))**2+((z-.034)/.032)**2+((np.maximum(x-Ln*.85,0)+np.maximum(.05-x,0))/.03)**2)
    return smax(d,-(hollow-1)*.024,.012)
def face(p):
    q=p.copy();q[:,0]=np.abs(q[:,0])
    f=smin(ell(q,(0,.30,-.03),(.168,.185,.225)),cone(q,(0,.235,.13),(0,-.105,.445),.118,.066),.09)
    f=smin(f,cone(q,(0,.12,.02),(0,-.145,.37),.108,.045),.07);f=smin(f,ell(q,(.075,.12,.12),(.075,.12,.14)),.06)
    f=smin(f,cone(q,(.085,.345,.075),(.11,.31,.10),.062,.05),.05);f=smin(f,ell(q,(0,-.105,.475),(.068,.052,.045)),.035)
    f=smax(f,-ell(q,(.034,-.088,.515),(.015,.021,.022)),.012)
    mo=np.maximum(np.abs(q[:,1]+.155+.25*(q[:,2]-.45))-.004,.40-q[:,2]);f=smax(f,-(mo-.002),.01)
    f=smax(f,-ell(q,(.162,.262,.132),(.034,.034,.05)),.02)
    ey=L(q-np.array([.130,.262,.125]))-.041;f=np.minimum(f,ey)
    return smin(f,cone(q,(.058,.40,-.02),(.066,.49,-.03),.062,.05),.03),ey
def neck(p):
    n=smin(smin(cone(p,(0,.16,-.12),(0,-.50,-.36),.142,.205),cone(p,(0,-.50,-.36),(0,-1.15,-.32),.205,.40),.12),cone(p,(0,.02,.02),(0,-.70,-.18),.07,.15),.12)
    return smin(n,ell(p,(0,-1.22,-.42),(.60,.34,.36)),.25)
def sdf(p):
    f,_=face(p);d=smin(smin(f,neck(p),.10),ear(p),.03);return np.minimum(d,horn(p)[0])
def grad(p,e=2e-3):
    g=np.zeros_like(p)
    for i in range(3):
        o=np.zeros(3);o[i]=e;g[:,i]=sdf(p+o)-sdf(p-o)
    return g/np.maximum(L(g),1e-9)[:,None]
def sample(n,lo,hi):
    out=[];c=0
    while c<n:
        p=rng.uniform(lo,hi,(400000,3));p=p[np.abs(sdf(p))<.012]
        for _ in range(4):p=p-grad(p)*sdf(p)[:,None]*.9
        p=p[(np.abs(sdf(p))<.002)&(p[:,1]>-1.12)];out.append(p);c+=len(p)
    return np.concatenate(out)[:n]
P=sample(230000,[-.8,-1.15,-.85],[.8,1.75,.62]);N=grad(P)
hd,hs=horn(P);isH=np.abs(hd)<.006;isE=np.abs(face(P)[1])<.004;isEar=np.abs(ear(P))<.006
rad=np.interp(P[:,1],[-1.12,-.7,-.2,.1],[.0165,.0135,.0095,.0080]);rad[isH]=.0078;rad[isE]=.0058
order=rng.permutation(len(P));order=order[np.argsort(np.where(isE[order],0,np.where(isH[order],1,2)),kind='stable')]
nbr=cKDTree(P).query_ball_point(P,rad);dead=np.zeros(len(P),bool);keep=[]
for i in order:
    if not dead[i]:keep.append(i);dead[nbr[i]]=True
K=np.array(keep);P=P[K];N=N[K];isH=isH[K];isE=isE[K];isEar=isEar[K]&(np.abs(P[:,0])>.17);hs=hs[K];print(len(P))
l1=np.array([-.45,.75,.55]);l1/=np.linalg.norm(l1);lam=np.clip(N@l1,0,1);ao=sum(np.clip((t-sdf(P+N*t))/t,0,1) for t in(.03,.07,.14))/3
ink=.86-.62*lam+.55*ao;q=np.abs(P[:,0])
de=L(np.c_[q-.135,P[:,1]-.262,P[:,2]-.125]);ink-=.75*np.exp(-((de-.068)/.022)**2)*(~isH)
ink-=.4*np.clip((-N[:,1]-.25)*1.6,0,1)*(P[:,2]>.0)*(P[:,1]<.1)*(~isH)
ink-=.5*np.exp(-(q/.13)**2)*np.clip((-P[:,1]-.35)*2.2,0,1)*(N[:,2]>0)
ink+=.22*np.exp(-(q/.05)**2)*(P[:,2]>.12)*(P[:,1]>-.05)+.5*np.exp(-L(P-np.array([0,-.1,.51]))**2/.05**2)
ink=np.where(isH,.50+.42*(1-lam)+.18*np.sin(hs*2*np.pi*30+1.2),ink);ink=np.where(isEar&(N[:,2]>.2),ink-.12,ink)
spec=L(np.c_[q-.155,P[:,1]-.276,P[:,2]-.155]);ink=np.where(isE,np.where(spec<.011,0.,1.15),ink)
np.savez('tools/buck.npz',P=P,N=N,I=np.clip(ink,.03,1))
