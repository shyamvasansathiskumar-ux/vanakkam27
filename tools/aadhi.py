"""Models Aadhi as he stands on the roundabout (track jacket, visor, right fist up, left hand on the hip) as a signed
distance field, and samples him into evenly spaced, shaded points. The yellow of the page does the work of his gold trim."""
import numpy as np, sys
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw, ImageFont, ImageFilter
rng=np.random.default_rng(7);A=lambda *v:np.array(v,float)
def L(v):return np.sqrt((v*v).sum(-1))
def nrm(v):return v/np.linalg.norm(v)
def ell(p,c,r):
    q=p-A(*c);r=A(*r);k0=L(q/r);k1=L(q/(r*r));return k0*(k0-1)/np.maximum(k1,1e-9)
def seg(p,a,b):
    a=A(*a);ba=A(*b)-a;t=np.clip(((p-a)@ba)/(ba@ba),0,1);return L(p-a-t[...,None]*ba),t
def cone(p,a,b,r1,r2):
    d,t=seg(p,a,b);return d-(r1+(r2-r1)*t)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
HS,HO=1.42,A(0,.69,-.02)
YAW,TIP=.62,.04 # his head is turned, as in the college drawing, and his chin is up a little
HR_=np.array([[np.cos(YAW),0,np.sin(YAW)],[0,1,0],[-np.sin(YAW),0,np.cos(YAW)]])@np.array([[1,0,0],[0,np.cos(TIP),np.sin(TIP)],[0,-np.sin(TIP),np.cos(TIP)]])
def up(p):return ((p-HO)@HR_)/HS+HO
def mir(p):
    q=p.copy();q[:,0]=np.abs(q[:,0]);return q
# ---- horns: swept back, three slow waves
S=np.linspace(0,1,160)
def hc():
    s=S;b=A(.072,1.10,-.045);d=nrm(A(.36,1.02,-.86));u=nrm(np.cross(d,A(0,0,1)));v=np.cross(d,u)
    ph=2*np.pi*2.0*s**.95+.7;r=.055*np.minimum(1,s*4)*(1-.40*s)
    return b+d*(s*.90)[:,None]+u*(r*np.cos(ph))[:,None]*1.15+v*(r*np.sin(ph))[:,None]*.8-A(0,0,.10)*(s**2)[:,None],.060*(1-s)**.62+.006
HC,HR=hc();HT=cKDTree(HC)
def horn(p):
    q=mir(p);d,i=HT.query(q,k=2);a=HC[i[:,0]];b=HC[i[:,1]];ba=b-a;t=np.clip(((q-a)*ba).sum(1)/np.maximum((ba*ba).sum(1),1e-12),0,1)
    s=S[i[:,0]]+(S[i[:,1]]-S[i[:,0]])*t;return L(q-a-ba*t[:,None])-(np.interp(s,S,HR)+.005*np.sin(s*2*np.pi*21)*(s<.86)*(1-s)),s
# ---- head
EC=A(.150,1.035,-.055);EX=nrm(A(.92,.30,-.22));EF=A(0,-.02,1.);EF=nrm(EF-EX*(EF@EX));EW=np.cross(EX,EF)
def ear(p):
    r=mir(p)-EC;x=r@EX;y=r@EW;z=r@EF;Ln=.315;t=np.clip(x/Ln,0,1);hw=.078*np.sin(np.pi*np.clip(t*.86+.1,0,1))**.85+.004
    cap=(np.maximum(x-Ln*.97,0)+np.maximum(-x,0))/.03
    d=(np.sqrt((y/hw)**2+(z/.030)**2+cap**2)-1)*np.minimum(hw,.030)
    ho=np.sqrt((y/np.maximum(hw*.70,.004))**2+((z-.031)/.028)**2+((np.maximum(x-Ln*.84,0)+np.maximum(.05-x,0))/.03)**2)
    return smax(d,-(ho-1)*.022,.010),ho
def mouth(q):# the corner of a smile, half way back along the muzzle
    return .800+.024*np.clip((q[:,0]-.03)/.05,0,1)+2.1*np.clip(.300-q[:,2],0,1)**1.5
