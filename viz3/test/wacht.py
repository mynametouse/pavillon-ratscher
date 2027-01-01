# (only on the branch that looks for it: which step stands still, and what Safari's processes do meanwhile)
import os, subprocess, sys, threading, time
S = dict(wo='start', t=time.time(), n=0)


def bei(wo):
    S.update(wo=wo, t=time.time()); print('bei', wo, flush=True); return True


def sh(c, s=60):
    try: return subprocess.run(c, shell=True, capture_output=True, text=True, timeout=s).stdout
    except Exception as e: return repr(e)[:200]


def _lauf():
    while True:
        time.sleep(5)
        if time.time() - S['t'] < 100 or S['n'] >= 2: continue
        S['n'] += 1; print(f"WACHT: {S['wo']} since {time.time() - S['t']:.0f} s", flush=True)
        for _ in range(2): print(sh("top -b -n 1 -w 220 | head -22; free -m | head -3"), flush=True); time.sleep(4)
        for z in sh("ps -eo pid,args | grep -iE 'WebKitWebProcess|WebKitGPUProcess|WPEWebProcess|WPEGPUProcess|MiniBrowser|WebKitNetworkProcess|WPENetworkProcess' | grep -v grep").splitlines():
            pid = z.split()[0]; print('==', z[:160], flush=True); print(sh(f"sudo gdb -batch -ex 'set pagination off' -ex 'thread apply all bt 14' -p {pid} 2>/dev/null | grep -vE '^\\[New|^warning|^Using|^\\[Thread' | cut -c1-210 | head -260", 200), flush=True)
        print('WACHT: that was it', flush=True); sh("pkill -9 -f 'pw_run|MiniBrowser|WebKit'"); os._exit(7)


if os.environ.get('GITHUB_ACTIONS'): print(sh('sudo apt-get install -y -q gdb 2>&1 | tail -1', 200), flush=True); sh('sudo sysctl -w kernel.yama.ptrace_scope=0')
threading.Thread(target=_lauf, daemon=True).start()
