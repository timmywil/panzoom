import isAttached from '../../src/isAttached.js'
import Panzoom from '../../src/panzoom.js'

QUnit.module('iframe elements', (hooks) => {
  let iframe: HTMLIFrameElement
  let frameDocument: Document
  let FramePointerEvent: typeof window.PointerEvent
  let container: HTMLDivElement
  let elem: HTMLDivElement
  let panzoom: ReturnType<typeof Panzoom>

  hooks.beforeEach(() => {
    panzoom = undefined
    iframe = document.createElement('iframe')
    document.body.appendChild(iframe)
    frameDocument = iframe.contentDocument
    FramePointerEvent = (frameDocument.defaultView as typeof window).PointerEvent
    container = frameDocument.createElement('div')
    elem = frameDocument.createElement('div')
    container.appendChild(elem)
    frameDocument.body.appendChild(container)
  })

  hooks.afterEach(async () => {
    if (panzoom) {
      panzoom.handleUp(new FramePointerEvent('pointerup', { pointerId: 1 }))
      panzoom.destroy()
      // Flush the initial pan timer and queued transforms before removing the frame.
      await new Promise((resolve) => setTimeout(resolve))
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    document.body.removeChild(iframe)
  })

  QUnit.test('recognizes elements attached to their own document', (assert) => {
    assert.ok(isAttached(elem), 'element in an iframe document is attached')
    elem.remove()
    assert.notOk(isAttached(elem), 'removed element is detached')
    assert.notOk(isAttached(frameDocument), 'document itself is not an attached element')
  })

  QUnit.test('recognizes nested shadow roots from another window', (assert) => {
    const host = frameDocument.createElement('div')
    const innerHost = frameDocument.createElement('div')
    const child = frameDocument.createElement('div')
    host.attachShadow({ mode: 'open' }).appendChild(innerHost)
    innerHost.attachShadow({ mode: 'closed' }).appendChild(child)
    container.appendChild(host)
    assert.ok(isAttached(child), 'nested shadow child is attached')
    host.remove()
    assert.notOk(isAttached(child), 'shadow child of a removed host is detached')
  })

  QUnit.test('does not treat a document fragment as an attached shadow root', (assert) => {
    const fragment = frameDocument.createDocumentFragment()
    fragment.appendChild(elem)
    assert.notOk(isAttached(elem), 'a plain document fragment is detached')
  })

  QUnit.test('initializes and handles pointer events in the element document', async (assert) => {
    panzoom = Panzoom(elem)
    // Allow the initial pan to finish before the gesture.
    await new Promise((resolve) => setTimeout(resolve))
    let ends = 0
    elem.addEventListener('panzoomend', () => ends++)
    elem.dispatchEvent(
      new FramePointerEvent('pointerdown', { pointerId: 1, clientX: 10, clientY: 20 })
    )
    frameDocument.dispatchEvent(
      new FramePointerEvent('pointermove', { pointerId: 1, clientX: 40, clientY: 60 })
    )
    assert.deepEqual(panzoom.getPan(), { x: 30, y: 40 }, 'move in the iframe pans the element')
    frameDocument.dispatchEvent(new FramePointerEvent('pointerup', { pointerId: 1 }))
    assert.strictEqual(ends, 1, 'up in the iframe ends the gesture')
    frameDocument.dispatchEvent(
      new FramePointerEvent('pointermove', { pointerId: 1, clientX: 70, clientY: 100 })
    )
    assert.deepEqual(panzoom.getPan(), { x: 30, y: 40 }, 'moving after up does not pan')
    panzoom.destroy()
  })

  QUnit.test('unbinds and rebinds listeners in the same document', async (assert) => {
    panzoom = Panzoom(elem)
    await new Promise((resolve) => setTimeout(resolve))
    elem.dispatchEvent(
      new FramePointerEvent('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 })
    )
    panzoom.destroy()
    frameDocument.dispatchEvent(
      new FramePointerEvent('pointermove', { pointerId: 1, clientX: 20, clientY: 30 })
    )
    assert.deepEqual(panzoom.getPan(), { x: 0, y: 0 }, 'destroy removes the iframe move listener')
    panzoom.bind()
    frameDocument.dispatchEvent(
      new FramePointerEvent('pointermove', { pointerId: 1, clientX: 20, clientY: 30 })
    )
    assert.deepEqual(panzoom.getPan(), { x: 20, y: 30 }, 'bind restores the iframe move listener')
    frameDocument.dispatchEvent(new FramePointerEvent('pointerup', { pointerId: 1 }))
    panzoom.destroy()
  })
})
