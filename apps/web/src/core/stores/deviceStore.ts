import { create } from 'zustand'
import { loadDeviceState, updateDeviceState, type DeviceState } from '../utils/deviceStorage'

/**
 * O que o app guarda do aparelho (deviceStorage): os avisos da galeria e a Ajuda do criador leem
 * daqui, e quem muda (dispensar a dica, adiar o lembrete, baixar a cópia, ligar a Ajuda) muda aqui e
 * no aparelho junto.
 */
export const useDeviceStore = create<DeviceState & { update: (patch: Partial<DeviceState>) => void }>(set => ({
  ...loadDeviceState(),
  update: patch => set(updateDeviceState(patch)),
}))
