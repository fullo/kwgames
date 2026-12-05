"""Build kwGames games from the shared shell.

    python3 tools/kwgen/gen.py kwpool kwlob ...   # some games
    python3 tools/kwgen/gen.py --all              # every game in games/

Each game is games/<slug>.js (the GAME object) + games/<slug>.json (name, room, keys, help, pad, css, music).
The result goes to <repo>/<slug>/index.html; with node installed the script is also syntax-checked.
"""
import json,sys,re,os,shutil,subprocess,tempfile
HERE=os.path.dirname(os.path.abspath(__file__))
REPO=os.path.dirname(os.path.dirname(HERE))
T=open(os.path.join(HERE,'template.html'),encoding='utf-8').read()
def build(slug):
    meta=json.load(open(os.path.join(HERE,'games',slug+'.json'),encoding='utf-8'))
    js=open(os.path.join(HERE,'games',slug+'.js'),encoding='utf-8').read()
    rep={'SLUG':slug,'TITLE':'KW'+meta['name'],'NAME':meta['name'],'IDEA':meta['idea'],'KEYS':meta['keys'],'ROOM':meta['room'],
         'HELP':'\n'.join('        <li>'+h+'</li>' for h in meta['help']),'PAD':'\n'.join('  '+p for p in meta['pad']),
         'CSS':meta.get('css',''),'MUSIC':json.dumps(meta['music'],separators=(',',':')),'GAME':js}
    s=T
    for k,v in rep.items():s=s.replace('@@'+k+'@@',v)
    left=re.findall(r'@@[A-Z]+@@',s.replace(js,''))
    assert not left,left
    os.makedirs(os.path.join(REPO,slug),exist_ok=True)
    open(os.path.join(REPO,slug,'index.html'),'w',encoding='utf-8').write(s)
    msg='ok'
    if shutil.which('node'):
        m=re.search(r'<script>(.*)</script>',s,re.S)
        with tempfile.NamedTemporaryFile('w',suffix='.js',delete=False,encoding='utf-8') as f:f.write(m.group(1))
        r=subprocess.run(['node','--check',f.name],capture_output=True,text=True);os.unlink(f.name)
        if r.returncode:msg='SYNTAX ERROR\n'+r.stderr
    print(slug,msg,len(s.splitlines()),'righe')
args=sys.argv[1:]
if args==['--all']:args=sorted(f[:-5] for f in os.listdir(os.path.join(HERE,'games')) if f.endswith('.json'))
for a in args:build(a)
# keep the installable app in step: the <head> block of every page, the list of files and the version in sw.js
if args:subprocess.run([sys.executable,os.path.join(REPO,'tools','pwa.py')],check=True)
