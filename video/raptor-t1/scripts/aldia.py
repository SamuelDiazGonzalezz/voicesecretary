# Comprueba que los tramos montados son los que pinta el código actual: compara fotogramas de render.mjs --fotos con los mismos de cada tramo. python3 -I scripts/aldia.py <carpeta de fotos> out/trozos
import sys,glob,os,subprocess,numpy as np
from PIL import Image
d,troz=sys.argv[1],sys.argv[2]; R={}
for f in sorted(glob.glob(d+'/t*.jpg')):
    t=float(os.path.basename(f)[1:-4]); i=round(t*25); R.setdefault(i//500,[]).append((i%500,t,f))
mal=[]; peor=0
for n,L in sorted(R.items()):
    sel='+'.join('eq(n\\,%d)'%k for k,_,_ in L)
    p=subprocess.run(['ffmpeg','-nostdin','-v','error','-i','%s/t%02d.mp4'%(troz,n),'-vf','select=%s,scale=960:540:in_color_matrix=bt601:in_range=tv:out_range=pc,format=rgb24'%("'"+sel.replace('\\','')+"'"),'-vsync','0','-f','rawvideo','-'],stdout=subprocess.PIPE).stdout
    A=np.frombuffer(p,np.uint8).reshape(-1,540,960,3).astype(np.float32)
    if len(A)!=len(L): print('tramo',n,'fotogramas',len(A),'de',len(L)); continue
    m=[]
    for a,(k,t,f) in zip(A,L):
        b=np.asarray(Image.open(f).convert('RGB').resize((960,540),Image.BOX),np.float32)
        q=np.abs(a-b).mean(2); bl=q[:540//12*12,:960//12*12].reshape(45,12,80,12).mean((1,3)); v=float(bl.max()); m.append(v)
        if v>14: mal.append((t,round(float(q.mean()),2),round(v,1)))
    print('t%02d'%n,'media de los peores bloques %.1f, máximo %.1f'%(np.mean(m),max(m)))
print('distintos:',mal)
