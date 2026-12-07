import { Switch } from '../../../../core/ui/fields/Switch'
import { usePlayStore } from '../../stores/playStore'
import { isInsecureContext, isWakeLockSupported } from './wakeLock'

/**
 * As configurações do jogo, na folha do "⋯" do topo (preferência do aparelho, não da ficha). Os
 * dados do app ficam desligados por padrão e sem destaque: a mesa rola os próprios dados (decisão de
 * 2026-10-25). A tela acesa fica ligada por padrão (decisão 10.2.22); sem a Screen Wake Lock, a
 * chave dá lugar à explicação, que separa o endereço em http (o mesmo navegador funciona por https)
 * do navegador que não a tem.
 */
export function PlaySettings() {
  const appDice = usePlayStore(s => s.prefs.appDice)
  const setAppDice = usePlayStore(s => s.setAppDice)
  const keepScreenOn = usePlayStore(s => s.prefs.keepScreenOn)
  const setKeepScreenOn = usePlayStore(s => s.setKeepScreenOn)

  return (
    <div className="grid gap-2 font-sans">
      <Switch
        label="Usar os dados do app"
        description={'Mostra um botão "Rolar" nas jogadas, para quem está sem dados à mão. Desligado, a tela só diz o que rolar e quanto somar.'}
        checked={appDice}
        onCheckedChange={setAppDice}
      />
      {isWakeLockSupported() ? (
        <Switch
          label="Manter a tela acesa"
          description="Enquanto a ficha estiver aberta aqui, a tela do aparelho não apaga sozinha."
          checked={keepScreenOn}
          onCheckedChange={setKeepScreenOn}
        />
      ) : (
        <div className="py-2">
          <p className="text-body text-ink">Manter a tela acesa</p>
          <p className="text-meta text-ink-faint">
            {isInsecureContext()
              ? 'Aberto pelo endereço da rede (sem https), o app não consegue manter a tela acesa.'
              : 'Este navegador não deixa o app manter a tela acesa.'}
            {' '}Para ela não apagar no meio do jogo, aumente o tempo de bloqueio da tela nas
            configurações do aparelho.
          </p>
        </div>
      )}
    </div>
  )
}
