import { describe, it, expect } from 'vitest'
import { contrastRatio, formatRatio, isOpaqueHex, mixOver } from '../contrast'

describe('contraste da WCAG', () => {
  it('preto sobre branco dá 21:1, cor igual dá 1:1, e a ordem não importa', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrastRatio('#111315', '#111315')).toBe(1)
    expect(contrastRatio('#FFFFFF', '#000000')).toBe(contrastRatio('#000000', '#FFFFFF'))
  })

  it('o cinza #767676 sobre branco fica no limite do texto, 4,54:1', () => {
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2)
  })

  it('a cor a 12% sobre o fundo é a mistura de cada canal', () => {
    expect(mixOver('#FFFFFF', '#000000', 0.12)).toBe('#1F1F1F')
    expect(mixOver('#E4AF4D', '#191B1D', 0)).toBe('#191B1D')
    expect(mixOver('#E4AF4D', '#191B1D', 1)).toBe('#E4AF4D')
  })

  it('só lê hex opaco de seis dígitos, e escreve a razão como o DESIGN.md', () => {
    expect(isOpaqueHex('#111315')).toBe(true)
    expect(isOpaqueHex('#fff')).toBe(false)
    expect(isOpaqueHex('color-mix(in srgb, #E4AF4D 12%, transparent)')).toBe(false)
    expect(formatRatio(15.612)).toBe('15,6:1')
    expect(formatRatio(3)).toBe('3,0:1')
  })
})
