"""Exercise the actual notice component with a read-only message fixture."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

MESSAGE = 'Compra acelerada: *novidades* e *planos disponíveis*!'

async def main():
    output = Path('/tmp/browser/notice-motion')
    output.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        for engine in [p.chromium, p.webkit]:
            browser = await engine.launch(headless=True)
            for name, width, height, touch in [
                ('small-android', 320, 740, True), ('iphone', 390, 844, True),
                ('android', 412, 915, True), ('ipad', 820, 1180, True),
                ('tablet', 886, 897, True), ('large-ipad', 1194, 834, True),
                ('landscape-phone', 844, 390, True),
                ('desktop', 1280, 1800, False),
            ]:
                context = await browser.new_context(viewport={'width': width, 'height': height}, has_touch=touch, is_mobile=touch)
                page = await context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                await page.route('**/src/main.tsx', lambda route: route.fulfill(content_type='application/javascript', body='''
                    import React from '/node_modules/.vite/deps/react.js';
                    import {createRoot} from '/node_modules/.vite/deps/react-dom_client.js';
                    import '/src/index.css';
                    import {AvisoBar} from '/src/components/AvisoBar.tsx';
                    createRoot(document.getElementById('root')).render(React.createElement(AvisoBar));
                '''))
                await page.route('**/src/hooks/useCatalogoAvisos.ts', lambda route: route.fulfill(content_type='application/javascript', body=f'export const useCatalogoAvisos = () => ({{avisoAtivo:true,avisoTipo:"NOVIDADE",avisoMensagem:"{MESSAGE}"}});'))
                await page.goto('http://localhost:8080', wait_until='networkidle')
                await page.locator('.aviso-convoy').wait_for()
                await page.clock.install()
                await page.set_viewport_size({'width': width, 'height': height + 1})
                await page.clock.run_for(100)
                await page.set_viewport_size({'width': width, 'height': height})
                await page.clock.run_for(100)
                states = []
                for step in range(60):
                    await page.clock.run_for(500)
                    state = await page.evaluate('''() => {
                        const box = s => { const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width}; };
                        return {bike:box('.aviso-moto'),text:box('.aviso-texto'),badge:box('.aviso-badge'),
                            bikeVisible:getComputedStyle(document.querySelector('.aviso-moto')).visibility,
                            rotation:getComputedStyle(document.querySelector('.aviso-wheel')).transform,
                            fine:matchMedia('(min-width:1024px) and (pointer:fine)').matches || matchMedia('(min-width:600px) and (min-height:600px)').matches,
                            scrollWidth:document.documentElement.scrollWidth};
                    }''')
                    if state['bikeVisible'] == 'visible':
                        assert state['bike']['right'] <= state['badge']['left'] - 9, (name, state)
                    assert state['scrollWidth'] == width
                    assert await page.locator('.aviso-texto').count() == 1
                    states.append(state)
                    if step in [1, 4, 10]:
                        await page.locator('.aviso-bar').screenshot(path=str(output / f'{engine.name}-{name}-{step}.png'))
                if states[0]['fine']:
                    last = states[-1]
                    assert abs(last['text']['left'] + last['text']['width'] / 2 - width / 2) < 1
                    assert last['bikeVisible'] == 'hidden'
                    assert abs(states[-2]['text']['left'] - last['text']['left']) < 0.1
                else:
                    assert any(states[i]['text']['left'] > states[i-1]['text']['left'] + 100 for i in range(1, len(states))), 'No loop reset'
                    assert states[0]['bikeVisible'] == 'visible'
                    hidden = [i for i, state in enumerate(states) if state['bikeVisible'] == 'hidden']
                    assert hidden, (name, 'Bike never exits')
                    assert all(state['bikeVisible'] == 'hidden' for state in states[hidden[0]:]), 'Bike reappears on text wrap'
                    assert all(states[i]['text']['left'] != states[i-1]['text']['left'] for i in range(hidden[0] + 1, len(states))), 'Text stopped after bike exit'
                # Fresh fixture reload for actual mouse/touch pause behavior.
                await page.reload(wait_until='networkidle')
                await page.clock.run_for(1500)
                if touch:
                    await page.locator('.aviso-bar').dispatch_event('touchstart')
                else:
                    await page.locator('.aviso-bar').hover()
                before = await page.locator('.aviso-convoy').evaluate('(el)=>el.getBoundingClientRect().left')
                await page.clock.run_for(500)
                after = await page.locator('.aviso-convoy').evaluate('(el)=>el.getBoundingClientRect().left')
                assert abs(before - after) < 1, (name, before, after)
                if touch:
                    await page.locator('.aviso-bar').dispatch_event('touchend')
                else:
                    await page.mouse.move(0, 100)
                await page.clock.run_for(1700)
                assert await page.locator('.aviso-convoy').evaluate('(el)=>el.getBoundingClientRect().left') < after - 5
                await page.emulate_media(reduced_motion='reduce')
                await page.clock.run_for(100)
                assert await page.locator('.aviso-moto').evaluate('(el)=>getComputedStyle(el).display') == 'none'
                assert await page.locator('.aviso-texto').inner_text() == 'NOVIDADE\n' + MESSAGE.replace('*', '')
                assert await page.locator('.aviso-highlight').all_text_contents() == ['novidades', 'planos disponíveis']
                await page.locator('.aviso-bar').screenshot(path=str(output / f'{engine.name}-{name}-reduced.png'))
                assert not errors, errors
                print(engine.name, name, 'PASS: order, gap, unique message, stop/loop, pause/resume, reduced motion')
                await context.close()
            await browser.close()

asyncio.run(main())