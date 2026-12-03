# App do Android (APK)

> O app do Android é uma casca nativa (`apps/mobile`, Capacitor 8) que **abre o site publicado** `https://dnd-character-creator-gamma.vercel.app`, por decisão do dono de 2026-10-29. Não há App Store nem Play Store: o dono manda o APK no grupo da turma. Feito em 2026-10-30.
>
> **A origem não pode mudar.** As fichas moram no localStorage dela, dentro do app. Domínio novo é app novo, com a galeria vazia. O `apps/mobile/test/androidShell.test.ts` prende o endereço.

O site e o service worker são os do app instalável: `docs/app-instalavel.md`. Este doc é só o que muda no APK.

## 1. Como funciona

- **O APK não leva cópia do site.** Ele abre o endereço publicado num WebView. Cada push na `main` vai para a Vercel e chega ao celular sozinho; como a versão nova entra, na seção 2 ("Versão nova do site"). APK novo só quando muda a parte nativa.
- **Sem rede**, o service worker do site abre a última versão guardada, com as fichas. Na primeira abertura, sem rede, ainda não há cópia: aparece a página de erro ("Sem conexão").
- **A página de erro** (`apps/mobile/www/index.html`, o `server.errorPath`) mora no APK, fora do site, no visual do app. Ela aparece sem rede e sem cópia, quando o site não responde, ou com o WebView abaixo do 111, quando pede para atualizar o "Android System WebView" (o build do site pede o Chrome 111; o Capacitor confere ao abrir, pelo `minWebViewVersion`). O "Tentar de novo" e o voltar dela são da casca nativa (`NativeShellPlugin.java`): ela não tem a ponte do Capacitor, e o voltar a fecha (o app tenta de novo ao ser aberto).
- **O site sabe que está no APK** pelo Capacitor: a ponte nativa entra na página antes do nosso código (pelo `DOCUMENT_START_SCRIPT` do WebView, também na página aberta pelo service worker). O código do site que só vale no APK está em `apps/web/src/core/native` e não roda no navegador (`isNativeApp()` falso: nem os plugins são chamados).
- **O que o WebView não faz, a casca faz** (desde o 0.1.1, versionCode 2): o WebView ignora o download do site (o link para um `blob:`), sem arquivo nem erro, e não implementa o `window.print()`. O "Exportar", o "Exportar todas" e o "Exportar Ficha como JSON" abrem o "Salvar como" do Android (Downloads, Drive, o que o aparelho tiver; `saveFile` do `NativeShellPlugin.java`), e a data da cópia de segurança só entra com o arquivo gravado: cancelado, o lembrete continua. O "Imprimir / Salvar PDF" abre a impressão do Android (`print`), com o "Salvar como PDF" e o nome da ficha no arquivo. No APK 0.1.0, que não tem os dois, o site avisa "O app precisa da versão nova para isso: peça o APK no grupo." (o mínimo do `app-version.json` é o 2). O "Importar" sempre funcionou: o seletor de arquivo é do Capacitor.
- **Só o site navega dentro do app** (`allowNavigation`); link para outro endereço abre no navegador do celular. Tudo por https (`usesCleartextTraffic="false"`).

## 2. Comportamento de app

