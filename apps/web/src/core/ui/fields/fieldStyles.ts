/**
 * A caixa dos campos de texto (DESIGN.md, Campos): fundo `sunken`, borda `line-strong` e texto de
 * 16 px, porque com menos o iPhone aumenta a tela ao tocar no campo. O erro pinta a borda de
 * `danger`, e o só leitura apaga o texto. O espaço interno e a altura ficam com cada campo, para
 * nenhuma classe brigar com outra.
 */
export const FIELD_BOX =
  'w-full rounded-control border border-line-strong bg-sunken font-sans text-body text-ink tabular-nums ' +
  'placeholder:text-ink-faint aria-invalid:border-danger read-only:text-ink-muted'

/** A de uma linha: 48 px de altura. */
export const INPUT_BOX = `${FIELD_BOX} min-h-12`
