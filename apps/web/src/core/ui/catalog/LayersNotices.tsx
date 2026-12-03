import { useState } from 'react'
import { Button } from '../actions/Button'
import { ChangeAnnouncer } from '../layers/ChangeAnnouncer'
import { NoticeActions, NoticeButton, NoticeItem, NoticeRow, NoticeStack } from '../layers/NoticeStack'

type DemoNotice = { text: string; lead?: string; concentration?: boolean }

const RAGE_TOTAL = 3

/**
 * O aviso preso ao pé da tela, com o "Desfazer" do último gasto: a recusa com o começo em negrito,
 * a escolha presa ao pé da lista (o teste de concentração) e vários avisos que rolam no cartão. O
 * saldo de Fúria, que só muda no número, vai pelo ChangeAnnouncer.
 */
export function LayersNotices() {
  const [rage, setRage] = useState(2)
  const [notices, setNotices] = useState<DemoNotice[]>([])
  // O saldo de antes do último gasto: com ele, o "Desfazer" aparece.
  const [before, setBefore] = useState<number | null>(null)

  function show(next: DemoNotice[], undoTo: number | null = null) {
    setNotices(next)
    setBefore(undoTo)
  }

  function spendRage() {
    if (rage === 0) {
      show([{ lead: 'Não foi feito:', text: 'sem usos de Fúria. Eles voltam no descanso longo.' }])
      return
    }
    setRage(rage - 1)
    show([{ text: `Fúria: ${rage - 1} de ${RAGE_TOTAL}.` }], rage)
  }

  function undo() {
    if (before === null) return
    setRage(before)
    show([{ text: `Desfeito: Fúria de volta a ${before} de ${RAGE_TOTAL}.` }])
  }

  return (
    <div className="space-y-2">
      <p className="text-small text-ink-muted">
        Fúria: {rage} de {RAGE_TOTAL}
        <ChangeAnnouncer text={`Fúria: ${rage} de ${RAGE_TOTAL}`} />
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={spendRage}>Gastar Fúria</Button>
        <Button
          onClick={() =>
            show([{ text: 'Você tomou 8 de dano concentrado em Bênção: teste de Constituição, CD 10.', concentration: true }])
          }
        >
          Dano na concentração
        </Button>
        <Button
          onClick={() =>
            show([
              { text: 'Descanso longo concluído: PV cheios.' },
              { text: 'Fúria: 3 de 3.' },
              { text: 'Dados de Vida: 1 de volta (3 de 3).' },
              { text: 'Inspiração: continua com você.' },
              { lead: 'Regra em aberto:', text: 'o Mestre decide se o descanso foi interrompido.' },
            ])
          }
        >
          Vários avisos
        </Button>
      </div>
      <NoticeStack open={notices.length > 0} onUndo={before !== null ? undo : undefined} onDismiss={() => show([])}>
        {notices.map(n => (
          <NoticeItem key={n.text} lead={n.lead}>
            {n.text}
            {n.concentration && (
              <NoticeActions>
                <p className="pt-1.5">Role 1d20 + 2: precisa de 10 ou mais.</p>
                <NoticeRow>
                  <NoticeButton onClick={() => {}}>Ver o que rolar</NoticeButton>
                  <NoticeButton vanishes onClick={() => show([{ text: 'Concentração em Bênção encerrada.' }])}>
                    Falhei: encerrar
                  </NoticeButton>
                </NoticeRow>
              </NoticeActions>
            )}
          </NoticeItem>
        ))}
      </NoticeStack>
    </div>
  )
}
