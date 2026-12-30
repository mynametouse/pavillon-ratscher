import onnxruntime as ort, numpy as np, time
from onnxruntime.quantization import quantize_dynamic, QuantType
N = '/home/user/ml/netze/'
quantize_dynamic(N+'lehrer.onnx', N+'lehrer_i8.onnx', per_channel=True, weight_type=QuantType.QInt8, op_types_to_quantize=['MatMul'])
rng = np.random.default_rng(1)
x = np.kron(rng.random((8, 16, 16, 3)), np.ones((1, 16, 16, 1))).astype('f') * 2 - 1
E = []
for f in ('lehrer', 'lehrer_i8'):
    s = ort.InferenceSession(N+f+'.onnx', providers=['CPUExecutionProvider']); s.run(None, {'bild': x}); t = time.time(); k = 0
    while time.time() - t < 5: y = s.run([s.get_outputs()[0].name], {'bild': x})[0]; k += 8
    E.append(y / np.linalg.norm(y, axis=1, keepdims=True)); print(f, round((time.time()-t)/k*1000, 1), 'ms')
print('Kosinus', (E[0]*E[1]).sum(1).round(3))
