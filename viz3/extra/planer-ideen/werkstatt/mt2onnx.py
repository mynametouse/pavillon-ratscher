"""magic_touch.tflite (MediaPipe, Apache-2.0; tap on a thing, get its mask) → ONNX, layer by layer. NHWC stays outside, NCHW inside."""
import tflite, numpy as np, onnx, sys
from onnx import helper as H, TensorProto as TP, numpy_helper as NP
b = open('/home/user/ml/mt/magic_touch.tflite', 'rb').read(); m = tflite.Model.GetRootAsModel(b, 0); g = m.Subgraphs(0)
OP = {v: k for k, v in vars(tflite.BuiltinOperator).items() if isinstance(v, int)}
def roh(i):
    t = g.Tensors(i); B = m.Buffers(t.Buffer()); d = B.DataAsNumpy()
    if isinstance(d, int) or d is None or len(d) == 0: return None
    ty = {tflite.TensorType.FLOAT32: np.float32, tflite.TensorType.FLOAT16: np.float16, tflite.TensorType.INT32: np.int32}[t.Type()]; s = t.ShapeAsNumpy(); return np.frombuffer(d.tobytes(), ty).reshape(s if not isinstance(s, int) else ())
N, I, wert, name = [], [], {}, lambda i: f't{i}'
for i in range(g.TensorsLength()):
    a = roh(i)
    if a is not None: wert[i] = a
def fest(a, n): I.append(NP.from_array(a, n)); return n
SPAET = []
def akt(aus, code):
    F = tflite.ActivationFunctionType
    if code == F.NONE: return aus
    n = aus + '_a'
    if code == F.RELU: SPAET.append(H.make_node('Relu', [n], [aus]))
    elif code == F.RELU6: SPAET.append(H.make_node('Clip', [n, fest(np.array(0, np.float32), aus + '_0'), fest(np.array(6, np.float32), aus + '_6')], [aus]))
    else: raise SystemExit(f'Aktivierung {code}')
    return n
