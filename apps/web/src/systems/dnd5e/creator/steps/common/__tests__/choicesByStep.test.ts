import { describe, it, expect } from 'vitest'
import { describeChoicesByStep } from '../choicesByStep'

describe('onde ficam as escolhas que uma opção abre', () => {
  it('na ordem do criador, com as da mesma etapa juntas e o "você escolhe" só na primeira', () => {
    expect(
      describeChoicesByStep([
        { step: 'equipment', words: ['o item'] },
        { step: 'proficiencies', words: ['a ferramenta'] },
        { step: 'abilities', words: ['os atributos do bônus'] },
        { step: 'proficiencies', words: ['o idioma'] },
      ]),
    ).toBe(
      'Na etapa Atributos, você escolhe os atributos do bônus. Na etapa Perícias e idiomas, a ferramenta e o idioma. Na etapa Equipamento, o item.',
    )
    expect(describeChoicesByStep([{ step: 'equipment', words: ['o item'] }])).toBe('Na etapa Equipamento, você escolhe o item.')
  })

  it('sem escolha, nada', () => {
    expect(describeChoicesByStep([])).toBeNull()
    expect(describeChoicesByStep([{ step: 'spells', words: [] }])).toBeNull()
  })
})
