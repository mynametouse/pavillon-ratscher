"""contact sheet with what the browser would say: python bogen2.py <out> <seed> [n]"""
import sys, json, os, numpy as np
sys.argv, A = sys.argv[:1], sys.argv[1:]
src=open('/home/user/ml/arbeit/eins.py').read()
print(src[:80])
