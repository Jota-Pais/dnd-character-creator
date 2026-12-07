import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { FinalCell, TableHead } from '../scoreTable'

afterEach(() => {
  cleanup()
})

function Table({ finalColumn }: { finalColumn?: boolean }) {
  return (
    <div className="grid grid-cols-2">
      <TableHead labels={['Atributo', 'Final']} finalColumn={finalColumn} />
      <p>Força</p>
      <FinalCell id="forca-final" text="17 (+3)" />
    </div>
  )
}

describe('a tabela de atributos', () => {
  it('o cabeçalho é só para a vista, e a célula diz "final" antes do valor, sem colar nele', () => {
    const { container } = render(<Table />)
    expect(screen.getByText('Atributo')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Final')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('#forca-final')).toHaveTextContent(/^final 17 \(\+3\)$/)
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<Table finalColumn={false} />)
    expect(await axeViolations(container)).toEqual([])
  })
})
