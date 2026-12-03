import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { ChangeAnnouncer } from '../ChangeAnnouncer'

afterEach(() => {
  cleanup()
})

describe('ChangeAnnouncer', () => {
  it('monta calado, numa região viva que já existe, e diz o texto quando ele muda', () => {
    const { container, rerender } = render(<ChangeAnnouncer text="Fúria: 3 de 3" />)
    const region = container.querySelector('[aria-live="polite"]')
    expect(region).toHaveAttribute('aria-atomic', 'true')
    expect(region).toBeEmptyDOMElement()

    rerender(<ChangeAnnouncer text="Fúria: 2 de 3" />)
    expect(region).toHaveTextContent('Fúria: 2 de 3')

    rerender(<ChangeAnnouncer text="Fúria: 2 de 3" />)
    expect(region).toHaveTextContent('Fúria: 2 de 3')
  })
})