- **Versão nova do site** (`core/pwa/serviceWorker.ts`; decisão do dono de 2026-10-30). Abrir pelo ícone com o app ainda vivo (o voltar da galeria só minimiza) traz a mesma página, na versão velha: a "próxima abertura" do navegador só acontece quando o Android encerra o app ou a pessoa o tira dos recentes. Por isso, no APK:
  - a ida ao segundo plano também procura versão nova (no máximo uma vez por hora, junto com a da volta), e ela baixa enquanto o app está fora. A procura que falha (sem rede, ou a conexão cortada com o app congelado) não gasta a hora: a próxima ida ou volta procura de novo;
  - na volta, a versão que espera entra sozinha, pelo caminho do "Atualizar agora" (a página recarrega na galeria), se a tela é a galeria sem nada aberto (nem o menu "Novo personagem", nem o "Excluir?", nem a lista do "Agrupar" ou do "Ordenar"; no criador e no jogo, nunca), se o app ficou fora pelo menos 1 minuto (a olhada rápida em outro app não pisca a tela) e se a ida não foi do próprio app (`applyUpdateOnReturn`). A lista do "Agrupar"/"Ordenar" é do WebView e não registra o voltar: conta como aberta enquanto tem o foco, que fica nela, escolhida a opção, até o próximo toque fora;
  - a recarga só vem quando o SW novo assume, de dezenas de milissegundos a perto de 1 s depois da volta, e a galeria responde ao toque nesse meio. Por isso ela confere tudo de novo na hora: se o toque logo na volta já abriu o seletor do "Importar", o "Salvar como", o criador ou o jogo, a página não recarrega. O SW novo fica no controle, a página segue como estava, e a recarga fica para a próxima volta que aplicaria ou para o toque em "Atualizar agora";
  - as idas do próprio app são as telas do Android que ele abre por cima de si: o seletor de arquivo do "Importar", o "Salvar como" do exportar, a impressão. Cada uma marca a ida antes de abrir (`markOwnTrip`, `core/native/backgroundTrips.ts`), e a volta dela não recarrega: perderia o arquivo escolhido ou a data da cópia. A marca vale para a ida seguinte, quando quer que venha, porque o fim dessas telas não tem aviso confiável (o seletor cancelado não avisa no WebView 109). Tela nova do Android que o app abrir (compartilhar, por exemplo) marca do mesmo jeito.

  Fora dessas condições, a versão espera a volta seguinte que dê na galeria, e o aviso continua: "Atualização pronta: toque em Atualizar agora para usá-la." (o toque aplica na hora). Se o Android congelar o app parado antes de o download terminar, ele termina na volta, se a conexão sobreviver, e a versão entra na volta seguinte; o download que falhar depois de achada a versão é refeito na procura da hora seguinte (ou na próxima abertura). Na galeria, recarregar não perde nada gravado; só a busca digitada e o agrupar/ordenar voltam ao começo.
- **Voltar do Android** (`core/navigation/back.ts`, ligado em `core/native/nativeApp.ts`): fecha a folha aberta (a do jogo, o menu de sistema, o "Excluir?" da galeria); depois volta a tela: o jogo à galeria (o painel de descanso e a engrenagem abertos fecham antes), a impressão à ficha, e o criador refaz o caminho desta visita: a etapa de onde se veio e, da primeira que se abriu, a galeria (a ficha aberta na Revisão pelo "Abrir" volta direto, sem passar pelas 9 etapas). Na galeria, minimiza o app, como o botão de início: nada se perde. Tela ou folha nova que precise do voltar registra com `useBackHandler` (camada `overlay` para folha e menu, `screen` para tela).
- **Barras e área segura**: de ponta a ponta em todo Android (`EdgeToEdge` no `MainActivity`), barras transparentes com ícones claros. Com o WebView 140 ou mais novo, a página vai até as bordas e as margens são as `env(safe-area-inset-*)` do site; no mais velho, o SystemBars do Capacitor (`insetsHandling: 'native'`) encolhe a página para dentro das barras, que mostram o fundo do tema. O teclado aberto encolhe a página.
- **Tela acesa**: a mesma preferência e o mesmo `useWakeLock` do site. A Screen Wake Lock funciona no WebView do Android: conferido em 2026-10-30, ela liga e solta o `KEEP_SCREEN_ON` da janela (`adb shell dumpsys window`). Nenhum plugin.
- **Girar a tela** não recria a tela (`configChanges` no manifesto): o jogo continua onde estava. A orientação é a do aparelho.
- **WebView encerrado pelo Android** (falta de memória, no segundo plano): a tela é recriada em vez de o app fechar com erro, e o site reabre o jogo aberto. Se cair de novo em menos de 10 s, o app fecha (sem repetir para sempre).
- **Nome e ícone** do PWA: "Grimório" nas configurações e embaixo do ícone (o nome mora em `core/brand.ts` do site, e o teste do `apps/mobile` confere o `strings.xml` e o `capacitor.config.ts` contra ele); o ícone adaptável, os legados, a abertura e a página de erro usam a marca do Grimório (o livro com o losango, o `MarkIcon` do site) em dourado sobre o fundo do app (`node scripts/make-icons.mjs android` desenha os ícones de novo). Desde o 0.2.0 (versionCode 3), com o nome e a marca novos.
- **Pacote** `io.github.jotapais.forja`. Trocar é publicar outro app, sem as fichas deste.