z = lambda C, o: (C(), o.BuiltinOptions())
def opt(C, o): c = C(); c.Init(o.BuiltinOptions().Bytes, o.BuiltinOptions().Pos); return c
def polster(e, k, s, d, art, shp):
    if art == tflite.Padding.VALID: return [0, 0, 0, 0]
    p = []
    for L, kk, ss, dd in zip(shp, k, s, d): kk = (kk - 1) * dd + 1; ges = max((int(np.ceil(L / ss)) - 1) * ss + kk - L, 0); p.append((ges // 2, ges - ges // 2))
    return [p[0][0], p[1][0], p[0][1], p[1][1]]
shape = lambda i: [int(v) for v in g.Tensors(i).ShapeAsNumpy()]
def ein(i):
    if i in wert:
        a = wert[i].astype(np.float32) if wert[i].dtype != np.int32 else wert[i]
        if a.ndim == 4: a = a.transpose(0, 3, 1, 2)
        n = f'c{i}'
        if all(x.name != n for x in I): fest(a, n)
        return n
    return name(i)
e0, a0 = g.Inputs(0), g.Outputs(0); N.append(H.make_node('Transpose', ['bild'], [name(e0)], perm=[0, 3, 1, 2]))
for k in range(g.OperatorsLength()):
    o = g.Operators(k); c = m.OperatorCodes(o.OpcodeIndex()); t = OP[max(c.BuiltinCode(), c.DeprecatedBuiltinCode())]; E = list(o.InputsAsNumpy()); A = o.Outputs(0); aus = name(A)
    if t == 'DEQUANTIZE': wert[A] = wert[E[0]].astype(np.float32)
    elif t in ('CONV_2D', 'DEPTHWISE_CONV_2D'):
        q = opt(tflite.Conv2DOptions if t == 'CONV_2D' else tflite.DepthwiseConv2DOptions, o); w = wert[E[1]].astype(np.float32); d = (q.DilationHFactor(), q.DilationWFactor()); s = (int(q.StrideH()), int(q.StrideW())); tief = t != 'CONV_2D'
        w = w.transpose(3, 0, 1, 2) if tief else w.transpose(0, 3, 1, 2); n = fest(np.ascontiguousarray(w), f'w{k}'); L = [name(E[0]), n]
        if len(E) > 2 and E[2] >= 0: L.append(fest(wert[E[2]].astype(np.float32), f'b{k}'))
        n2 = akt(aus, q.FusedActivationFunction()); N.append(H.make_node('Conv', L, [n2], strides=s, dilations=d, group=w.shape[0] if tief else 1, pads=[int(v) for v in polster(None, w.shape[2:], s, d, q.Padding(), shape(E[0])[1:3])]))
    elif t in ('ADD', 'MUL'):
        q = opt(tflite.AddOptions if t == 'ADD' else tflite.MulOptions, o); N.append(H.make_node(t.title(), [ein(E[0]), ein(E[1])], [akt(aus, q.FusedActivationFunction())]))
    elif t == 'RESIZE_BILINEAR':
        q = opt(tflite.ResizeBilinearOptions, o); s = wert[E[1]]; x = shape(E[0]); mod = 'align_corners' if q.AlignCorners() else 'half_pixel' if q.HalfPixelCenters() else 'asymmetric'
        N.append(H.make_node('Resize', [name(E[0]), '', '', fest(np.array([1, x[3], *s], np.int64), f's{k}')], [aus], mode='linear', coordinate_transformation_mode=mod))
    elif t == 'CONCATENATION':
        q = opt(tflite.ConcatenationOptions, o); ax = q.Axis() % 4; N.append(H.make_node('Concat', [ein(i) for i in E], [aus], axis={0: 0, 1: 2, 2: 3, 3: 1}[ax]))
    elif t == 'LOGISTIC': N.append(H.make_node('Sigmoid', [name(E[0])], [aus]))
    elif t == 'MEAN': N.append(H.make_node('ReduceMean', [name(E[0]), fest(np.array([2, 3], np.int64), f'ax{k}')], [aus], keepdims=1)); assert sorted(int(v) % 4 for v in wert[E[1]].ravel()) == [1, 2], wert[E[1]]
    else: raise SystemExit(t)
    N += SPAET; SPAET.clear()
N.append(H.make_node('Transpose', [name(a0)], ['maske'], perm=[0, 2, 3, 1]))
G = H.make_graph(N, 'antippen', [H.make_tensor_value_info('bild', TP.FLOAT, shape(e0))], [H.make_tensor_value_info('maske', TP.FLOAT, shape(a0))], I)
M = H.make_model(G, opset_imports=[H.make_opsetid('', 18)], ir_version=9); onnx.checker.check_model(M); onnx.save(M, '/home/user/ml/netze/antippen.onnx'); print('Knoten', len(N), 'Gewichte', round(sum(NP.to_array(i).nbytes for i in I) / 1e6, 1), 'MB')
import onnxruntime as ort; from ai_edge_litert.interpreter import Interpreter
from PIL import Image; import json, time
i = json.load(open('/home/user/ml/arbeit/wahl.json'))['val'][5]; p = np.asarray(Image.open(f'/home/user/ml/oi/bilder/val/{i}.jpg').convert('RGB').resize((512, 512)), np.float32) / 255
y, x = np.mgrid[0:512, 0:512]; k = (((x - 256) ** 2 + (y - 300) ** 2) < 36).astype(np.float32); X = np.concatenate([p, k[..., None]], 2)[None]
T = Interpreter('/home/user/ml/mt/magic_touch.tflite', num_threads=2); T.allocate_tensors(); T.set_tensor(T.get_input_details()[0]['index'], X); T.invoke(); a = T.get_tensor(T.get_output_details()[0]['index'])
so = ort.SessionOptions(); so.intra_op_num_threads = 1; S = ort.InferenceSession('/home/user/ml/netze/antippen.onnx', so); t = time.time(); c = S.run(None, {'bild': X})[0]; print('Abweichung', float(np.abs(a - c).max()), 'Zeit', round(time.time() - t, 2), 's', 'Maske', float(a.mean()))