def head(p):
    q=mir(p);f=smin(ell(q,(0,.985,-.01),(.168,.175,.195)),cone(q,(0,.915,.08),(0,.858,.395),.114,.078),.07)
    f=smin(f,cone(q,(0,.835,.03),(0,.784,.350),.106,.058),.045);f=smin(f,ell(q,(.092,.875,.09),(.062,.085,.10)),.05)
    f=smin(f,ell(q,(0,.898,.452),(.066,.036,.040)),.016);f=smin(f,ell(q,(0,.872,.462),(.034,.036,.034)),.014)
    f=smax(f,-ell(q,(.036,.890,.488),(.013,.011,.018)),.008)
    mo=np.maximum(np.abs(q[:,1]-mouth(q))-.0035,.205-q[:,2]);f=smax(f,-(mo-.002),.008)
    for c,r in(((0,1.145,.055),(.055,.05,.06)),((.045,1.135,.045),(.045,.05,.05)),((0,1.15,-.06),(.06,.055,.09))):f=smin(f,ell(q,c,r),.03)# forelock
    for a,b,r in(((.120,.905,.030),(.232,.862,-.030),.046),((.112,.865,.035),(.205,.795,-.015),.044),((.095,.830,.035),(.160,.742,.005),.040)):f=smin(f,cone(q,a,b,r,.006),.022)
    return smin(f,cone(q,(.070,1.09,-.04),(.082,1.15,-.055),.060,.052),.03)
def visor(p):
    q=mir(p);x,y,z=q.T;rho=np.sqrt((x/.222)**2+((z+.02)/.285)**2)+.10*((y-1.03)/.1)**2*.35;w=np.clip(x/.2,0,1)
    top=1.116-.022*w**2;bot=.944+.052*np.exp(-(x/.062)**2)+.046*w**2.5
    d=smax(np.abs(rho-1)*.21-.019,np.maximum(y-top,bot-y),.012);return smax(d,-z-.015,.01)
# ---- neck, collar, jacket, trousers
def neck(p):return smin(cone(p,(0,.95,-.06),(0,.44,-.075),.165,.170),cone(p,(0,.80,.05),(0,.45,.03),.095,.125),.06)
def collar(p):
    x,y,z=p.T;ang=np.abs(np.arctan2(x,z+.05));t=np.clip((y-.40)/.30,0,1);R=.205+.085*t+.034*np.exp(-((ang-.62)/.28)**2)*t
    top=.705-.245*np.clip(1-ang/.50,0,1)**.8+.018*np.clip(ang-1.6,0,2);r=np.sqrt(x*x+((z+.05)/1.02)**2)
    return smax(np.abs(r-R)*.95-.016,np.maximum(y-top,.36-y),.014),top-y
Yk=A(-1.3,-.66,-.615,-.56,-.50,-.30,.0,.18,.32,.42,.52);Wk=A(.36,.340,.340,.356,.384,.392,.480,.525,.500,.385,.235);Dk=A(.22,.218,.218,.228,.246,.246,.268,.272,.245,.205,.170)
def torso(p):
    x,y,z=p.T;w=np.interp(y,Yk,Wk);d=np.interp(y,Yk,Dk);e=2.35;r=((np.abs(x)/w)**e+(np.abs(z+.02)/d)**e)**(1/e)
    f=smax((r-1)*np.minimum(w,d)*.92,y-.50,.05);f=smax(f,-.625-y,.012)
    return smin(f,ell(mir(p),(.20,.20,.145),(.20,.15,.13)),.07)
def legs(p):
    q=mir(p);f=ell(p,(0,-.70,-.02),(.345,.20,.215));return smin(f,cone(q,(.185,-.72,-.01),(.30,-1.5,.0),.180,.165),.05)
RS,RE,RW=(-.490,.255,-.02),(-.845,-.275,.05),(-.905,.215,.300)
LS,LE,LW=(.490,.275,-.02),(.985,-.115,-.13),(.575,-.505,.105)
def fold(t,p,k):return .007*np.sin(t*k+7*p[:,0]+5*p[:,2])*np.exp(-((t-.95)/.35)**2)
def sleeve(p,a,b,c):
    d1,t1=seg(p,a,b);d2,t2=seg(p,b,c)
    u=d1-(.186-.034*t1+fold(t1,p,34));f=d2-(np.interp(t2,[0,.5,.84,.87,1],[.146,.146,.122,.092,.092])+fold(1-t2,p,30)*(t2<.8))
    return smin(u,f,.05),t1,t2,d1-.15,d2-.12
def fist(p):# palm to the crowd: four curled fingers, thumb across
    p=(p-A(*RW))/1.16+A(-.850,1.000,.15) # a little larger than life
    c=A(-.842,1.145,.172);f=ell(p,c,(.098,.098,.072))
    for i in range(4):x=c[0]-.069+i*.046;f=smin(f,cone(p,(x,c[1]+.066-.006*abs(i-1.5),c[2]+.040),(x+.002,c[1]-.006,c[2]+.070),.0285,.0265),.010)
    f=smin(f,cone(p,(c[0]+.100,c[1]-.030,c[2]+.028),(c[0]-.004,c[1]-.034,c[2]+.094),.031,.027),.010);return smin(f,cone(p,(-.850,1.0,.15),(-.845,1.10,.165),.066,.07),.03)*1.16
