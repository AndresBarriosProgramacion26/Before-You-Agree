"""Opt-in live test of the built Chromium extension. Keep captures local."""
import argparse
import asyncio
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.async_api import async_playwright, Error, TimeoutError as BrowserTimeout

from score import HERE, OUTPUT, pages

BUILD = OUTPUT.parent
PROBE = (HERE / 'probe.js').read_text(encoding='utf8')
BASELINE = 'b663093c1243cd4a8eacfc72c5c501117b70f7dd'


def prepare_reference(extension):
    # The earlier scanner and engine run on a separate extension page.
    html = (extension / 'reader.html').read_text(encoding='utf8')
    for name in ('scan.js', 'engine.js'):
        original = subprocess.check_output(['git', 'show', f'{BASELINE}:extension/{name}'], cwd=HERE)
        (extension / ('original-' + name)).write_bytes(original)
        html = html.replace(f'src="{name}"', f'src="original-{name}"')
    (extension / 'original.html').write_text(html, encoding='utf8')


async def capture(context, probe, row, seconds, reference):
    page = await context.new_page()
    try:
        response = await page.goto(row['url'], wait_until='domcontentloaded', timeout=seconds * 1000)
        if not response or response.status != 200:
            return {'status': f'HTTP-{response.status}' if response else 'no-response'}
        if 'text/html' not in response.headers.get('content-type', ''):
            return {'status': 'non-html'}
        await page.wait_for_timeout(1800)
        url = urlsplit(page.url)
        if url.scheme != 'https' or url.hostname != urlsplit(row['url']).hostname:
            return {'status': 'redirect'}
        address = page.url
        visible = await page.locator('body').inner_text(timeout=4000)
        info = {'title': await page.title(), 'visible': visible}
        if not visible.strip():
            return {**info, 'status': 'empty'}
        if reference:
            info['before'] = await reference.evaluate(PROBE, address)
        result = await probe.evaluate(PROBE, address)
        if reference and (page.url != address or visible != await page.locator('body').inner_text(timeout=4000)):
            return {'status': 'page-changed'}
        return {**info, **result}
    except BrowserTimeout:
        return {'status': 'timeout'}
    except Error as exc:
        return {'status': 'browser-error', 'reason': str(exc).splitlines()[0][:100]}
    finally:
        await page.close()


async def main(tmp, rows, retry, paired):
    output = OUTPUT / 'paired' if paired else OUTPUT
    if retry:
        retryable = {'timeout', 'empty', 'page-changed'} if paired else {'timeout'}
        rows = [r for r in rows if json.loads((output / (r['service'] + '.json')).read_text(
            encoding='utf8'))['status'] in retryable]
        output = output / 'retry'
        if not rows:
            return
    extension = tmp / 'extension'
    shutil.copytree(BUILD / 'chrome', extension)
    if paired:
        prepare_reference(extension)
    manifest = extension / 'manifest.json'
    config = json.loads(manifest.read_text(encoding='utf8'))
    config['host_permissions'] = [f"https://{urlsplit(r['url']).hostname}/*" for r in rows]
    manifest.write_text(json.dumps(config), encoding='utf8')
    output.mkdir(exist_ok=True, parents=True)
    async with async_playwright() as playwright:
        context = await playwright.chromium.launch_persistent_context(
            str(tmp / 'profile'), channel='chromium', headless=True,
            accept_downloads=False, locale='en-US', viewport={'width': 1280, 'height': 900},
            args=[f'--disable-extensions-except={extension}', f'--load-extension={extension}'])
        worker = (context.service_workers or [await context.wait_for_event('serviceworker')])[0]
        origin = worker.url.rsplit('/', 1)[0]
        probe = await context.new_page()
        await probe.goto(origin + '/reader.html')
        reference = None
        if paired:
            reference = await context.new_page()
            await reference.goto(origin + '/original.html')
        print(config['version'], context.browser.version, flush=True)
        limit = asyncio.Semaphore(3)

        async def visit(row):
            async with limit:
                try:
                    seconds = 60 if retry else 25
                    data = await asyncio.wait_for(capture(context, probe, row, seconds, reference), timeout=seconds + 15)
                except asyncio.TimeoutError:
                    data = {'status': 'timeout'}
                name = row['service']
                record = {'service': name, 'url': row['url'], **data}
                (output / f'{name}.json').write_text(json.dumps(record), encoding='utf8')
                print(name, data['status'], len(data.get('visible', '')), flush=True)

        await asyncio.gather(*(visit(row) for row in rows))
        await context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live', action='store_true', required=True, help='Visit public sites')
    parser.add_argument('--retry', action='store_true', help='Retry timeouts and paired empty or changing pages once')
    parser.add_argument('--paired', action='store_true', help='Run the original and current builds on each page')
    parser.add_argument('--sample', choices=['pages','fresh','validation'], default='pages')
    parser.add_argument('services', nargs='*')
    args = parser.parse_args()
    if args.sample != 'pages' and not args.paired:
        parser.error('New samples require --paired')
    rows = [row for row in pages(args.sample) if not args.services or row['service'] in args.services]
    if set(args.services) - {row['service'] for row in rows}:
        parser.error('Unknown service. Use names from pages.tsv.')
    with TemporaryDirectory() as tmp:
        asyncio.run(main(Path(tmp), rows, args.retry, args.paired))
