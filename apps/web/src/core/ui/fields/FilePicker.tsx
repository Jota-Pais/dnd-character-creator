import { useImperativeHandle, useRef, type Ref } from 'react'
import { pickFile } from '../../utils/download'

/** O que quem usa pede ao seletor: abrir o seletor de arquivo do aparelho. */
export type FilePickerHandle = { open: () => void }

/**
 * O seletor de arquivo (DESIGN.md, Campos): o `<input type="file">` escondido, que um botão ou um item
 * de menu de quem usa abre ("Importar ficha"). Abre pelo `pickFile`: no APK, o seletor é uma tela do
 * Android por cima do app, e a volta com o arquivo não aplica a versão nova no meio da importação. O
 * arquivo escolhido vai ao `onFile`, e o campo se esvazia: escolher o mesmo arquivo de novo também
 * chega.
 */
export function FilePicker({ accept, onFile, ref }: {
  /** Os tipos aceitos ("application/json,.json"). */
  accept: string
  onFile: (file: File) => void
  ref?: Ref<FilePickerHandle>
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => ({ open: () => pickFile(inputRef.current) }), [])
  return (
    <input
      ref={inputRef}
      type="file"
      accept={accept}
      hidden
      onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) onFile(file)
      }}
    />
  )
}