def hip(p):
    f=smin(ell(p,(.505,-.535,.150),(.095,.066,.062)),cone(p,(.575,-.505,.105),(.52,-.53,.14),.062,.062),.03)
    for i in range(4):f=smin(f,cone(p,(.455,-.497-.036*i,.185-.004*i),(.350-.004*i,-.520-.036*i,.222-.004*i),.0235,.0205),.010)
    return smin(f,cone(p,(.50,-.48,.12),(.405,-.445,.165),.027,.022),.012)
NAMES=['horn','ear','head','visor','neck','collar','torso','legs','armR','armL','fist','hip']
def parts(p):
    u=up(p);return np.stack([horn(u)[0]*HS,ear(u)[0]*HS,head(u)*HS,visor(u)*HS,neck(p),collar(p)[0],torso(p),legs(p),sleeve(p,RS,RE,RW)[0],sleeve(p,LS,LE,LW)[0],fist(p),hip(p)])
def join(D):
    h,e,hd,v,n,c,t,l,r,a,f,k=D
    b=smin(smin(hd,n,.05),e,.025);j=smin(smin(t,r,.055),a,.055);return np.minimum.reduce([b,h,v,c,j,l,f,k])
def sdf(p):return join(parts(p))
def grad(p,e=2e-3):
    g=np.zeros_like(p)
    for i in range(3):
        o=np.zeros(3);o[i]=e;g[:,i]=sdf(p+o)-sdf(p-o)
    return g/np.maximum(L(g),1e-9)[:,None]
def sample(n):
    lo,hi=A(-1.15,-1.12,-1.05),A(1.15,2.2,.74);out=[];c=0
    while c<n:
        p=rng.uniform(lo,hi,(500000,3));p=p[np.abs(sdf(p))<.018]
        for _ in range(5):p=p-grad(p)*sdf(p)[:,None]*.85
        p=p[(np.abs(sdf(p))<.002)&(p[:,1]>-1.12)];out.append(p);c+=len(p)
    return np.concatenate(out)[:n]
# ---- the R with a torch in its stem
def emblem():
    n=400;im=Image.new('L',(n,n),0);d=ImageDraw.Draw(im);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',430)
    b=d.textbbox((0,0),'R',font=f);d.text(((n-b[2]-b[0])/2,(n-b[3]-b[1])/2),'R',fill=255,font=f);a=np.array(im)>128
    from scipy import ndimage as nd
    ring=a&~nd.binary_erosion(a,iterations=23);x0=np.where(a.any(0))[0][0];t=Image.new('L',(n,n),0);d=ImageDraw.Draw(t);cx=x0+52
    d.rectangle((cx-12,190,cx+12,330),fill=255);d.rectangle((cx-23,172,cx+23,190),fill=255);d.polygon([(cx,82),(cx+27,135),(cx+17,163),(cx-17,163),(cx-27,130),(cx-8,125)],fill=255)
    return ring|(np.array(t)>128),nd.binary_dilation(a,iterations=22)
EM,EB=emblem();EMC,EMH=A(.250,.150),.42
def look(img,p):
    u=((p[:,0]-EMC[0])/EMH+.5)*400;v=(.5-(p[:,1]-EMC[1])/EMH)*400;ok=(u>=0)&(u<400)&(v>=0)&(v<400)&(p[:,2]>0);o=np.zeros(len(p),bool);o[ok]=img[v[ok].astype(int),u[ok].astype(int)];return o
