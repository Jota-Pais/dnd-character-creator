import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { MarkIcon } from '../MarkIcon'
import { D20Icon } from '../D20Icon'
import { SigilIcon } from '../SigilIcon'
import { SealIcon } from '../SealIcon'

afterEach(() => {
  cleanup()
})

/** [nome, ícone, lado padrão em px] */
const ICONS = [
  ['MarkIcon', MarkIcon, 28],
  ['D20Icon', D20Icon, 22],
  ['SigilIcon', SigilIcon, 22],
  ['SealIcon', SealIcon, 132],
] as const

describe('ícones nossos (core/ui/icons)', () => {
  it.each(ICONS)('%s sem nome é decorativo: sai da árvore de acessibilidade', async (_, Icon, size) => {
    const { container } = render(<p>Borin <Icon /></p>)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('width', String(size))
    expect(svg).toHaveAttribute('height', String(size))
    // A cor vem do texto em volta (text-accent, text-ordem), como nos ícones do Lucide.
    expect(svg).toHaveAttribute('stroke', 'currentColor')
    expect(screen.queryByRole('img')).toBeNull()
    expect(await axeViolations(container)).toEqual([])
  })

  it.each(ICONS)('%s com nome é uma imagem com esse nome', async (_, Icon) => {
    const { container } = render(<Icon label="D&D 5e" size={36} />)
    const img = screen.getByRole('img', { name: 'D&D 5e' })
    expect(img).not.toHaveAttribute('aria-hidden')
    expect(img).toHaveAttribute('width', '36')
    expect(await axeViolations(container)).toEqual([])
  })

  // Os casos acima esperam nenhuma violação: este confere que o axe acusa de verdade.
  it('o axe acusa a imagem sem nome', async () => {
    const { container } = render(<svg role="img" width={22} height={22} />)
    expect((await axeViolations(container)).join('\n')).toMatch(/^svg-img-alt:/)
  })

  it('o selo tapa o pontilhado com a cor do fundo, e o pontilhado tem as pontas retas', () => {
    const { container } = render(<SealIcon />)
    expect(container.querySelector('path[fill="var(--color-canvas)"]')).not.toBeNull()
    expect(container.querySelector('circle[stroke-dasharray]')).toHaveAttribute('stroke-linecap', 'butt')
  })
})