## 3. Gerar o APK

Pré-requisitos: Android Studio (o SDK e o JDK 21 que vem com ele; o Capacitor 8 pede o 21) e `npm install` na raiz. O script acha o JDK sozinho: `FORJA_JAVA_HOME`, o `JAVA_HOME` se for 21 ou mais novo, ou o `jbr` do Android Studio. Não precisa mudar variável do sistema.

```bash
npm run apk:release -w @rpg/mobile   # o da turma: assinado, copiado com o nome da versão
npm run apk:debug -w @rpg/mobile     # o de teste
```

O script roda o `cap sync android` (a página de erro e o `capacitor.config.json` vão para o projeto; ambos ficam fora do git), o Gradle e, no release, copia para `../dnd-character-creator-apk/grimorio-<versionName>.apk` (ou `FORJA_APK_DIR`; até o 0.1.1, `criador-de-ficha-<versionName>.apk`). Pelo Android Studio também dá: `npx cap sync android` em `apps/mobile` e abrir `apps/mobile/android`.

## 4. Assinar

O APK da turma é assinado sempre com a mesma chave. **O Android só instala uma versão nova por cima com a mesma assinatura**: com outra chave, a turma teria de desinstalar o app, e as fichas iriam junto.

- A chave (`forja-release.jks`) e as senhas (`forja-release.properties`: `storeFile`, `storePassword`, `keyAlias`, `keyPassword`, o `storeFile` relativo ao arquivo) moram **fora do repositório**: nesta máquina, em `C:/Users/jotap/projetos-pessoais/dnd-character-creator-chaves/`. Guarde uma cópia da pasta fora do PC (nuvem pessoal, pendrive).
- O Gradle acha o arquivo pela variável `FORJA_SIGNING_PROPERTIES` ou pela linha `forja.signingProperties=<caminho>` do `apps/mobile/android/local.properties` (ignorado pelo git). Sem ele, o release para com a mensagem; o debug não precisa.
- Os `.gitignore` recusam `.jks`, `.keystore`, `.p12`, propriedades de assinatura e APK em qualquer pasta.
- Para conferir quem assinou: `apksigner verify --print-certs <apk>` (nas build-tools do SDK). O de 0.1.0 e o de 0.1.1: SHA-256 `58019d265b29355afed9cdb16f87759a750e033e0fcf84d09ad135cf538882e4`.

## 5. Subir a versão

1. Mudou só o site? **Não suba nada**: o push na `main` já chega a todos.
2. Mudou a parte nativa (plugin, ícone, nome, Capacitor, `apps/mobile/android`)? Em `apps/mobile/android/app/build.gradle`, some 1 ao `forjaVersionCode` (o Android só instala por cima um número maior) e suba o `forjaVersionName` (semver: `0.1.1` para correção, `0.2.0` para algo novo).
3. Gere o release (`npm run apk:release -w @rpg/mobile`) e mande o `grimorio-<versão>.apk` no grupo.
4. Se o site passou a **depender** do APK novo (chama um plugin que o velho não tem), suba `android.minVersionCode` em `apps/web/public/app-version.json` para o versionCode novo, no mesmo push ou depois de distribuir o APK. O APK mais velho que ele mostra na galeria "Tem uma versão nova do app: peça o APK no grupo." O arquivo é lido sempre da rede (fora do cache do service worker); no navegador, nada aparece. O teste do `apps/mobile` recusa um mínimo acima do versionCode de agora.
5. Atualizar o Capacitor de major é parte nativa: o `@capacitor/core` e o `@capacitor/app` do site e os do `apps/mobile` andam juntos, no mesmo major, e o APK novo sobe o mínimo.

## 6. Testar com o site local

A variante de teste (`npm run apk:debug`) se instala ao lado da da turma (`io.github.jotapais.forja.teste`, "Grimório (teste)"), com as fichas à parte. Com `FORJA_DEV_URL` na hora do build, ela abre esse endereço em vez do site publicado; só o debug muda (`ForjaDevServerConfig` no `app/build.gradle`), o release sempre abre o publicado.

