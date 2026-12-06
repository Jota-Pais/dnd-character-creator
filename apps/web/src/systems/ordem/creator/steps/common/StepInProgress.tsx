import { StepIntro } from '../../../../../core/ui/creator/StepIntro'

/**
 * O lugar de uma etapa que ainda não foi montada no criador novo (o redesenho Grimório, C5): só o
 * título. Sai quando a última etapa ficar pronta, antes da troca.
 */
export function StepInProgress({ title }: { title: string }) {
  return <StepIntro title={title} lead="Esta etapa ainda está sendo montada no criador novo." />
}
