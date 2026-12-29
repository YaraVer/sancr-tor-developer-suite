"""Optional acceptance run with locally installed Playwright and Chromium."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
def test():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        page=browser.new_page(offline=True)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('request',lambda r: errors.append(r.url[:70]) if r.url.startswith(('http:', 'https:')) else None)
        page.set_default_timeout(12000)
        page.goto(Path('index.html').resolve().as_uri())
        def click(action):
            page.locator('[data-a="'+action+'"]').first.click()
        def read():
            while page.locator('.nextText').count():
                page.locator('.nextText').click()
        click('play')
        click('awaken')
        for w,h in [(1920,1080),(1366,768),(1024,768),(390,844)]:
            page.set_viewport_size(dict(width=w,height=h))
            box=page.locator('.conversation').bounding_box()
            assert box and 0<=box['x']<w and box['x']+box['width']<=w+1 and box['y']+box['height']<=h
            assert not page.locator('canvas').count()
        page.set_viewport_size(dict(width=1366,height=768))
        read()
        page.keyboard.press('1')
        click('arm:heal')
        page.locator('#obj-bed_charles .body').click()
        click('pick:0')
        click('arm:heal')
        page.locator('[data-a="arm:potion"]').wait_for()
        click('inventory')
        page.locator('.rpg-grid [data-item=healing_potion]').click()
        page.locator('[data-window=bag] [data-a^=fast]').click()
        page.locator('#obj-bed_charles .body').click()
        page.locator('.replies').wait_for()
        page.reload()
        click('load:auto')
        page.locator('.replies').wait_for()
        read()
        assert 'Дай минутку' in page.locator('.replies').inner_text()
        assert not errors,errors
        browser.close()
if __name__=='__main__':test()
