/** O que o corpo de toda etapa recebe da casca do criador. */
export type StepBodyProps = {
  /** A Ajuda do topo: ligada, a etapa mostra a sugestão, com a conta. */
  help: boolean
  /** O botão de ouro do rodapé ("Continuar"), para o Enter de um campo, como o do nome. */
  onContinue: () => void
}
