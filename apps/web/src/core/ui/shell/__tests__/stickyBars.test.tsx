import { describe, it, expect, afterEach, vi } from 'vitest'
import { useRef } from 'react'
import { render, cleanup, act } from '@testing-library/react'
import { STICKY_GAP, stickyCover, useStickyBar, type StickyEdge } from '../stickyBars'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

let height = 64

/** Layout falso (o jsdom não tem): toda barra mede `height`. */
function fakeHeight() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ top: 0, bottom: height, height, left: 0, right: 0, width: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect,
  )
}

function Bar({ edge, active = true, offset }: { edge: StickyEdge; active?: boolean; offset?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useStickyBar(ref, edge, active)
  return <div ref={ref} style={offset ? { [edge]: offset } : undefined} />
}

const root = () => document.documentElement

describe('a barra presa', () => {
  it('cobre a altura dela mais a distância à borda onde gruda (a área segura)', () => {
    height = 64
    fakeHeight()
    const bar = document.createElement('div')
    bar.style.top = '24px'
    bar.style.bottom = '10px'
    document.body.append(bar)
    expect(stickyCover(bar)).toBe(88)
    expect(stickyCover(bar, 'bottom')).toBe(74)
    expect(stickyCover(null)).toBe(0)
    bar.remove()
  })

  it('o scroll-padding da borda dela é a medida com a folga, e a variável diz a medida; ao sair, os dois voltam', () => {
    height = 63.2
    fakeHeight()
    const { unmount } = render(
      <>
        <Bar edge="top" />
        <Bar edge="bottom" offset="12px" />
      </>,
    )
    expect(root().style.scrollPaddingTop).toBe(`${64 + STICKY_GAP}px`)
    expect(root().style.getPropertyValue('--shell-top')).toBe('64px')
    expect(root().style.scrollPaddingBottom).toBe(`${76 + STICKY_GAP}px`)
    expect(root().style.getPropertyValue('--shell-bottom')).toBe('76px')
    unmount()
    expect(root().style.scrollPaddingTop).toBe('')
    expect(root().style.scrollPaddingBottom).toBe('')
    expect(root().style.getPropertyValue('--shell-top')).toBe('')
  })

  it('acompanha a barra que muda de altura', () => {
    let notify = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    height = 56
    fakeHeight()
    render(<Bar edge="top" />)
    expect(root().style.scrollPaddingTop).toBe('64px')
    height = 120
    act(() => notify())
    expect(root().style.scrollPaddingTop).toBe('128px')
  })

  it('desligada, não mexe na página', () => {
    height = 64
    fakeHeight()
    render(<Bar edge="top" active={false} />)
    expect(root().style.scrollPaddingTop).toBe('')
  })
})
