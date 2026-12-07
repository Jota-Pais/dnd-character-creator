import { countLabel } from '@rpg/rules/core/utils/text'
import type { SearchTexts } from '../../../../../core/ui/creator/SearchPicker'

function found(count: number): string {
  return count === 0 ? 'Nenhum poder encontrado.' : `${countLabel(count, 'poder encontrado', 'poderes encontrados')}.`
}

function more(by: string) {
  return (count: number) => `Mais ${countLabel(count, 'poder', 'poderes')}: busque ${by}.`
}

/** A busca dos poderes de classe (os espaços de poder e a Versatilidade). */
export const CLASS_POWER_SEARCH: SearchTexts = {
  label: 'Buscar poder',
  hint: 'Pelo nome ou por uma palavra do texto ("dano", "ritual").',
  found,
  more: more('pelo nome ou por uma palavra do texto'),
}

/** A busca dos poderes paranormais: também pelo elemento. */
export const PARANORMAL_POWER_SEARCH: SearchTexts = {
  label: 'Buscar poder paranormal',
  hint: 'Pelo nome, pelo elemento ("Sangue") ou por uma palavra do texto.',
  found,
  more: more('pelo nome, pelo elemento ou por uma palavra do texto'),
}

/** A busca do poder de outra classe que a Expansão de Conhecimento ensina: também pela classe. */
export const EXPANSION_SEARCH: SearchTexts = {
  label: 'Buscar poder de outra classe',
  hint: 'Pelo nome, pela classe ("Especialista") ou por uma palavra do texto.',
  found,
  more: more('pelo nome, pela classe ou por uma palavra do texto'),
}
