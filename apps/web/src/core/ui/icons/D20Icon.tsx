import { SvgIcon, type IconProps } from './SvgIcon'

/** O d20, emblema do D&D 5e: o icosaedro de frente, com o triângulo de cima e as arestas. */
export function D20Icon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 2.5l8.5 5v9L12 21.5 3.5 16.5v-9z" />
      <path d="M12 2.5L7 12h10z M7 12l5 9.5 5-9.5 M3.5 7.5L7 12 M20.5 7.5L17 12 M3.5 16.5L7 12 M20.5 16.5L17 12" />
    </SvgIcon>
  )
}
