"""Reduction settings must not affect the existing notice motion or geometry."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

async def main():
    output = Path('/tmp/browser/notice-reduced-motion')
    output.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        for engine in [p.chromium, p.webkit]:
            browser = await engine.launch(headless=True)
            for name, width, height in [('android', 412, 915), ('iphone', 390, 844), ('tablet', 886, 897), ('desktop', 1280, 1800)]:
                samples = []
                for preference in ['no-preference', 'reduce']:
                    context = await browser.new_context(viewport={'width': width, 'height': height}, reduced_motion=preference)
                    page = await context.new_page()
                    errors = []
                    page.on('pageerror', lambda error: (errors.append(str(error)), print('Page error:', str(error))))
                    page.on('console', lambda message: print('Console error:', message.text) if message.type == 'error' else None)
                    await page.route('**/src/main.tsx*', lambda route: route.fulfill(content_type='application/javascript', body='''
                        import React from '/node_modules/.vite/deps/react.js';
                        import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';
                        import '/src/index.css';
                        import {AvisoBar} from '/src/components/AvisoBar.tsx';
                        ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(AvisoBar));
                    '''))
                    await page.route('**/src/hooks/useCatalogoAvisos.ts*', lambda route: route.fulfill(content_type='application/javascript', body='export const useCatalogoAvisos = () => ({avisoAtivo:true,avisoTipo:"NOVIDADE",avisoMensagem:"Compra acelerada: *novidades*!"});'))
                    await page.clock.install()
                    await page.goto('http://localhost:8080', wait_until='networkidle')
                    await page.locator('.aviso-convoy').wait_for(state='attached')
                    await page.set_viewport_size({'width': width, 'height': height + 1})
                    await page.clock.run_for(100)
                    await page.set_viewport_size({'width': width, 'height': height})
                    await page.clock.run_for(100)
                    states = []
                    for _ in range(4):
                        await page.clock.run_for(300)
                        states.append(await page.evaluate('''() => {
                            const style = s => getComputedStyle(document.querySelector(s));
                            return {x:document.querySelector('.aviso-moto').getBoundingClientRect().left,
                                wheel:style('.aviso-wheel').transform, display:style('.aviso-moto').display,
                                visibility:style('.aviso-moto').visibility,
                                height:document.querySelector('.aviso-bar').getBoundingClientRect().height};
                        }'''))
                    assert states[-1]['x'] < states[0]['x'] - 5, (name, preference, states)
                    assert states[0]['wheel'] != states[-1]['wheel'], (name, preference)
                    assert all(s['display'] != 'none' and s['visibility'] == 'visible' for s in states)
                    await page.locator('.aviso-bar').screenshot(path=str(output / f'{engine.name}-{name}-{preference}.png'))
                    await page.emulate_media(reduced_motion='reduce' if preference == 'no-preference' else 'no-preference')
                    await page.clock.run_for(300)
                    assert await page.locator('.aviso-moto').evaluate('(el)=>el.getBoundingClientRect().left') < states[-1]['x'] - 5
                    samples.append(states)
                    assert not errors, errors
                    await context.close()
                for normal, reduced in zip(*samples):
                    assert normal['height'] == reduced['height']
                print(engine.name, name, 'PASS: identical motion, wheels and dimensions with reduction enabled')
            await browser.close()

asyncio.run(main())