"""a part of the film to look at: python3 vorschau2.py <from> <to> <name>"""
import json, os, subprocess, sys
W='/home/claude/work/produktfilm'; Z=W+'/film'; a,b,name=float(sys.argv[1]),float(sys.argv[2]),sys.argv[3]
sys.argv=['film.py',W,Z,'-']; import film
L=[(i,p) for i,p in enumerate(film.PLAN) if p[1]>=a-0.01 and p[2]<=b+0.01]; open(Z+'/v.txt','w').write(''.join(f"file '{Z}/{i:02d}_{p[0]}.mp4'\n" for i,p in L))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',Z+'/v.txt','-ss',str(a),'-t',str(b-a),'-i',Z+'/ton.wav','-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-af',f'afade=t=in:d=0.2,afade=t=out:st={b-a-0.7}:d=0.7','-shortest','-movflags','+faststart',W+'/zeigen/v.teil.mp4'],check=True); os.replace(W+'/zeigen/v.teil.mp4',W+f'/zeigen/{name}.mp4'); print(name,os.path.getsize(W+f'/zeigen/{name}.mp4')/1e6)
