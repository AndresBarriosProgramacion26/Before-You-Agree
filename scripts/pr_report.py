"""Read-only review aid. Compare committed files without running submitted code."""
import json
import re
import subprocess
import sys


def git(*args):
    return subprocess.check_output(['git', *args],encoding='utf8',errors='replace')


def at(ref,path):
    if not git('ls-tree',ref,'--',path):
        return {}
    return json.loads(git('show',f'{ref}:{path}'))


def report(base,head):
    if not all(re.fullmatch('[a-f0-9]{40}',ref) for ref in (base,head)):
        raise ValueError('Expected full commit IDs')
    files=git('diff','--name-only','-z',base,head).split('\0')[:-1]
    manifest='extension/manifest.json'
    old,new=(at(ref,manifest) for ref in (base,head))
    changes=git('diff','--no-ext-diff','--no-textconv','-U0',base,head,'--','extension','scripts/build.py')
    lines='\n'.join(s for s in changes.splitlines() if s.startswith(('+','-')))
    def touched(pattern):
        return any(re.search(pattern,f) for f in files)
    def signal(pattern):
        return bool(re.search(pattern,lines,re.I))
    checks={
        'Manifest permissions':any(old.get(k)!=new.get(k) for k in ('permissions','optional_permissions','host_permissions','optional_host_permissions')),
        'Network calls, URLs or domains':signal(r'https?://|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|\.open\('),
        'Site permissions or injection':signal(r'permissions|allFrames|executeScript|ContentScripts') or touched(r'/access\.js$'),
        'Storage or export':signal(r'storage|indexedDB|localStorage|snapshot:|createObjectURL'),
        'Dependency or automation files':touched(r'(^|/)(package(-lock)?\.json|.*lock|requirements.*|pyproject.toml|\.github/workflows/)'),
        'Executable code or build scripts':touched(r'\.(js|mjs|py|sh|ps1)$|^\.github/workflows/'),
        'Interface or styles':touched(r'\.(css|html)$|^extension/(_locales|reader|popup|welcome|hints|preferences)')
    }
    print('## Contribution report\n')
    print('Changed files:',len(files))
    print('\n| Review area | Signal |\n| --- | --- |')
    for label,matched in checks.items():
        print('|',label,'|','Review changes' if matched else 'No signal','|')
    print('\nThese are file and text heuristics. Inspect the diff and individual CI results before merging.')
    locales=[p for p in files if re.fullmatch(r'extension/_locales/[A-Za-z_]+/messages\.json',p)]
    if locales:
        print('\n| Locale | Added | Changed | Removed | Missing | Coverage |\n|---|---:|---:|---:|---:|---:|')
        for path in locales:
            results=[]
            for ref in (base,head):
                keys=at(ref,'extension/_locales/en/messages.json').keys()
                data=at(ref,path)
                results.append((data,len(keys-data.keys()),len(keys&data.keys())/max(1,len(keys))))
            (a,_,before),(b,missing,after)=results
            changed=sum(a[k].get('message')!=b[k].get('message') for k in a.keys()&b.keys())
            print(f'| {path.split("/")[2]} | {len(b.keys()-a.keys())} | {changed} | {len(a.keys()-b.keys())} | {missing} | {before:.0%} to {after:.0%} |')


if __name__=='__main__':
    report(*sys.argv[1:])
