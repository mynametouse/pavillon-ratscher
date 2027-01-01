import json, subprocess, sys
import ton
Z='/home/claude/work/produktfilm/szenen/'; tasten=json.load(open(Z+'tasten.json')); T=4.0; F=T+5.24
plan={'stimme':[(0.75,'adresse'),(F-0.85,'findet'),(F+1.0,'grenze'),(F+1.95,'haus'),(F+2.75,'baeume')],
 'musik':[(0,12,27.3,-3,0.0,1.6)],
 'toene':[(t,'taste',-23,{'p':-0.25}) for t in tasten]+[(3.3,'klick',-14,{'p':0.1}),(4.0,'wusch',-19,{'s':3.4,'a':140,'b':1500,'spitze':0.7}),(F+0.45,'wusch',-24,{'s':1.5,'a':500,'b':4200}),(F+1.95,'glocke',-20,{'n':[80]})]+[(F+2.75+0.12*i,'glocke',-22,{'n':[n]}) for i,n in enumerate((85,87,89,92,94,97,99))]}
D=4.0+5.24+6.0; ton.mische(plan,D,Z+'v1.wav')
open(Z+'v1.txt','w').write(''.join(f"file '{n}.mp4'\n" for n in ('adresse','flug','erkannt')))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',Z+'v1.txt','-i',Z+'v1.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',Z+'v1.teil.mp4'],check=True); import os; os.replace(Z+'v1.teil.mp4',Z+'Erste echte Szene.mp4')
