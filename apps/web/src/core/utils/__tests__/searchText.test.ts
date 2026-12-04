import { describe, it, expect } from 'vitest'
import { foldForSearch, matchesSearch } from '../searchText'

describe('a busca de texto', () => {
  it('tira o acento e a maiúscula, e o "º" vira "o"', () => {
    expect(foldForSearch('Ação Bônus')).toBe('acao bonus')
    expect(foldForSearch('2º nível')).toBe('2o nivel')
  })

  it('acha com todas as palavras, em qualquer ordem e sem acento; a vazia acha tudo', () => {
    expect(matchesSearch('Bola de Fogo', 'bola fogo')).toBe(true)
    expect(matchesSearch('Bola de Fogo', 'fogo bola')).toBe(true)
    expect(matchesSearch('Acalmar Emoções 2º nível · encantamento · Bardo e Clérigo', 'emocoes bardo')).toBe(true)
    expect(matchesSearch('Bola de Fogo', 'bola gelo')).toBe(false)
    expect(matchesSearch('Bola de Fogo', '   ')).toBe(true)
  })

  it('acha o nível digitado com o "º" ou com o "o" do teclado do celular', () => {
    const line = 'Acalmar Emoções 2º nível · encantamento · Bardo e Clérigo'
    expect(matchesSearch(line, '2º nível')).toBe(true)
    expect(matchesSearch(line, '2o nivel')).toBe(true)
    expect(matchesSearch(line, '3º nível')).toBe(false)
  })
})
