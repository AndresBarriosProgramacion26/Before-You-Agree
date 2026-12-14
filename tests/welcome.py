"""Chrome for Testing smoke test using the unmodified unpacked build, offline."""
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

BUILD = Path(__file__).resolve().parents[1] / 'build'
SOURCE = BUILD / 'chrome'

def launch(engine, profile):
    return engine.chromium.launch_persistent_context(
        profile, channel='chromium', headless=True,
        args=[f'--disable-extensions-except={SOURCE}', f'--load-extension={SOURCE}'],
        viewport={'width': 1040, 'height': 800}, color_scheme='light', offline=True)


with TemporaryDirectory() as profile, sync_playwright() as engine:
    browser = launch(engine, profile)
    browser.set_default_timeout(10000)
    for _ in range(100):
        page = next((p for p in browser.pages if p.url.endswith('/welcome.html')), None)
        if page:
            break
        browser.pages[0].wait_for_timeout(150)
    if page is None:
        print('Pages at timeout', [p.url for p in browser.pages])
        browser.close()
        raise AssertionError('Welcome did not open')
    page.wait_for_selector('#start')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    assert page.evaluate("""async () => {
      const faces = await document.fonts.load('600 15px "IBM Plex Sans"')
      return faces.length === 1 && faces[0].status === 'loaded'
    }""")
    assert len([p for p in browser.pages if p.url.endswith('/welcome.html')]) == 1
    assert not page.evaluate('chrome.permissions.getAll()')['origins']
    page.screenshot(path=BUILD / 'welcome.png')
    page.click('#start')
    page.click('#watch .secondary')
    assert page.locator('.topic[aria-pressed=true]').count() == 4
    page.click('#next')
    page.wait_for_selector('#mode-demand')
    assert page.locator('#mode-demand').get_attribute('aria-pressed')=='true'
    page.screenshot(path=BUILD / 'hints.png')
    page.click('#previous')
    assert page.locator('.topic[aria-pressed=true]').count() == 4
    page.click('#next')
    page.click('#finish')
    page.wait_for_selector('#memory')
    assert not page.evaluate('chrome.permissions.getAll()')['origins']
    page.click('nav a[href="#settings"]')
    page.wait_for_selector('#access-description')
    assert page.locator('.topic[aria-pressed=true]').count() == 4
    page.screenshot(path=BUILD / 'settings.png', full_page=True)
    page.click('nav a[href="#privacy"]')
    page.wait_for_selector('#mode-demand')
    page.click('#mode-selected')
    page.fill('#site-input','https://example.org/terms')
    page.screenshot(path=BUILD / 'privacy.png', full_page=True)
    for width in [375,320]:
        page.set_viewport_size({'width':width,'height':800})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.set_viewport_size({'width':1040,'height':800})
    page.click('#mode-everywhere')
    assert not page.evaluate('chrome.permissions.getAll()')['origins']
    page.click('nav a[href="#settings"]')
    page.wait_for_selector('#watch .topic')
    page.emulate_media(color_scheme='dark')
    page.screenshot(path=BUILD / 'settings-dark.png', full_page=True)
    for width in [1024, 768, 375, 320]:
        page.set_viewport_size({'width': width, 'height': 800})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.set_viewport_size({'width': 1040, 'height': 800})
    url = page.url
    browser.close()
    browser = launch(engine, profile)
    reopened = browser.new_page()
    reopened.goto(url)
    reopened.wait_for_selector('#watch .topic')
    assert reopened.locator('.topic[aria-pressed=true]').count() == 4
    reopened.wait_for_timeout(1000)
    assert not any(p.url.endswith('/welcome.html') for p in browser.pages)
    assert not errors, errors
    browser.close()
    print('PASS: offline install, local font, settings, access defaults, restart')
