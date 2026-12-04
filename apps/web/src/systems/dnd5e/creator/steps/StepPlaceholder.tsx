import { CREATOR_STEP_LABELS, type CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { Callout } from '../../../../core/ui/content/Callout'
import { Card } from '../../../../core/ui/content/Card'
import { StepIntro } from '../../../../core/ui/creator/StepIntro'

/** O que o corpo de toda etapa recebe da casca. */
export type StepBodyProps = {
  /** A Ajuda do topo: ligada, a etapa mostra a sugestão, com a conta. */
  help: boolean
}

/**
 * A etapa que ainda não tem tela no criador novo (o redesenho Grimório, C4): o nome, o que falta
 * nela e, com a Ajuda ligada, onde a sugestão vai entrar. Some quando a última etapa ganhar a dela.
 */
export function StepPlaceholder({ step, pending, help }: StepBodyProps & { step: CreatorStep; pending: readonly string[] }) {
  return (
    <>
      <StepIntro title={CREATOR_STEP_LABELS[step]} lead="Esta etapa ainda não tem tela no criador novo." />
      {help && <Callout tone="help" title="Ajuda ligada." text="A sugestão desta etapa, com a conta, entra com a tela dela." />}
      {pending.length > 0 && (
        // O "Resolver agora" da folha "Falta nesta etapa" traz o foco para cá.
        <Card data-pending-target="" tabIndex={-1} className="grid gap-1.5">
          <p className="text-small font-semibold text-ink">O que falta nesta etapa</p>
          <ul className="grid list-disc gap-1 pl-5 text-small text-ink-muted">
            {pending.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}
