import {
  Color,
  type IUniform,
  LineBasicMaterial,
  type MeshStandardMaterial,
} from 'three'

/** the page behind the picture, how far black parts are lifted off it, and how far earlier parts fade into it */
const DAY = { page: 0xfafafa, lift: 0.02, pale: 0.6 } as const
const NIGHT = { page: 0x0a0a0a, lift: 0.1, pale: 0.6 } as const
const MARK = 0xff5a1f

/** the page, the same for every part */
export type Page = Readonly<Record<'page' | 'lift' | 'depth', IUniform>>
/** how one part is drawn. pale: 0 own colour, 1 paler. mark: 1 orange */
export type Own = Readonly<Record<'pale' | 'mark', IUniform<number>>>

export const makePage = (): Page => ({
  page: { value: new Color(DAY.page) },
  lift: { value: DAY.lift },
  depth: { value: DAY.pale },
})
export const setNight = (page: Page, on: boolean): void => {
  const look = on ? NIGHT : DAY
  ;(page.page.value as Color).set(look.page)
  page.lift.value = look.lift
  page.depth.value = look.pale
}

const PAINT = `
#include <color_fragment>
{
  float light = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb += lift * (1.0 - smoothstep(0.0, 0.14, light));
  #ifdef EDGES
    diffuseColor.rgb = light > 0.16 ? diffuseColor.rgb * 0.42 : diffuseColor.rgb * 1.6 + 0.12;
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb, mark * (light > 0.16 ? 1.0 : 0.94), marked);
  diffuseColor.rgb = mix(diffuseColor.rgb, page, pale * depth);
}`

/** Parts have their colours in their corners. The program adds what the page needs: paler, orange, lighter at night */
export const paint = <M extends MeshStandardMaterial | LineBasicMaterial>(
  material: M,
  page: Page,
  own: Own
): M => {
  const edges = material instanceof LineBasicMaterial
  material.onBeforeCompile = (program) => {
    Object.assign(program.uniforms, {
      ...page,
      pale: own.pale,
      marked: own.mark,
      mark: { value: new Color(edges ? 0xa83206 : MARK) },
    })
    program.fragmentShader =
      `${edges ? '#define EDGES\n' : ''}uniform vec3 page, mark; uniform float lift, depth, pale, marked;\n` +
      program.fragmentShader
        .replace('#include <color_fragment>', PAINT)
        // orange and pale parts don't shine like metal
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\nmetalnessFactor *= (1.0 - marked) * (1.0 - 0.75 * pale);'
        )
  }
  material.customProgramCacheKey = () => (edges ? 'edges' : 'faces')
  return material
}