if __name__=='__main__':
    n=int(sys.argv[1]) if len(sys.argv)>1 else 330000;k=float(sys.argv[2]) if len(sys.argv)>2 else 1.
    P=sample(n);N=grad(P);D=parts(P);who=np.argmin(np.abs(D)+np.where(D<-.004,1,0),0);is_=lambda *a:np.isin(who,[NAMES.index(x) for x in a])
    rad=np.full(len(P),.0128);rad[is_('head','ear')]=.0096;rad[is_('neck','collar')]=.0100;rad[is_('visor')]=.0086;rad[is_('horn')]=.0098;rad[is_('fist','hip')]=.0086;rad[is_('legs')]=.0160
    inE=look(EB,P)&is_('torso');rad[inE]=.0072;zip_=is_('torso')&(np.abs(P[:,0])<.05)&(P[:,2]>.1);rad[zip_]=.0092;rad*=k
    pri=np.where(inE|is_('visor'),0,np.where(is_('horn','head'),1,2));o=rng.permutation(len(P));o=o[np.argsort(pri[o],kind='stable')]
    nb=cKDTree(P).query_ball_point(P,rad);dead=np.zeros(len(P),bool);keep=[]
    for i in o:
        if not dead[i]:keep.append(i);dead[nb[i]]=True
    K=np.array(keep);P=P[K];N=N[K];who=who[K];rad=rad[K];q=mir(P);x,y,z=P.T;V=up(P);vq=mir(V);vx,vy,vz=V.T
    l1=nrm(A(-.5,.75,.6));lam=np.clip(N@l1,0,1);ao=sum(np.clip((t-sdf(P+N*t))/t,0,1) for t in(.03,.07,.14))/3;rim=np.clip(1-np.abs(N[:,2]),0,1)
    ink=np.zeros(len(P))
    # jacket, trousers
    j=is_('torso','armR','armL');ink[j]=(.98-.66*lam+.34*ao)[j];l=is_('legs');ink[l]=(1.12-.42*lam+.2*ao)[l]
    c=is_('collar');ink[c]=(.95-.60*lam+.35*ao)[c];ink[c&(collar(P)[1]<.034)]=.03;ink[c&(np.abs(collar(P)[1]-.042)<.008)]=1.05
    ink[is_('torso')&(np.abs(x)<.0125)&(z>.05)&(y>-.615)]=.04;ink[is_('torso')&(np.abs(np.abs(x)-.024)<.009)&(z>.05)]=1.0
    ink[is_('torso')&(y<-.565)]+=.12;ink[is_('torso')&(np.abs(y+.558)<.0075)]=1.05
    for a,b,cc,v1,v2,nm in((RS,RE,RW,(-.9,.45,.5),(-1,0,.55),'armR'),(LS,LE,LW,(.75,.75,.5),(.6,-.8,.55),'armL')):
        _,t1,t2,d1,d2=sleeve(P,a,b,cc);m=is_(nm,'torso')&(L(P-A(*a))<.8)&((sleeve(P,a,b,cc)[0])<.012)
        for up,v,(s,e) in((d1<=d2,v1,(a,b)),(d1>d2,v2,(b,cc))):
            ax=nrm(A(*e)-A(*s));w=A(*v);w=nrm(w-ax*(w@ax));r=P-A(*s);r=r-(r@ax)[:,None]*ax;h=r@w/np.maximum(L(r),1e-6);dist=L(r)*np.sqrt(np.clip(1-h*h,0,1));st=m&up&(h>0)&((t2<.84)|(d1<=d2))
            ink[st&(dist<.0165)]=.04;ink[st&(np.abs(dist-.026)<.009)]=1.0
        cu=m&(d1>d2);ink[cu&(np.abs(t2-.855)<.012)]=1.05;ink[cu&(np.abs(t2-.925)<.016)]=.05
    ink[l&(np.abs(N[:,0])>.90)]=.05
    e=is_('torso')&look(EB,P);ink[e]=np.maximum(ink[e],1.0);ink[is_('torso')&look(EM,P)]=.03
    # head: brown above and behind, cream below and in front
    edge=.42*np.clip((.42-np.abs(N[:,2]))/.42,0,1)
    h=is_('head','neck');cream=np.where(is_('neck'),x*.8+z*.6>.045,(vy<.935-.10*np.clip(.10-vz,0,1))&(vz>-.06));br=1.05-.55*lam+.2*ao;cr=.24-.26*lam+.75*ao+edge
    ink[h]=np.where(cream,cr,br)[h];nb2=is_('head')&(vz>.17)&(vy>.925+.9*np.maximum(vq[:,0]-.045,0)-.12*np.clip(vz-.2,0,1));ink[nb2]=(1.0-.42*lam)[nb2]
    nose=is_('head')&((L((V-A(0,.898,.452))/A(.070,.040,.044))<1.08)|(L((V-A(0,.872,.462))/A(.038,.040,.038))<1.05));ink[nose]=(1.15-.9*np.clip(N@nrm(A(-.35,1,.55)),0,1)**9)[nose]
    ink[is_('head')&(np.abs(vy-mouth(vq))<.0075)&(vz>.205)&(vz<.46)]=1.15
    ea=is_('ear');inner=ear(V)[1]<1.10;ink[ea]=np.where(inner,.10+.6*ao,1.0-.45*lam)[ea]
    hs=horn(V)[1];ho=is_('horn');ink[ho]=(1.04-.60*lam+.17*np.sin(hs*2*np.pi*21+1.2)+.15*ao)[ho]
    v=is_('visor');sh=vx+(vy-1.03)*.8;ink[v]=1.15;ink[v&(np.abs(sh+.092)<.024)&(vz>.05)]=.02;ink[v&(np.abs(sh+.042)<.008)&(vz>.05)]=.02
    f=is_('fist','hip');ink[f]=(1.02-.72*lam+.75*ao)[f]
    print(len(P),{n:int((who==i).sum()) for i,n in enumerate(NAMES)});ink[is_('visor')&(ink>1)]=1.5;ink=np.clip((ink*.55+ink**2*.45)*(rad/k)**2*2760*2.15,.03,1);np.savez(sys.argv[3] if len(sys.argv)>3 else 'aadhi.npz',P=P,N=N,I=ink,who=who)
