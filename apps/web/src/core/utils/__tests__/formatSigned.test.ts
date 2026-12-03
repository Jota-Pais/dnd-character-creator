import { describe, it, expect } from 'vitest'
import { formatSigned } from '../formatSigned'

describe('formatSigned', () => {
  it('põe o mais no zero e no positivo, e o menos tipográfico no negativo', () => {
    expect(formatSigned(3)).toBe('+3')
    expect(formatSigned(0)).toBe('+0')
    expect(formatSigned(-0)).toBe('+0')
    expect(formatSigned(-2)).toBe('−2')
    expect(formatSigned(-12)).toBe('−12')
  })
})
