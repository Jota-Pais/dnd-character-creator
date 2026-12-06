import { SearchPicker, type DistributiveOmit, type SearchPickerProps, type SearchTexts } from '../../../../../core/ui/creator/SearchPicker'

/** Quantas aparecem além das marcadas: a lista inteira são até as 361 magias do jogo. */
export const SHOWN_SPELLS = 20

const SPELL_TEXTS: SearchTexts = {
  label: 'Buscar magia',
  hint: 'Pelo nome, pelo nível ("2º nível") ou pela classe ("Bardo").',
  found: count => (count === 0 ? 'Nenhuma magia encontrada.' : count === 1 ? '1 magia encontrada.' : `${count} magias encontradas.`),
  more: count => `${count === 1 ? 'Mais 1 magia' : `Mais ${count} magias`}: busque pelo nome, pelo nível ou pela classe.`,
}

export type SpellPickerProps = DistributiveOmit<SearchPickerProps, 'texts' | 'limit' | 'toItems'>

/**
 * A escolha entre muitas magias (os Segredos Mágicos, os truques do Livro das Sombras): a lista longa
 * com a busca (`SearchPicker`), até `SHOWN_SPELLS` além das marcadas.
 */
export function SpellPicker(props: SpellPickerProps) {
  return <SearchPicker {...props} texts={SPELL_TEXTS} limit={SHOWN_SPELLS} />
}
