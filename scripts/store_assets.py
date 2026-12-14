"""Generate store screenshots using the unpacked Chrome build and fictional text."""
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT/'build/chrome'
OUT = ROOT/'build/store'
OUT.mkdir(exist_ok=True)


def review(page, days):
    page.click('nav a[href="#paste"]')
    page.fill('#service','notes.example')
    page.fill('#document-title','Fieldnotes privacy policy')
    page.fill('#body',f'We retain account data for {days} days after deletion.\n'
                      'We do not use your private uploads to train AI models.\n'
                      'You may request a copy of your personal data at any time.')
    page.click('#manual button')
    page.wait_for_selector('#save')


with sync_playwright() as p, TemporaryDirectory() as tmp:
    for locale in ('en','nb'):
        source=SOURCE
        if locale=='nb':
            # Exercise the Bokmål strings even on an English-only test machine.
            # This is a disposable test copy, never the store package.
            source=Path(tmp)/'test-copy'
            shutil.copytree(SOURCE,source)
            shutil.copyfile(source/'_locales/no/messages.json', source/'_locales/en/messages.json')
        browser=p.chromium.launch_persistent_context(
            Path(tmp)/locale,channel='chromium',headless=True,offline=True,
            args=[f'--disable-extensions-except={source}',f'--load-extension={source}'],
            viewport={'width':1280,'height':800},color_scheme='light')
        page=None
        for _ in range(100):
            page=next((tab for tab in browser.pages if tab.url.endswith('/welcome.html')),None)
            if page:
                break
            browser.pages[0].wait_for_timeout(150)
        assert page
        page.set_default_timeout(7000)
        page.wait_for_selector('#start')
        page.evaluate('document.fonts.ready')
        assert '__MSG_' not in page.locator('body').inner_text()
        if locale=='nb':
            assert 'Vit hva du godtar' in page.locator('#intro h1').inner_text()
        page.screenshot(path=OUT/f'{locale}-welcome.png')
        page.click('#start')
        page.click('#watch .secondary')
        page.click('#next')
        page.wait_for_selector('#mode-demand')
        page.click('#finish')
        page.wait_for_selector('#memory')
        review(page,30)
        assert '30 days' in page.locator('#highlights').inner_text()
        page.screenshot(path=OUT/f'{locale}-review.png')
        page.click('#save')
        page.wait_for_selector('#decision')
        review(page,365)
        page.click('#compare')
        page.select_option('#baseline',index=1)
        page.wait_for_selector('ins')
        assert '365' in page.locator('ins').first.inner_text()
        assert '$1' not in page.locator('#comparison').inner_text()
        page.screenshot(path=OUT/f'{locale}-changes.png')
        page.click('nav a[href="#privacy"]')
        page.click('#mode-selected')
        page.fill('#site-input','https://notes.example')
        expected = 'All pages on ' if locale=='en' else 'Alle sider på '
        assert page.locator('.scope-detail strong').inner_text() == expected+'https://notes.example'
        page.screenshot(path=OUT/f'{locale}-privacy.png')
        assert not page.evaluate('chrome.permissions.getAll()')['origins']
        for width in [375,320]:
            page.set_viewport_size({'width':width,'height':800})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        browser.close()
    browser=p.chromium.launch(headless=True,channel='chromium')
    page=browser.new_page(viewport={'width':440,'height':280})
    page.goto((ROOT/'scripts/store_tile.html').as_uri())
    page.evaluate('document.fonts.ready')
    page.screenshot(path=OUT/'promo.png')
    browser.close()
shutil.copyfile(SOURCE/'icons/128.png',OUT/'icon.png')
print('Store screenshots and tile created. Bokmål strings checked using a temporary English-locale override.')
