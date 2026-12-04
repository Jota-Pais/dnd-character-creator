/** Uma opção de uma escolha da etapa, pronta para o `ChoiceGroup` (por `toChoiceItems`). */
export interface StepOption {
  value: string
  name: string
  /** O que a opção é, embaixo do nome. É também o que a busca da lista longa procura, com o nome. */
  line?: string
  /** O que vem depois da linha: o que a subclasse dá logo de cara, o pré-requisito que o app não confere. */
  note?: string
  checked: boolean
  /** Bloqueada (outra escolha já a tem, falta o pré-requisito), com o motivo em `reason`. */
  disabled?: boolean
  /** O motivo do bloqueio, ou o aviso da marcada que não vale. */
  reason?: string
}
