import { useEffect, useState } from 'react'
import type { VitalFlash } from '../../../../core/ui/content/VitalMeter'
import { getHpFlash, HP_FLASH_MS, type HpReading } from './hpVitals'

/**
 * O retorno visual do PV: o número acende quando o PV (ou a reserva temporária) muda entre um desenho
 * e o seguinte, e apaga depois de `HP_FLASH_MS`. Pega toda mudança, venha de onde vier (a folha de PV,
 * o descanso, o desfazer); abrir a ficha não pisca. A `key` nova a cada golpe reinicia o pulso.
 */
export function useHpFlash(reading: HpReading): VitalFlash | null {
  const [seen, setSeen] = useState({ ...reading, flashes: 0 })
  const [flash, setFlash] = useState<VitalFlash | null>(null)
  if (seen.current !== reading.current || seen.tempHp !== reading.tempHp || seen.longRestAt !== reading.longRestAt) {
    const kind = getHpFlash(seen, reading)
    setSeen({ ...reading, flashes: seen.flashes + (kind ? 1 : 0) })
    if (kind) setFlash({ tone: kind === 'damage' ? 'danger' : 'success', key: seen.flashes + 1 })
  }
  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(null), HP_FLASH_MS)
    return () => clearTimeout(timer)
  }, [flash])
  return flash
}
