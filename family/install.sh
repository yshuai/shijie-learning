#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
base="$HOME/Library/Application Support/CreekFamily"
label=app.shijie.family
plist="$HOME/Library/LaunchAgents/$label.plist"
mkdir -p "$base" "$HOME/Library/LaunchAgents"
if [[ -f ../miniprogram/town.js ]]; then
 cp ../miniprogram/{town,missions}.js ../mobile/assets/legacy/island.html "$base/"
else
 cp town.js missions.js island.html "$base/"
fi
cp server.cjs "$base/"
cd "$base"
if [[ ! -f server.key ]];then
 openssl req -new -newkey rsa:2048 -x509 -sha256 -nodes -days 1825 -subj '/CN=CreekFamily' -keyout server.key -out server.crt 2>/dev/null
fi
export FAMILY_HOST="$(scutil --get LocalHostName).local" FAMILY_IP="$(ipconfig getifaddr en1 || true)"
node <<'JS'
const fs=require('node:fs'),c=require('node:crypto')
if(!fs.existsSync('seats.json'))fs.writeFileSync('seats.json',JSON.stringify([0,1].map(()=>c.randomBytes(24).toString('hex'))),{mode:0o600})
if(!fs.existsSync('tv.key'))fs.writeFileSync('tv.key',c.randomBytes(24).toString('hex'),{mode:0o600})
const pin=new c.X509Certificate(fs.readFileSync('server.crt')).fingerprint256.replaceAll(':','').toLowerCase()
require('./seats.json').forEach((key,i)=>{
 const invite=[process.env.FAMILY_HOST,process.env.FAMILY_IP||'127.0.0.1',pin,key].join('|')
 fs.writeFileSync('手机'+(i+1)+'.txt',invite+'\n',{mode:0o600})
})
JS
python3 - "$plist" "$(command -v node)" "$base" "$label" <<'PY'
import sys,plistlib
_,file,node,base,label=sys.argv
with open('双人电视.webloc','wb') as out:plistlib.dump({'URL':'http://127.0.0.1:39462/#duo='+open('tv.key').read().strip()},out)
with open(file,'wb') as f:plistlib.dump(dict(Label=label,ProgramArguments=[node,base+'/server.cjs'],WorkingDirectory=base,RunAtLoad=True,KeepAlive=True,ThrottleInterval=15,StandardErrorPath=base+'/error.log'),f)
PY
launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$plist"
echo "两份私人配对码位于 $base"
