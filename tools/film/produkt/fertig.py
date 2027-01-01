"""fertig.py: picture and sound into the files one hands over. python3 fertig.py <work folder> <film folder> <name> [breit:crf:preset …]
Leaves and grass cost a lot of bits: a soft filter over time takes the noise of the lens out first. 1920:27:medium is about 100 MB, 1280:26:medium about 40 MB."""
import os, subprocess, sys
W, Z, NAME = sys.argv[1:4]; os.makedirs(W + '/zeigen', exist_ok=True)
for q in sys.argv[4:] or ['1280:23:veryfast']:
    b, crf, pre = q.split(':'); ziel = f'{W}/zeigen/{NAME}' + (f' {int(b) * 9 // 16}p' if len(sys.argv) > 5 else '') + '.mp4'; tmp = ziel[:-4] + '.teil.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', Z + '/bild.mp4', '-i', Z + '/ton.wav', '-map', '0:v', '-map', '1:a', '-vf', f'hqdn3d=1.2:1.2:4:4,scale={b}:-2:flags=lanczos', '-c:v', 'libx264', '-preset', pre, '-crf', crf, '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', tmp], check=True); os.replace(tmp, ziel); print(ziel, round(os.path.getsize(ziel) / 1e6, 1), 'MB')
