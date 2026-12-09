import { Fragment, type ReactNode } from 'react'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Badge } from '../../../../core/ui/content/Badge'

/**
 * O modo da jogada ao lado do número, num selo: "vantagem" (em `success`) ou "desvantagem" (em
 * `warning`), como no protótipo. Quem deu o modo vai na sublinha da linha (`describeRollReasons`):
 * o selo é a marca que se vê de relance, e a cor nunca vem sozinha.
 */
export function ModeMark({ entry }: { entry: RollGuideEntry }) {
  if (entry.mode === 'advantage') return <Badge tone="success">vantagem</Badge>
  if (entry.mode === 'disadvantage') return <Badge tone="warning">desvantagem</Badge>
  return null
}

/** "falha automática" num selo, quando a jogada falha sem rolar (o TR de FOR e DES do Paralisado). */
export function AutoFailMark({ entry }: { entry: RollGuideEntry }) {
  if (entry.autoFail.length === 0) return null
  return <Badge tone="warning">falha automática</Badge>
}

/**
 * "+1d4" ao lado do número quando um efeito ligado soma um dado à jogada (a Bênção; "−1d4", a
 * Perdição): o número da linha é o modificador, e o dado a mais também se rola. Quem dá o dado vai
 * para o leitor de tela.
 */
export function ExtraDiceMark({ entry }: { entry: RollGuideEntry }) {
  if (!entry.extraDice?.length) return null
  return (
    <>
      {entry.extraDice.map((d, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="font-sans text-meta font-medium text-info tabular-nums lining-nums">
            {d.sign < 0 ? '−' : '+'}{d.count}d{d.sides}<span className="sr-only"> de {d.label}</span>
          </span>
        </Fragment>
      ))}
    </>
  )
}

/**
 * As marcas juntas, na ordem em que aparecem ao lado do número: o dado a mais, o modo e a falha. Um
 * espaço separa uma da outra no texto: na linha (flex, com gap) ele não aparece, mas o nome do botão
 * e o leitor de tela dizem "+1d4 de Bênção desvantagem", não "Bênçãodesvantagem".
 */
export function RollMarks({ entry }: { entry: RollGuideEntry }) {
  const marks: ReactNode[] = []
  if (entry.extraDice?.length) marks.push(<ExtraDiceMark key="dice" entry={entry} />)
  if (entry.mode === 'advantage' || entry.mode === 'disadvantage') marks.push(<ModeMark key="mode" entry={entry} />)
  if (entry.autoFail.length > 0) marks.push(<AutoFailMark key="fail" entry={entry} />)
  return (
    <>
      {marks.map((mark, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          {mark}
        </Fragment>
      ))}
    </>
  )
}
