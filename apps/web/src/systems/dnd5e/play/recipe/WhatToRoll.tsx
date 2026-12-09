import type { ReactNode, Ref } from 'react'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Callout } from '../../../../core/ui/content/Callout'
import { GainList } from '../../../../core/ui/content/GainList'
import { Section } from '../../../../core/ui/content/Section'
import { cx } from '../../../../core/ui/cx'
import { describeModeNotice, distinctLabels, reasonLabels, type RecipeLink, type ShownRoll } from './recipeFormat'

/** O aviso do modo: a desvantagem em `warning`, como no protótipo; a vantagem e o empate, em texto. */
function ModeNotice({ entry }: { entry: RollGuideEntry }) {
  const notice = describeModeNotice(entry)
  if (!notice) return null
  if (notice.mode === 'disadvantage') return <Callout title={notice.title} text={notice.text} />
  return (
    <p className="text-small text-ink-muted">
      <strong className={cx('font-semibold', notice.mode === 'advantage' ? 'text-success' : 'text-ink')}>{notice.title}</strong>
      {notice.text && <> {notice.text}</>}
    </p>
  )
}

/** O dano do ataque, no "O que rolar": a fórmula de cada empunhadura e, embaixo, a do crítico. */
function DamageRows({ links }: { links: readonly RecipeLink[] }) {
  const labels = distinctLabels(links.map(l => l.label))
  return (
    <GainList
      items={links.map((link, i) => ({
        label: labels[i],
        value: (
          <>
            <span className="tabular-nums lining-nums">{link.entry.formula}</span>
            {link.entry.crit && (
              <span className="block text-meta text-ink-muted tabular-nums lining-nums">crítico: {link.entry.crit.formula}</span>
            )}
          </>
        ),
      }))}
    />
  )
}

/**
 * "O que rolar", o primeiro bloco da receita (o `attack` do `vLayer` no protótipo): a fórmula em
 * destaque, o aviso do modo quando ele não é o normal ("Caído: desvantagem. Role 2d20 e use o menor."),
 * a falha automática, a CD, o dano do ataque com o do crítico (ou, na jogada de dano, o crítico dela)
 * e as linhas condicionais, que nunca entram no número.
 *
 * A fórmula recebe o foco pelo código (`formulaRef`): ela é o título do conteúdo, para onde ele vai
 * quando o controle tocado some (o "Não foi crítico").
 */
export function WhatToRoll({ entry, shown, critMode, links, formulaRef, children }: {
  /** A jogada com a mesa e a Inspiração já somadas ao modo. */
  entry: RollGuideEntry
  shown: ShownRoll
  critMode: boolean
  /** O dano do ataque (a folha do ataque leva a ele, no fim). */
  links: readonly RecipeLink[]
  formulaRef: Ref<HTMLParagraphElement>
  /** O que vem logo depois da fórmula: a caixa do crítico. */
  children?: ReactNode
}) {
  return (
    <Section title="O que rolar" level={3}>
      <p
        ref={formulaRef}
        tabIndex={-1}
        data-testid="recipe-formula"
        className="text-stat font-semibold text-ink tabular-nums lining-nums"
      >
        {shown.formula}
      </p>
      {children}
      <ModeNotice entry={entry} />
      {entry.autoFail.length > 0 && <Callout title={`Falha automática (${reasonLabels(entry.autoFail)}).`} />}
      {entry.dc !== undefined && (
        <p className="text-body text-ink">CD {entry.dc}: o total precisa ser {entry.dc} ou mais.</p>
      )}
      {links.length > 0 && <DamageRows links={links} />}
      {entry.crit && !critMode && (
        <p className="text-small text-ink-muted">
          Acerto crítico: <span className="text-ink tabular-nums lining-nums">{entry.crit.formula}</span> (só os dados dobram).
        </p>
      )}
      {entry.notes.length > 0 && (
        <ul className="grid list-disc gap-1 pl-5 text-small text-ink-muted">
          {entry.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </Section>
  )
}