```bash
npm run build && npm run preview -- --port 5263 --strictPort        # o build, com o service worker
FORJA_DEV_URL=http://localhost:5263 npm run apk:debug -w @rpg/mobile
adb reverse tcp:5263 tcp:5263                                       # o celular ou o emulador vê a porta do PC como localhost
adb install -r apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

Use `localhost` com o `adb reverse` (pelo cabo, também num celular de verdade): é contexto seguro, então o service worker e a tela acesa funcionam. Pelo `http://10.0.2.2:5263` (o PC visto do emulador) ou pelo IP da rede, a página abre, mas sem service worker nem Wake Lock (http fora do localhost não é contexto seguro). A variante de teste abre também em WebView velho (o mínimo 111 fica de fora dela), para conferir a casca num emulador antigo; lá, o que pede o 111 pode sair com a cor errada. O WebView da variante de teste aceita o DevTools: `adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>` e `chrome://inspect`.

## 7. Distribuir e instalar

- Mande o arquivo `grimorio-<versão>.apk` no grupo do WhatsApp.
- No celular: tocar no arquivo; o Android pede para **permitir instalar apps desta fonte** (o WhatsApp ou o app de arquivos); permitir e voltar; "Instalar". O Play Protect pode avisar de app desconhecido: "Instalar assim mesmo" (ele não vem da loja).
- APK novo instala **por cima**, sem desinstalar: as fichas ficam. Desinstalar apaga as fichas do app (ou exporte antes: galeria → "Exportar todas" → "Salvar", com o APK 0.1.1 ou mais novo).
- O app precisa do Android 7 ou mais novo, com o "Android System WebView" 111 ou mais novo (vem atualizado pela Play Store).

## 8. Limites

- O APK de release abre o site publicado: **ele só mostra mudança depois do push** na `main` (e da publicação na Vercel). Para testar antes, a variante de teste com o site local.
- As fichas do APK e as do Chrome (e do app que o Chrome instala, que guarda junto com ele) são separadas. Para levar de um ao outro: "Exportar todas" num e "Importar" no outro; a galeria vazia do APK diz isso.
- Por isso o site, no Chrome do Android, não deixa o Chrome oferecer sozinho a instalação (`refuseAutomaticInstallOffer`, `core/pwa/platform.ts`; 2026-10-30): o app da turma é o APK, e o do Chrome seria um segundo app, com as fichas do Chrome. O "Instalar app" do menu do Chrome continua; a página não tem como tirá-lo. No modo computador do Chrome (o padrão nos tablets grandes, e o "Site para computador" do celular), ele se apresenta como Linux de mesa, sem "Android": o site o reconhece pela tela de toque, como faz com o iPad que se diz Mac (`isAndroid`). Ainda não conferido num tablet de verdade (roteiro abaixo, passo 7); o Linux de mesa com tela de toque também fica sem a oferta automática.
- O "Tentar de novo" da página de erro usa o `navigator.onLine` para dizer "Ainda sem internet" sem sair da página; em alguns aparelhos ele diz que há rede sem haver, e aí a página de erro só aparece de novo.
- Sem notificação, sem trabalho em segundo plano e sem atualização automática do APK (é o aviso da galeria e o grupo).

## 9. Conferido no emulador (2026-10-30)

Pixel 6 do Android Studio (Android 13, WebView 109), a variante de teste no `vite preview` do build atual (com o service worker) pelo `adb reverse`, e o release:

- Abre a galeria; "Jogar" (toque de verdade, `adb shell input tap`) abre o jogo com a tela acesa (`KEEP_SCREEN_ON` na janela), que some ao sair do jogo.
- Voltar: a folha da CA fecha com o foco de volta na CA; o jogo volta à galeria; a galeria minimiza o app (o processo continua, e reabre na galeria). Início no meio do jogo e voltar ao app: o jogo continua, com a tela acesa.
- Girar a tela no jogo: sem recarregar, dentro da área segura.
- Sem rede (modo avião, sem o `adb reverse`) depois da primeira abertura: o app fechado e aberto de novo sai do service worker, com as fontes, e o "Jogar" funciona.
- Sem rede na primeira abertura (dados do app apagados): a página de erro; o "Tentar de novo" sem rede fica nela; com a rede de volta, abre o site; o voltar nela fecha o app.
- O WebView encerrado (`kill` do processo dele): a tela recriada, de volta ao jogo aberto.
- O aviso de APK velho com o mínimo em 2 no build servido, e sem ele com o 1.
- Console da página limpo (só o registro das chamadas de plugin que o Capacitor faz na variante de teste).
- O release: assinado, abre a página que pede o WebView novo (o emulador tem o 109); o ícone e o nome "Fichas" na lista de apps, e a abertura com o d20.
- O "Sem conexão" da página de erro foi conferido no Edge (o emulador mostra a variante do WebView velho).

