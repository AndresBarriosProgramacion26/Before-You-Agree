"""Check catalogs and generate the language table for contributors."""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'extension'
BASE = SRC / '_locales'


def unique(pairs):
    values = {}
    for key, value in pairs:
        if key in values:
            raise ValueError(f'Duplicate key {key!r}')
        values[key] = value
    return values


def validate(path, source=None):
    data = json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique)
    if not isinstance(data, dict) or not data:
        raise ValueError(f'{path} must contain a message object')
    if len({key.lower() for key in data}) != len(data):
        raise ValueError(f'{path} contains a case-insensitive duplicate')
    for key, row in data.items():
        if not re.fullmatch('[a-zA-Z0-9_]+', key) or (source and key not in source):
            raise ValueError(f'{path} has an invalid or unknown message key {key!r}')
        if not isinstance(row, dict) or set(row) - {'message', 'description'}:
            raise ValueError(f'Invalid fields in {path} at {key}')
        msg = row.get('message')
        if not isinstance(msg, str) or not msg.strip() or not isinstance(row.get('description',''),str):
            raise ValueError(f'Missing text in {path} at {key}')
        if re.search(r'[\u202a-\u202e\u2066-\u2069]|<[/!a-zA-Z]|\$(?![1-9](?!\d))',msg):
            raise ValueError(f'Unexpected markup, directional control or placeholder at {path} {key}')
        if key == 'extensionDescription' and len(msg)>132:
            raise ValueError('The manifest description exceeds 132 characters')
        if source and Counter(re.findall(r'\$\d', msg)) != Counter(re.findall(r'\$\d',source[key]['message'])):
            raise ValueError(f'Placeholder mismatch at {path} {key}')
    return data


def report():
    source = validate(BASE/'en/messages.json')
    rows = ['# Interface translation progress', '',
            'Generated from packaged message keys. Coverage measures the presence of text, not fluency or policy analysis accuracy.',
            '', '| Locale | Keys | Coverage | Catalog |', '| --- | ---: | ---: | --- |']
    for directory in sorted(BASE.iterdir()):
        lang = directory.name
        if not re.fullmatch('[a-z]{2,3}(?:_[A-Za-z]{2,4})?',lang) or lang=='no':
            raise ValueError('Use a WebExtension locale folder. Norwegian Bokmål uses nb.')
        data = validate(directory/'messages.json',source)
        rows.append(f'| {lang} | {len(data)}/{len(source)} | {len(data)/len(source):.1%} | [Edit](../extension/_locales/{lang}/messages.json) |')
    for path in list(SRC.glob('*.html'))+[SRC/'manifest.json']+list(SRC.glob('*.js')):
        text = path.read_text(encoding='utf8')
        keys = re.findall(r'__MSG_(\w+)__',text) + re.findall(r"byaText\('(\w+)'",text)
        if set(keys)-source.keys():
            raise ValueError(f'Missing English messages in {path}: {set(keys)-source.keys()}')
    return '\n'.join(rows)+'\n'


if __name__=='__main__':
    table = report()
    print(table)
    if '--write' in sys.argv:
        (ROOT/'docs/LANGUAGES.md').write_text(table,encoding='utf8',newline='\n')
