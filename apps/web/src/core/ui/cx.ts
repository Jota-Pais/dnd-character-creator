/**
 * Junta as classes que valem: a base do componente, a da variante e a de layout de quem o usa
 * (margem, largura, lugar na grade). O estado não passa por aqui: ele sai em ARIA ou em `data-*`, e
 * o estilo lê dali (`aria-checked:border-accent`), como pede o DESIGN.md.
 */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
