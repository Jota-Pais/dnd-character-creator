import { describe, it, expect } from 'vitest'
import { RITUALS, getRitualById } from '../ritualUtils'
import { splitRitualDescription, type RitualTextPart } from '../ritualText'

const labels = (id: string) => splitRitualDescription(getRitualById(id)!.description).map(part => part.label)
const textOf = (parts: readonly RitualTextPart[]) => parts.map(part => `${part.label ?? ''}${part.text}`).join('')
const withoutSpaces = (text: string) => text.replace(/\s/gu, '')

describe('splitRitualDescription: o texto do ritual em parágrafos, como no livro', () => {
  it('não muda nenhuma palavra: juntas, as partes dão o texto de antes, em todos os rituais', () => {
    expect(RITUALS.length).toBeGreaterThan(80)
    for (const ritual of RITUALS) {
      const parts = splitRitualDescription(ritual.description)
      expect(withoutSpaces(textOf(parts)), ritual.id).toBe(withoutSpaces(ritual.description))
      for (const part of parts) {
        expect(part.text, `${ritual.id}: ${part.label}`).toBe(part.text.trim())
        expect(part.text.length, `${ritual.id}: ${part.label}`).toBeGreaterThan(0)
      }
    }
  })

  it('o Discente e o Verdadeiro viram parágrafos próprios, com o rótulo como está no texto', () => {
    expect(splitRitualDescription('Efeito. Discente (+2 PE): mais. Verdadeiro (+5 PE): muito.')).toEqual([
      { label: null, text: 'Efeito.' },
      { label: 'Discente (+2 PE):', text: 'mais.' },
      { label: 'Verdadeiro (+5 PE):', text: 'muito.' },
    ])
    // As grafias da digitalização (o espaço depois do "+", sem o espaço antes do parêntese ou depois dos
    // dois-pontos) ficam com o rótulo como está no texto. Os dados já seguem o livro, "Verdadeiro (+N PE):"
    // (M28 da sexta auditoria), então elas entram aqui só como texto.
    expect(splitRitualDescription('Efeito. Discente (+ 3 PE):mais. Verdadeiro(+6 PE): muito.')).toEqual([
      { label: null, text: 'Efeito.' },
      { label: 'Discente (+ 3 PE):', text: 'mais.' },
      { label: 'Verdadeiro(+6 PE):', text: 'muito.' },
    ])
    const convocation = splitRitualDescription(getRitualById('convocacao-instantanea')!.description).at(-1)!
    expect(convocation).toMatchObject({ label: 'Verdadeiro (+9 PE):' })
    expect(convocation.text).toMatch(/^muda o alvo/u)
  })

  it('cada versão aparece uma vez, o Discente antes do Verdadeiro', () => {
    let versions = 0
    for (const ritual of RITUALS) {
      const found = splitRitualDescription(ritual.description)
        .map(part => part.label?.replace(/ ?\(.*$/u, ''))
        .filter(label => label === 'Discente' || label === 'Verdadeiro')
      versions += found.length
      expect(found, ritual.id).toEqual([...new Set(found)].sort())
    }
    // Todo "Discente (" e "Verdadeiro (" do texto vira parágrafo.
    const inText = RITUALS.reduce((sum, ritual) => sum + (ritual.description.match(/(?:Discente|Verdadeiro) ?\(/gu) ?? []).length, 0)
    expect(versions).toBe(inText)
  })

  it('as opções do efeito viram parágrafos só quando o ritual manda escolher entre duas ou mais', () => {
    expect(labels('perturbacao')).toEqual([null, 'Fuja:', 'Largue:', 'Pare:', 'Sente-se:', 'Venha:', 'Discente (+2 PE):', 'Verdadeiro (+5 PE):'])
    expect(labels('invadir-mente')).toEqual([null, 'Rajada Mental:', 'Ligação Telepática:', 'Discente (+3 PE):', 'Verdadeiro (+7 PE):'])
    const withOptions = RITUALS.filter(ritual => splitRitualDescription(ritual.description).some(part => part.label && !/^(?:Discente|Verdadeiro)/u.test(part.label)))
    expect(withOptions.map(ritual => ritual.id).sort()).toEqual([
      'chamas-do-caos', 'invadir-mente', 'perturbacao', 'polarizacao-caotica', 'sopro-do-caos', 'transfigurar-agua', 'transfigurar-terra',
    ])
    // Um rótulo sozinho fica no texto: pode ser só uma frase com dois-pontos.
    expect(splitRitualDescription('O alvo some. Nota: volta depois.')).toEqual([{ label: null, text: 'O alvo some. Nota: volta depois.' }])
  })
})
