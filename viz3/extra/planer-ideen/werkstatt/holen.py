"""Open Images photos (CC BY 2.0) from the public bucket, kept small: the shorter side 320."""
import json, os, sys, io, time, threading, queue, urllib.request, urllib.error
from PIL import Image
W = json.load(open('/home/user/ml/arbeit/wahl.json')); Z = '/home/user/ml/oi/bilder/'
teile = sys.argv[1].split(','); grenze = float(sys.argv[2]) if len(sys.argv) > 2 else 1e9
Q = queue.Queue(); n = [0, 0, 0]; t0 = time.time()
for t in teile:
    os.makedirs(Z + t, exist_ok=True)
    for i in W[t]:
        if not os.path.exists(f'{Z}{t}/{i}.jpg'): Q.put((t, i))
print('offen', Q.qsize(), flush=True)
def lauf():
    while time.time() - t0 < grenze:
        try: t, i = Q.get_nowait()
        except queue.Empty: return
        o = {'val': 'validation'}.get(t, t)
        for v in range(4):
            try:
                b = urllib.request.urlopen(f'https://open-images-dataset.s3.amazonaws.com/{o}/{i}.jpg', timeout=40).read(); break
            except urllib.error.HTTPError as e:
                b = None
                if e.code in (403, 404): break
                time.sleep(1 + v)
            except Exception as e:
                b = None; time.sleep(1 + v)
        if not b: n[1] += 1; continue
        try:
            m = Image.open(io.BytesIO(b)); m.draft('RGB', (640, 640)); m = m.convert('RGB'); s = 320 / min(m.size)
            if s < 1: m = m.resize((round(m.width * s), round(m.height * s)), Image.BICUBIC, reducing_gap=2)
            m.save(f'{Z}{t}/{i}.teil', 'JPEG', quality=88); os.replace(f'{Z}{t}/{i}.teil', f'{Z}{t}/{i}.jpg'); n[0] += 1; n[2] += len(b)
        except Exception as e: n[1] += 1
T = [threading.Thread(target=lauf) for _ in range(24)]; [x.start() for x in T]
while any(x.is_alive() for x in T):
    time.sleep(10); print(round(time.time() - t0), 's', n[0], 'da', n[1], 'fehlen', n[2] // 10**6, 'MB', flush=True)
