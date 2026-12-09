import { Suspense, useLayoutEffect, useState, type ComponentType } from 'react'
import { printPage } from '../../utils/print'
import { Button } from '../actions/Button'
import { Loading } from '../Loading'
import { TopBar } from '../navigation/TopBar'

/**
 * A tela de impressão dos dois sistemas (DESIGN.md, Ficha impressa): o topo com o "←" e o
 * "Imprimir / Salvar PDF", a ficha imprimível em papel sobre o fundo escuro e a dica. Na impressão,
 * só a ficha sai. A ficha desce sob demanda (core/utils/lazyScreen.ts), e o topo não espera por
 * ela: o "←" está lá desde o começo. O "Imprimir" só entra com a ficha na tela: antes, ele
 * imprimiria o "Carregando…" no lugar dela. Já carregada, a ficha e o "Imprimir" aparecem no mesmo
 * quadro. No celular, a folha (794 px) rola de lado.
 */
export function PrintScreen({ Sheet, onBack }: {
  /** A ficha imprimível do sistema (`IRpgSystem.PrintableSheet`). */
  Sheet: ComponentType
  onBack: () => void
}) {
  const [sheetShown, setSheetShown] = useState(false)
  return (
    <div className="min-h-dvh bg-canvas print:bg-paper">
      <div className="print:hidden">
        <TopBar
          title="Imprimir"
          onBack={onBack}
          backLabel="Voltar à ficha"
          actions={
            sheetShown && (
              <Button variant="primary" onClick={() => printPage()}>
                Imprimir / Salvar PDF
              </Button>
            )
          }
        />
      </div>
      <div className="overflow-x-auto px-4 py-6 print:overflow-visible print:p-0">
        <Suspense fallback={<Loading className="py-16" />}>
          <Sheet />
          <WhenShown run={() => setSheetShown(true)} />
        </Suspense>
      </div>
      <p className="mx-auto max-w-[794px] px-4 pb-8 text-center text-meta text-ink-faint print:hidden">
        Dica: na janela de impressão, escolha "Salvar como PDF" como destino.
      </p>
    </div>
  )
}

/**
 * Avisa quando entra na tela. No mesmo `Suspense` da ficha, entra com ela, e nunca com o
 * `fallback`. O efeito de layout roda antes do desenho: o "Imprimir" não pisca depois da ficha.
 */
function WhenShown({ run }: { run: () => void }) {
  useLayoutEffect(() => {
    run()
  }, [run])
  return null
}
