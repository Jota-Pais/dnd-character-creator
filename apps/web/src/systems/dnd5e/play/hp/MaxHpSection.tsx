import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { adjustMaxHp, formatHpAdjustment } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { Section } from '../../../../core/ui/content/Section'
import { NumberField } from '../../../../core/ui/fields/NumberField'
import { useDisclosure } from '../../../../core/ui/navigation/useDisclosure'
import { parseAmount } from './damageForm'
import type { PlayView } from '../usePlayView'

/**
 * O ajuste temporário do PV máximo, num bloco à parte da folha: o "Ajustar" abre o campo. Aumentar
 * sobe o máximo e o atual juntos (a magia Ajuda); diminuir só corta o que passar do máximo. O
 * descanso longo zera, e "Encerrar o ajuste" o desfaz quando o efeito acaba antes. Cada mudança é um
 * passo do desfazer, e nenhuma fecha a folha: o ajuste é uma correção, não o dano nem a cura.
 */
export function MaxHpSection({ view }: { view: PlayView }) {
  const { state, run } = view
  const disclosure = useDisclosure()
  const [text, setText] = useState('')
  const toggleRef = useRef<HTMLButtonElement>(null)
  const amount = parseAmount(text)
  const adjustment = state.maxHpAdjustment

  // Aplicar fecha o campo, e "Encerrar o ajuste" some com o ajuste: o foco, que estava num deles,
  // vai ao "Ajustar", que fica (flushSync: a tela já sem eles).
  function apply(sign: 1 | -1) {
    if (amount === null || amount === 0) return
    const result = flushSync(() => run((st, sh) => adjustMaxHp(st, sh, sign * amount)))
    // Recusado (o aviso diz por quê): o campo fica aberto com o valor, e o foco onde estava.
    if (!result || result.state === state) return
    flushSync(() => {
      setText('')
      disclosure.setOpen(false)
    })
    toggleRef.current?.focus()
  }

  function end() {
    const result = flushSync(() => run((st, sh) => adjustMaxHp(st, sh, -st.maxHpAdjustment)))
    if (result && result.state !== state) toggleRef.current?.focus()
  }

  return (
    <Section
      title="PV máximo"
      level={3}
      action={
        <LinkButton ref={toggleRef} {...disclosure.button}>
          Ajustar <span className="sr-only">o PV máximo</span>
        </LinkButton>
      }
    >
      {adjustment !== 0 && (
        <div className="flex flex-wrap items-center gap-x-3">
          <p className="text-small text-ink">Máximo {formatHpAdjustment(adjustment)} até o descanso longo.</p>
          <LinkButton onClick={end}>Encerrar o ajuste</LinkButton>
        </div>
      )}
      {/* Fechado, o painel fica na página, vazio, para o `aria-controls` do "Ajustar" apontar para ele. */}
      <div {...disclosure.panel}>
        {disclosure.open && (
          <div className="grid gap-3">
            <NumberField
              label="Quanto muda o PV máximo"
              placeholder="0"
              value={text}
              onValueChange={setText}
              hint="Um efeito que muda o seu PV máximo por um tempo, como a magia Ajuda (+5 no máximo e no atual, pág. 215). Aumentar sobe os dois; diminuir só corta o que passar do máximo. O descanso longo zera."
            />
            <div className="grid grid-cols-2 gap-2">
              <Button disabled={!amount} onClick={() => apply(1)}>Aumentar</Button>
              <Button disabled={!amount} onClick={() => apply(-1)}>Diminuir</Button>
            </div>
          </div>
        )}
      </div>
    </Section>
  )
}
