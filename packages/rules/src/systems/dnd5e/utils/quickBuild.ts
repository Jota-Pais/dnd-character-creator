import quickBuildData from '../data/quick-build.json'
import type { QuickBuild, QuickBuildAbility } from '../types/quickBuild'

/**
 * A Construção Rápida das 12 classes (PHB p. 11 e a seção de cada uma no cap. 3), na ordem do
 * livro. É o que a Ajuda do criador sugere: o atributo maior e o segundo, o antecedente e as magias
 * iniciais. Onde o livro não sugere nada, a Ajuda também não.
 */
export const QUICK_BUILDS: readonly QuickBuild[] = quickBuildData as QuickBuild[]

const BY_CLASS = new Map(QUICK_BUILDS.map(q => [q.classId, q]))

/** A Construção Rápida da classe; toda classe do livro tem uma. */
export function getQuickBuild(classId: string): QuickBuild | undefined {
  return BY_CLASS.get(classId)
}

/**
 * As opções que valem para a ficha, no maior valor ou no segundo. Sem a subclasse escolhida (antes
 * do nível dela), valem todas, cada uma com a condição do livro: no 1º nível, quem "planeja adotar"
 * o Cavaleiro Arcano ainda não o escolheu. Com a subclasse escolhida, a opção que o livro liga a ela
 * é a sugestão; sem uma ligada a ela, saem as que são de outra subclasse.
 */
export function getQuickBuildOptions(
  quickBuild: QuickBuild,
  rank: 'highest' | 'second',
  subclassId: string | null,
): QuickBuildAbility[] {
  const options = quickBuild[rank]
  if (!subclassId) return options
  const forSubclass = options.filter(o => o.subclass === subclassId)
  return forSubclass.length > 0 ? forSubclass : options.filter(o => !o.subclass)
}
