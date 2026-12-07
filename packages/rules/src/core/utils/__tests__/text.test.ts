import { describe, it, expect } from 'vitest'
import { countLabel, joinPt, lowerFirst, pluralize } from '../text'

describe('textUtils', () => {
  it('singular só com exatamente 1', () => {
    expect(pluralize(1, 'disponível', 'disponíveis')).toBe('disponível')
    expect(pluralize(0, 'disponível', 'disponíveis')).toBe('disponíveis')
    expect(pluralize(2, 'disponível', 'disponíveis')).toBe('disponíveis')
  })

  it('número com a palavra concordando', () => {
    expect(countLabel(1, 'Dado de Vida', 'Dados de Vida')).toBe('1 Dado de Vida')
    expect(countLabel(3, 'espaço de Pacto', 'espaços de Pacto')).toBe('3 espaços de Pacto')
  })

  it('lista com vírgulas e o "e" antes do último', () => {
    expect(joinPt([])).toBe('')
    expect(joinPt(['fogo'])).toBe('fogo')
    expect(joinPt(['fogo', 'frio'])).toBe('fogo e frio')
    expect(joinPt(['concussão', 'cortante', 'perfurante'])).toBe('concussão, cortante e perfurante')
  })

  it('a lista com "ou" e com "nem"', () => {
    expect(joinPt(['Força'], 'ou')).toBe('Força')
    expect(joinPt(['Força', 'Destreza'], 'ou')).toBe('Força ou Destreza')
    expect(joinPt(['Força', 'Destreza', 'Constituição'], 'nem')).toBe('Força, Destreza nem Constituição')
  })

  it('a primeira letra em minúscula, para a frase entrar no meio de outra', () => {
    expect(lowerFirst('Escolha a classe.')).toBe('escolha a classe.')
    expect(lowerFirst('Ébano')).toBe('ébano')
    expect(lowerFirst('')).toBe('')
  })
})