O 0.1.1 (2026-10-30), a variante de teste no build servido pelo `adb reverse`, com toques de verdade:

- "Exportar todas" do lembrete abre o "Salvar como" do Android com `criador-de-ficha-AAAA-MM-DD.json` em Downloads; cancelado, a data da cópia não entra e o lembrete fica; salvo, o arquivo aparece em `/sdcard/Download` (a cópia inteira, com a ficha) e o lembrete some. O "↓" de uma ficha salva `Krusk-dnd5e.json`.
- "Imprimir / Salvar PDF" abre a impressão do Android com a ficha (3 páginas, sem os botões da tela); "Salvar como PDF" grava `Krusk — D&D 5e.pdf`.
- Voltar: "Abrir" (Revisão) → voltar → galeria; impressão → ficha → galeria; no jogo, o painel de descanso e a engrenagem abertos fecham antes de sair.
- A galeria vazia diz "Nenhuma ficha salva neste app" e como trazer as fichas do navegador.
- O release 0.1.1: assinado com a mesma chave (o SHA-256 acima), versionCode 2, abre o site publicado.

**Fica para o celular de verdade** (o emulador tem o WebView 109, abaixo do mínimo, e não tem Play Store para atualizá-lo): o release abrindo o site publicado, as margens de ponta a ponta do WebView 140+ (entalhe e barra de gestos), e as cores do Tailwind 4. Roteiro no Android da turma:

1. Instalar o APK pelo WhatsApp (seção 7); o ícone e o nome "Grimório".
2. Abrir com internet: a galeria; criar uma ficha, "Jogar".
3. Na galeria, "Exportar todas" → "Salvar": o arquivo em Downloads (Arquivos). Numa ficha, "Imprimir / Salvar PDF" → "Salvar como PDF".
4. No jogo: a barra de status e a de gestos não cobrem nada; o celular deitado; a tela não apaga sozinha; o voltar fecha a folha aberta, volta à galeria e, nela, sai para a tela de início.
5. Fechar o app de verdade (tirar dos recentes), modo avião, abrir: a galeria e o jogo abrem sem rede, e também um agente do Ordem e a impressão de uma ficha de cada sistema, que descem sob demanda (`docs/app-instalavel.md`, seção 5).
6. Depois de um push na `main`: tirar o app dos recentes e abrir (a abertura procura a versão nova; com o app vivo, a procura é no máximo uma vez por hora) até o aviso "Atualização pronta" aparecer na galeria. Com o aviso na tela, nesta ordem (só o último passo recarrega):
   - no criador e no jogo, ir para a tela de início e voltar depois de mais de 1 minuto: não recarrega;
   - na galeria, "Importar" e ficar **mais de 1 minuto** no seletor antes de escolher o arquivo: o arquivo entra, e a página não recarrega. Com menos de 1 minuto, quem segura é a regra do minuto, e o passo não confere a marca do app (`markOwnTrip`), que é o que o emulador não mostra. O mesmo no "Exportar todas": mais de 1 minuto no "Salvar como" antes de "Salvar"; a cópia conta, sem recarregar;
   - com duas fichas ou mais e a lista do "Ordenar" aberta, ir para a tela de início e voltar depois de mais de 1 minuto: a lista continua aberta, sem recarregar;
   - por fim, "Importar", esperar mais de 1 minuto e cancelar o seletor: a volta não recarrega. Na galeria sem nada aberto, ir para a tela de início, esperar mais de 1 minuto e voltar pelo ícone: a página recarrega e já é a nova.

   O "Atualizar agora" continua aplicando na hora (no push seguinte).
7. No Chrome do mesmo Android, abrir o site: nenhuma oferta de instalar aparece sozinha. Num tablet, ou no celular com o "Site para computador" ligado no menu do Chrome, o mesmo (é o caso que o site reconhece pela tela de toque).
