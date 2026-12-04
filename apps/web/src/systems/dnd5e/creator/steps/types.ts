/** O que o corpo de toda etapa recebe da casca do criador. */
export type StepBodyProps = {
  /** A Ajuda do topo: ligada, a etapa mostra a sugestão, com a conta. */
  help: boolean
  /** O botão de ouro do rodapé ("Continuar"), para o Enter de um campo, como o do nome. */
  onContinue: () => void
  /**
   * O que falta na etapa, item a item: com algo nela, a etapa marca o primeiro item que falta
   * (`data-pending-target`) para o "Resolver agora" da folha "Falta nesta etapa".
   */
  pending: readonly string[]
}
