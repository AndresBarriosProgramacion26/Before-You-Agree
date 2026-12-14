"""Build identical, unsigned ZIPs from the same checkout with Python 3.10+."""
from pathlib import Path
import hashlib
import json
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'extension'
OUT = ROOT / 'build'
files = sorted(p for p in SRC.rglob('*') if p.is_file() and p.suffix in
               {'.js', '.html', '.css', '.png', '.svg', '.woff2'})
OUT.mkdir(exist_ok=True)
for browser in ('chrome', 'firefox'):
    manifest = json.loads((SRC / 'manifest.json').read_text(encoding='utf8'))
    if browser == 'firefox':
        manifest['background'] = {'scripts': ['access.js', 'install.js']}
        manifest['browser_specific_settings'] = {'gecko': {
            'id': 'before-you-agree@rolfe099-sketch.github.io',
            'strict_min_version': '142.0',
            'data_collection_permissions': {'required': ['none']}
        }}
    else:
        manifest['minimum_chrome_version'] = '120'
    entries = {p.relative_to(SRC).as_posix(): p.read_bytes() for p in files}
    for path in sorted((SRC / '_locales').glob('*/messages.json')):
        locale = path.parent.name
        if browser == 'chrome' and locale == 'nb':
            locale = 'no'
        entries[f'_locales/{locale}/messages.json'] = path.read_bytes()
    entries['fonts/OFL.txt'] = (SRC / 'fonts/OFL.txt').read_bytes()
    entries['LICENSE.txt'] = (ROOT / 'LICENSE').read_bytes()
    entries['manifest.json'] = (json.dumps(manifest, indent=2) + '\n').encode()
    package = OUT / f"before-you-agree-{manifest['version']}-{browser}.zip"
    with ZipFile(package, 'w') as archive:
        for name, data in sorted(entries.items()):
            path = OUT / browser / name
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(data)
            info = ZipInfo(name)
            info.create_system = 3
            archive.writestr(info, data)
    print(hashlib.sha256(package.read_bytes()).hexdigest(), package.name)
