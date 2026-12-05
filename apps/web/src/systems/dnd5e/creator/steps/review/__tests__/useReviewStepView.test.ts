import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { getReviewStepView, type ReviewSectionView } from '../useReviewStepView'
import { KRUSK_3, THALINDRA, added } from './reviewDrafts'

const section = (sections: ReviewSectionView[], step: string) => {
  const found = sections.find(item => item.step === step)
  if (!found) throw new Error(`sem a seção ${step}`)
  return found
}

describe('a vista da Revisão', () => {
  it('a ficha completa: nada falta, os números em grade e uma seção por etapa que aparece', () => {
    const view = getReviewStepView(structuredClone(COMPLETE_DRAFT), false)
    expect(view.pending).toEqual([])
    expect(view.help).toBeNull()
    // Bárbaro meio-orc no 1º: PV 12 + 2 (CON 14, com o +1 da raça); CA 10 + 2 (DES) + 2 (CON) da Defesa
    // sem Armadura; iniciativa pela DES; deslocamento de 9 m da raça.
    expect(view.numbers).toEqual({
      name: 'Krusk',
      unnamed: false,
      line: 'Meio-Orc · Bárbaro · nível 1',
      stats: [
        { label: 'PV', value: '14' },
        { label: 'CA', value: '14' },
        { label: 'Iniciativa', value: '+2' },
        { label: 'Desloc.', value: '9 m' },
      ],
      incomplete: false,
      hpAnnouncement: 'PV 14',
      hp: null,
    })
    // Sem magia, a seção Magias não aparece, como a etapa.
    expect(view.sections.map(item => item.step)).toEqual(['name', 'class', 'race', 'background', 'abilities', 'proficiencies', 'equipment'])
    expect(view.sections.every(item => !item.pending && item.missing === null)).toBe(true)
    expect(section(view.sections, 'name').summary).toEqual(['Krusk · nível 1'])
    expect(section(view.sections, 'race').summary).toEqual(['Meio-Orc'])
    expect(section(view.sections, 'background').summary).toEqual(['Marinheiro'])
    expect(section(view.sections, 'abilities').summary).toEqual(['Arranjo padrão. Finais: FOR 17 · DES 14 · CON 14 · INT 12 · SAB 10 · CAR 8'])
    expect(section(view.sections, 'proficiencies')).toMatchObject({
      summary: [
        'Perícias: Adestrar Animais, Atletismo, Intimidação, Percepção e Sobrevivência',
        'Ferramentas: Ferramentas de Navegação e Veículos Aquáticos',
        'Idiomas: Comum e Orc',
      ],
      more: [],
    })
    expect(section(view.sections, 'equipment').summary).toEqual([
      'Do antecedente: Pino de Amarração, Corda de Seda (15m), Amuleto de Sorte e Roupas Comuns',
      'Dinheiro: 60 po (riqueza 50 po + 10 po do antecedente)',
    ])
  })

  it('a ficha em branco: tudo falta, os números ficam em "—" e cada seção diz o que falta', () => {
    const view = getReviewStepView(structuredClone(EMPTY_DRAFT), false)
    expect(view.pending.map(item => item.step)).toEqual(['name', 'class', 'race', 'background', 'abilities', 'equipment'])
    expect(view.pending[0]).toEqual({ step: 'name', stepName: 'Nome e nível', text: 'dar um nome ao personagem' })
    expect(view.numbers).toMatchObject({ name: 'Sem nome ainda', unnamed: true, line: 'Nível 1', incomplete: true, hpAnnouncement: '' })
    expect(view.numbers.stats.every(stat => stat.value === null)).toBe(true)
    expect(section(view.sections, 'name')).toMatchObject({ summary: ['Nível 1'], missing: 'Falta: dar um nome ao personagem.', pending: true })
    expect(section(view.sections, 'class')).toMatchObject({ summary: [], missing: 'Falta: escolher a classe.', pending: true })
    // Sem classe, raça e antecedente, não há perícia a escolher: nada falta, e nada foi escolhido.
    expect(section(view.sections, 'proficiencies')).toMatchObject({ summary: ['Nada escolhido ainda.'], missing: null, pending: false })
  })

  it('cada número espera só o que ele usa: sem a subclasse do 3º nível, a iniciativa já sai', () => {
    const view = getReviewStepView({ ...structuredClone(KRUSK_3), classChoices: structuredClone(COMPLETE_DRAFT.classChoices) }, false)
    expect(view.pending).toEqual([{ step: 'class', stepName: 'Classe', text: 'escolher o Caminho Primordial do Bárbaro (ganho no 3º nível)' }])
    expect(view.numbers.stats).toEqual([
      { label: 'PV', value: null },
      { label: 'CA', value: null },
      { label: 'Iniciativa', value: '+2' },
      { label: 'Desloc.', value: null },
    ])
    expect(view.numbers.incomplete).toBe(true)
  })

  it('o que falta na própria Revisão vem primeiro e se resolve na Classe, onde se mexe na multiclasse', () => {
    const view = getReviewStepView({
      ...structuredClone(COMPLETE_DRAFT),
      abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 8, WIS: 10, CHA: 12 },
      additionalClasses: [added('wizard', 1)],
      multiclass: true,
      level: 2,
    }, false)
    expect(view.pending[0]).toMatchObject({ step: 'class', stepName: 'Classe' })
    expect(view.pending[0].text).toMatch(/^ajustar os atributos ou as classes: Mago exige INT 13 para multiclassar/)
    expect(view.pending.slice(1).every(item => item.step === 'spells')).toBe(true)
    expect(section(view.sections, 'class').missing).toMatch(/^Falta: ajustar os atributos ou as classes: Mago exige INT 13/)
  })

  it('a seção longa vem fechada, com a linha curta e o "ver mais"; os avisos que não travam ficam na seção dona', () => {
    const view = getReviewStepView(structuredClone(THALINDRA), false)
    expect(view.pending).toEqual([])
    // A cota de malha: CA 16 sem a DES, e −3 m de deslocamento com FOR 8, abaixo da FOR 13 dela.
    expect(view.numbers.stats).toEqual([
      { label: 'PV', value: '7' },
      { label: 'CA', value: '16' },
      { label: 'Iniciativa', value: '+3' },
      { label: 'Desloc.', value: '6 m' },
    ])
    expect(section(view.sections, 'spells')).toMatchObject({
      summary: ['Mago: 3 truques e 6 magias. Alto Elfo: 1 truque'],
      more: [
        'Truques de Mago: Mãos Mágicas, Raio de Fogo e Luz',
        'Magias de Mago: Escudo Arcano, Mísseis Mágicos, Sono, Detectar Magia, Armadura Arcana e Queda Suave',
        'Truque de Alto Elfo: Mãos Mágicas',
      ],
      moreLabel: 'Ver as magias',
      notes: ['Mãos Mágicas aparece em Mago e Alto Elfo (raça). Repetir não é proibido, mas gasta uma escolha à toa — provavelmente foi engano: troque uma delas.'],
      pending: false,
    })
    const equipment = section(view.sections, 'equipment')
    expect(equipment).toMatchObject({ summary: ['6 itens e 35 po'], moreLabel: 'Ver o equipamento', pending: false })
    expect(equipment.more).toEqual([
      'Compras: Cota de Malha',
      'Do antecedente: Tinta (Frasco de 30ml), Pena, Faca Pequena, Carta de um Colega e Roupas Comuns',
      'Dinheiro: 35 po (riqueza 100 po − 75 po em compras + 10 po do antecedente)',
    ])
    expect(equipment.notes).toEqual([expect.stringMatching(/^Usando Cota de Malha sem proficiência, .* não pode conjurar magias \(pág\. 144\)\.$/)])
  })

  it('os pontos de vida acima do 1º nível: pelos dados, com as rolagens; a que falta vale a média', () => {
    const view = getReviewStepView(structuredClone(KRUSK_3), false)
    expect(view.pending).toEqual([])
    // 14 no 1º; 3 + 2 no 2º; o 3º sem rolagem vale a média do d12 (7) + 2.
    expect(view.numbers.stats[0]).toEqual({ label: 'PV', value: '28' })
    expect(view.numbers.hp).toEqual({ method: 'roll', levels: [2, 3], rolls: 'Rolagens do d12: 3 e —', rolled: true, otherClasses: null })
    expect(view.numbers.hpAnnouncement).toBe('Rolagens do d12: 3 e —. PV 28')

    const average = getReviewStepView({ ...structuredClone(KRUSK_3), hpMethod: 'average', hpRolls: [] }, false)
    expect(average.numbers.stats[0]).toEqual({ label: 'PV', value: '32' })
    expect(average.numbers.hp).toEqual({ method: 'average', levels: [2, 3], rolls: null, rolled: false, otherClasses: null })
    expect(average.numbers.hpAnnouncement).toBe('PV 32')
  })

  it('na multiclasse pelos dados, os níveis das outras classes ficam na média, e a Revisão diz isso', () => {
    const view = getReviewStepView({
      ...structuredClone(KRUSK_3),
      abilityScores: { STR: 15, DEX: 13, CON: 14, INT: 13, WIS: 10, CHA: 8 },
      additionalClasses: [added('wizard', 1)],
      multiclass: true,
    }, false)
    expect(view.numbers.hp).toMatchObject({ levels: [2], otherClasses: 'Os níveis de Mago ficam na média: o app rola só os da classe inicial.' })
  })

  it('a Ajuda abre as contas: a CA com de onde vem e, acima do 1º nível, a regra dos pontos de vida', () => {
    expect(getReviewStepView(structuredClone(COMPLETE_DRAFT), true).help).toEqual([
      'CA 14 = 10 (Defesa sem Armadura) + 2 (DES) + 2 (CON). O quão difícil é te acertar; o ataque precisa igualar ou superar esse número.',
    ])
    expect(getReviewStepView(structuredClone(KRUSK_3), true).help?.[1]).toBe(
      'A cada nível de Bárbaro depois do 1º, role 1d12 ou use 7, o valor fixo da classe (a média do dado, arredondada para cima); ' +
        'os dois somam o modificador de Constituição (p. 15).',
    )
    expect(getReviewStepView(structuredClone(EMPTY_DRAFT), true).help).toEqual(['Com os números completos, a Ajuda mostra a conta da CA aqui.'])
  })
})
