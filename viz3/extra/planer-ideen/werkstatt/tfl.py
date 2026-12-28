import tflite, collections, sys
b = open(sys.argv[1], 'rb').read(); m = tflite.Model.GetRootAsModel(b, 0); g = m.Subgraphs(0)
N = {v: k for k, v in vars(tflite.BuiltinOperator).items() if isinstance(v, int)}
T = {v: k for k, v in vars(tflite.TensorType).items() if isinstance(v, int)}
print('Tensoren', g.TensorsLength(), 'Ops', g.OperatorsLength())
for i in range(g.InputsLength()): t = g.Tensors(g.Inputs(i)); print('ein', t.Name(), t.ShapeAsNumpy(), T[t.Type()])
for i in range(g.OutputsLength()): t = g.Tensors(g.Outputs(i)); print('aus', t.Name(), t.ShapeAsNumpy(), T[t.Type()])
C = collections.Counter()
for i in range(g.OperatorsLength()):
    o = g.Operators(i); c = m.OperatorCodes(o.OpcodeIndex()); C[N.get(max(c.BuiltinCode(), c.DeprecatedBuiltinCode()))] += 1
print(C); print({m.Metadata(i).Name() for i in range(m.MetadataLength())}, m.Description())
print(collections.Counter(T[g.Tensors(i).Type()] for i in range(g.TensorsLength())))
