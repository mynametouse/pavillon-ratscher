import onnxruntime as ort, numpy as np, time, sys
for f, px, n in (('ti16', 224, 8), ('s16', 224, 8), ('lehrer', 256, 8)):
    s = ort.InferenceSession(f'/home/user/ml/netze/{f}.onnx', providers=['CPUExecutionProvider'])
    x = np.random.rand(n, px, px, 3).astype('f') * 2 - 1
    s.run(None, {'bild': x}); t = time.time(); k = 0
    while time.time() - t < 4: s.run(None, {'bild': x}); k += n
    print(f, round((time.time() - t) / k * 1000, 1), 'ms je Bild', [o.name for o in s.get_outputs()])
