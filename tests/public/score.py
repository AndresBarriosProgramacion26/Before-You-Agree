"""Score local captures offline. Never include page bodies in the report."""
from collections import Counter
import argparse
import csv
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[1] / 'build' / 'public-policy'


def read_rows(name):
    with (HERE / name).open(encoding='utf8') as source:
        rows = list(csv.DictReader(source, delimiter='\t'))
    keys = [r['service'] for r in rows]
    if len(set(keys)) != len(keys) or any(not re.fullmatch('[A-Za-z0-9]+', k) for k in keys):
        raise ValueError(f'Invalid or duplicate service in {name}')
    return rows


def pages(sample='pages'):
    rows = read_rows(sample+'.tsv')
    for row in rows:
        url = urlsplit(row['url'])
        if url.scheme != 'https' or not url.hostname or url.username or '*' in url.netloc:
            raise ValueError(f"Invalid URL for {row['service']}")
    return rows


def normalize(value):
    return ' '.join(unicodedata.normalize('NFC', value).casefold().split())


def classify(data, target):
    """Return the outcome and reader positions of the phrase under any label."""
    if data['status'] not in ('scanned', 'no-document', 'too-long'):
        return data['status'], ''
    if re.search(r'security measure|just a moment|access denied|verify you are human',
                 data['title'], re.I):
        return 'challenge', ''
    if not target or target['topic'] == 'challenge':
        return 'needs review', ''
    topic, phrase = target['topic'], normalize(target['phrase'])
    if not phrase or phrase not in normalize(data['visible']):
        return 'needs review', ''
    if topic == 'limited':
        return 'limited', ''
    if data['status'] != 'scanned':
        return data['status'], ''
    if phrase not in normalize(data['text']):
        return 'omitted', ''
    hits = [(i, h['id']) for i, h in enumerate(data['highlights'], 1)
            if phrase in normalize(h['quote'])]
    position = ', '.join(f'{i} ({label})' for i, label in hits)
    for i, label in hits:
        if label == topic:
            return ('top 3' if i <= 3 else '4–12'), position
    if any(phrase in normalize(q) for q in data['topics'].get(topic, [])):
        return 'topic only', position
    return 'label miss', position


def load(row, paired=False, before=False):
    path = (OUTPUT / 'paired' if paired else OUTPUT) / (row['service'] + '.json')
    if not path.exists():
        return {'status': 'not run'}, False
    data = json.loads(path.read_text(encoding='utf8'))
    retry = path.parent / 'retry' / path.name
    retryable = {'timeout', 'empty', 'page-changed'} if paired else {'timeout'}
    retried = (data['status'] in retryable and retry.exists()
               and retry.stat().st_mtime_ns > path.stat().st_mtime_ns)
    if retried:
        data = json.loads(retry.read_text(encoding='utf8'))
    if data['url'] != row['url'] or data['service'] != row['service']:
        raise ValueError(f'Capture does not match manifest for {path.name}')
    if before and 'before' in data:
        data = {'visible':data['visible'], 'title':data['title'], **data['before']}
    return data, retried


def report(replay=False, paired=False, before=False, sample='pages'):
    target_file = 'targets.tsv' if sample == 'pages' else sample+'-targets.tsv'
    targets = {r['service']: r for r in read_rows(target_file)}
    captures = [(row, *load(row, paired, before)) for row in pages(sample)]
    if replay:
        texts = {row['service']: data['text'] for row, data, _ in captures if data['status'] == 'scanned'}
        output = subprocess.check_output(['node', str(HERE / 'replay.js')],
                                         input=json.dumps(texts).encode('utf8'))
        results = json.loads(output)
        for row, data, _ in captures:
            data.update(results.get(row['service'], {}))
    counts = Counter()
    short = Counter()
    traced = rendered = joined = total = 0
    print('| Service | Retry | Scan | Target | Result | Rank and label |')
    print('| --- | --- | --- | --- | --- | --- |')
    for row, data, retry in captures:
        name = row['service']
        target = targets.get(name)
        result, rank = classify(data, target)
        counts[result] += 1
        scanned = data['status'] == 'scanned' and result != 'challenge'
        if scanned:
            if replay:
                for item in data['highlights'][:3]:
                    short['total'] += 1
                    short['rewrite'] += int(bool(item.get('plain')))
                    short['explain'] += int(bool(item.get('explanation')))
            text = normalize(data['text'])
            visible = normalize(data['visible'])
            compact = visible.replace(' ', '')
            for h in data['highlights']:
                total += 1
                quote = normalize(h['quote'])
                traced += int(bool(quote) and quote in text)
                if quote and quote in visible:
                    rendered += 1
                elif quote and quote.replace(' ', '') in compact:
                    joined += 1
        topic = target['topic'] if target and target['topic'] not in ('limited', 'challenge') else ''
        print(f"| [{name}]({row['url']}) | {'yes' if retry else ''} | "
              f"{data['kind'] if scanned else '—'} | {topic} | {result} | {rank} |")
    print()
    print(' · '.join(f'{k} ({v})' for k, v in sorted(counts.items())))
    print(f'\nQuotes traceable to extracted text after normalization — {traced}/{total}')
    print(f'\nQuotes traceable to rendered text — {rendered}/{total}, '
          f'plus {joined} only after removing spaces.')
    if replay:
        print(f"\nShort-list highlights — {short['total']} total · {short['rewrite']} new summaries · "
              f"{short['explain']} term explanations")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--replay', action='store_true', help='Rerun current engine on saved text with Node')
    parser.add_argument('--paired', action='store_true', help='Use side-by-side captures')
    parser.add_argument('--before', action='store_true', help='Score the reference side of paired captures')
    parser.add_argument('--sample', choices=['pages','fresh','validation'], default='pages')
    args = parser.parse_args()
    if (args.before or args.sample != 'pages') and not args.paired:
        parser.error('--before and new samples require --paired')
    if args.before and args.replay:
        parser.error('--replay would replace the original engine results')
    report(**vars(args))
