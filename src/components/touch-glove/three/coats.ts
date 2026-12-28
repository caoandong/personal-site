import {
  Color,
  DataTexture,
  type Group,
  type IUniform,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  RepeatWrapping,
  RGBAFormat,
  type Texture,
  Vector2,
  Vector4,
} from 'three'

/** a material, its colours on the light and on the dark page, and how much light it lets through */
export interface Coat {
  readonly material: MeshStandardMaterial
  readonly day: Color
  readonly night: Color
  readonly opacity: number
}

interface Look extends MeshStandardMaterialParameters {
  readonly color: number
  /** colour on the dark page, where black parts must be lighter than what is behind them */
  readonly night?: number
}

const coat = (
  material: MeshStandardMaterial,
  day: number,
  night: number,
  opacity = 1
): Coat => ({
  material,
  day: new Color(day),
  night: new Color(night),
  opacity,
})

export const plain = ({ night, ...look }: Look): Coat =>
  coat(
    new MeshStandardMaterial(look),
    look.color,
    night ?? look.color,
    look.opacity ?? 1
  )

export const ORANGE = 0xff5a1f

export const LOOKS = {
  shell: { color: 0xe3e4e6, roughness: 0.6, night: 0xcfd0d3 },
  mould: { color: 0x5a5e63, roughness: 0.6, night: 0x6b7076 },
  pit: { color: 0x484c51, roughness: 0.6, night: 0x565a60 },
  print: { color: 0xe3e4e6, roughness: 0.6, night: 0xcfd0d3 },
  soft: { color: 0x2c2d2f, roughness: 0.55, night: 0x55575a },
  steel: { color: 0xd4d6d9, roughness: 0.36, metalness: 0.55 },
  can: { color: 0x9ea2a7, roughness: 0.3, metalness: 0.85 },
  black: { color: 0x2c2d2f, roughness: 0.55, night: 0x55575a },
  tin: { color: 0xc6c7ca, roughness: 0.34, metalness: 0.9 },
  gold: { color: 0xd9b25a, roughness: 0.32, metalness: 0.85 },
  chip: { color: 0x26272a, roughness: 0.5, night: 0x34363a },
  dot: { color: 0x8d9095, roughness: 0.6 },
  brown: { color: 0xa98255, roughness: 0.55 },
  white: { color: 0xf3f3f2, roughness: 0.55 },
  back: { color: 0x15573a, roughness: 0.4 },
  ceramic: { color: 0xe7e6e1, roughness: 0.42 },
  hem: { color: 0x7f8287, roughness: 0.9, night: 0x6f7276 },
  strap: { color: 0x3d3f43, roughness: 0.95, night: 0x5b5d61 },
  nylon: { color: 0xe9e6dc, roughness: 0.42 },
  slot: { color: 0x6d6a61, roughness: 1 },
  tape: { color: 0xf4ecd8, roughness: 0.6 },
  thread: { color: 0x26272a, roughness: 0.9, night: 0x1d1e20 },
  mark: { color: ORANGE, roughness: 0.6 },
  'wire-black': { color: 0x26272a, roughness: 0.5, night: 0x4a4b4e },
  'wire-red': { color: 0xc02a22, roughness: 0.5 },
  'wire-green': { color: 0x1f7a3f, roughness: 0.5 },
  'wire-white': { color: 0xf1f1ef, roughness: 0.5 },
  'wire-yellow': { color: 0xe8b81f, roughness: 0.5 },
  'wire-blue': { color: 0x2560c4, roughness: 0.5 },
  silicone: {
    color: 0xf4f6f5,
    roughness: 0.32,
    transparent: true,
    opacity: 0.2,
  },
} as const satisfies Record<string, Look>

/** the board as it is ordered. The picture shows its colours. What is gold in it shines like metal */
export const flexCoat = (picture: Texture): Coat => {
  const material = new MeshStandardMaterial({ map: picture, roughness: 0.42 })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `float gold = smoothstep(0.42, 0.54, sampledDiffuseColor.g)
          * (1.0 - smoothstep(0.3, 0.5, sampledDiffuseColor.b));
        float roughnessFactor = mix(roughness, 0.3, gold);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        'float metalnessFactor = 0.9 * gold;'
      )
  }
  material.customProgramCacheKey = () => 'flex'
  return coat(material, 0xffffff, 0xffffff)
}

/** Moves something towards the eye by a fraction of a millimetre, only for the question what lies in front of what: a pit in a plate that has no hole */
export const lift = ({ material }: Coat, by: number): void => {
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 nearer = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${by.toFixed(2)}, 0.0));
      gl_Position.z = nearer.z / nearer.w * gl_Position.w;`
    )
  }
  material.customProgramCacheKey = () => `lift${by}`
}

/** a picture on something that does not shine */
export const paperCoat = (picture: Texture): Coat =>
  coat(
    new MeshStandardMaterial({ map: picture, roughness: 0.95 }),
    0xffffff,
    0xdadada
  )

/** black film. Where something presses on a touch point, an orange dot lights up in it */
export const filmCoat = (press: Texture): Coat => {
  const material = new MeshStandardMaterial({
    color: 0x1f2022,
    roughness: 0.62,
  })
  const uniforms: Record<string, IUniform> = {
    uPress: { value: press },
    uGlow: { value: new Color(ORANGE) },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 cell;\nvarying vec4 vCell;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvCell = cell;'
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uPress;
        uniform vec3 uGlow;
        varying vec4 vCell;`
      )
      .replace(
        '#include <map_fragment>',
        `vec2 inCell = (fract(vCell.xy) - 0.5) * vCell.zw;
        float soft = 0.7 * fwidth(vCell.x * vCell.z) + 0.02;
        float press = texelFetch(uPress, ivec2(floor(vCell.xy)), 0).r;
        float reach = min(vCell.z, vCell.w) * mix(0.26, 0.5, press);
        float lit = step(0.02, press) * smoothstep(reach + soft, reach - soft, length(inCell));
        diffuseColor.rgb *= 1.0 - lit;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += uGlow * lit * mix(0.5, 0.82, press);'
      )
  }
  material.customProgramCacheKey = () => 'film'
  return coat(material, 0x1f2022, 0x2b2c2f)
}

/** one stitch of plain knitting as a picture of slopes (red, green) and height (alpha), to be repeated */
const stitch = (): DataTexture => {
  const [wide, high] = [64, 64]
  const height = (px: number, py: number): number => {
    const u = (((px / wide) % 1) + 1) % 1
    const v = (((py / high) % 1) + 1) % 1
    // two legs of yarn that spread upwards, and the same ones of the stitch below
    const leg = (x: number, y: number): number => {
      const side = x < 0.5 ? x : 1 - x
      const middle = 0.4 - 0.24 * y
      const across = (side - middle) / 0.2
      const body = Math.sqrt(Math.max(0, 1 - across * across))
      return body * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, y + 0.12)))
    }
    return Math.max(leg(u, v), leg(u, v + 1) * (v < 0.16 ? 0.8 : 0))
  }
  const data = new Uint8Array(4 * wide * high)
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      const dx = height(x + 1, y) - height(x - 1, y)
      const dy = height(x, y + 1) - height(x, y - 1)
      data.set(
        [
          128 - 127 * Math.max(-1, Math.min(1, dx * 1.6)),
          128 - 127 * Math.max(-1, Math.min(1, dy * 1.6)),
          255,
          255 * height(x, y),
        ],
        4 * (y * wide + x)
      )
    }
  const picture = new DataTexture(data, wide, high, RGBAFormat)
  picture.wrapS = picture.wrapT = RepeatWrapping
  picture.magFilter = LinearFilter
  picture.minFilter = LinearMipmapLinearFilter
  picture.generateMipmaps = true
  picture.anisotropy = 8
  picture.needsUpdate = true
  return picture
}

/** grey nylon, 13 stitches per inch, laid on from three sides */
export const knitCoat = (color = 0x9fa2a7, night = 0x8b8e93): Coat => {
  const material = new MeshStandardMaterial({ color, roughness: 0.92 })
  const uniforms: Record<string, IUniform> = {
    uStitch: { value: stitch() },
    uSize: { value: new Vector2(1.95, 1.45) },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vPlace;\nvarying vec3 vFace;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPlace = position;\nvFace = normal;'
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uStitch;
        uniform vec2 uSize;
        uniform mat3 normalMatrix;
        varying vec3 vPlace;
        varying vec3 vFace;`
      )
      .replace(
        '#include <map_fragment>',
        `vec3 face = normalize(vFace);
        vec3 share = pow(abs(face), vec3(5.0));
        share /= share.x + share.y + share.z;
        vec4 onZ = texture2D(uStitch, vPlace.xy / uSize);
        vec4 onX = texture2D(uStitch, vPlace.zy / uSize);
        vec4 onY = texture2D(uStitch, vPlace.xz / uSize);
        float yarn = dot(share, vec3(onX.a, onY.a, onZ.a));
        diffuseColor.rgb *= mix(0.6, 1.08, yarn);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `vec3 slope = share.z * vec3(onZ.xy - 0.5, 0.0)
          + share.x * vec3(0.0, onX.y - 0.5, onX.x - 0.5)
          + share.y * vec3(onY.x - 0.5, 0.0, onY.y - 0.5);
        normal = normalize(normalMatrix * (face + 1.1 * slope));`
      )
  }
  material.customProgramCacheKey = () => 'knit'
  return coat(material, color, night)
}

/** clear in the middle and denser at its rim, like glass and silicone. Lamps are mirrored in it */
const clearCoat = (
  look: MeshStandardMaterialParameters,
  [middle, rim, power, shine]: readonly [number, number, number, number],
  day: number,
  night: number
): Coat => {
  const material = new MeshPhysicalMaterial({
    ...look,
    transparent: true,
    depthWrite: false,
  })
  const uniforms: Record<string, IUniform> = {
    uClear: { value: new Vector4(middle, rim, power, shine) },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uClear;')
      .replace(
        '#include <opaque_fragment>',
        `float edge = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), uClear.z);
        diffuseColor.a *= saturate(max(mix(uClear.x, uClear.y, edge), uClear.w * luminance(totalSpecular)));
        #include <opaque_fragment>`
      )
  }
  material.customProgramCacheKey = () => 'clear'
  return coat(material, day, night, 0.999)
}
export const glassCoat = (shine = 0.8): Coat =>
  clearCoat({ roughness: 0.04 }, [0.07, 0.95, 1.9, shine], 0x6f8194, 0xdfe7ee)
/** a nub of clear silicone */
export const nubCoat = (dense = 1): Coat =>
  clearCoat(
    { roughness: 0.34 },
    [0.16 * dense, 0.72 * dense, 1.1, 0.35],
    0xf4f6f5,
    0xf4f6f5
  )

/** something that can fade and has colours for the dark page */
export interface Piece {
  readonly group: Group
  readonly fade: (alpha: number) => void
  readonly night: (on: boolean) => void
}

/** While it fades only its nearest surface is seen, and not its own inside behind it */
export const nearestOnly = (piece: Piece): Piece => {
  const depth = new MeshBasicMaterial({ colorWrite: false, transparent: true })
  const twins = piece.group.children.flatMap((child) => {
    if (!(child instanceof Mesh)) return []
    const twin = new Mesh(child.geometry, depth)
    twin.renderOrder = -1
    twin.visible = false
    child.add(twin)
    return [twin]
  })
  return {
    ...piece,
    fade: (alpha) => {
      piece.fade(alpha)
      for (const twin of twins) twin.visible = alpha <= 0.996
    },
  }
}

/** veil: while it comes, what is behind it can still be seen */
export const makePiece = (
  group: Group,
  coats: readonly Coat[],
  veil = false
): Piece => {
  const solids = coats.map(({ material }) => material.depthWrite)
  let shown = 1
  return {
    group,
    fade: (alpha) => {
      group.visible = alpha > 0.004
      if (alpha === shown) return
      shown = alpha
      coats.forEach(({ material, opacity }, i) => {
        const solid = alpha > 0.996 && opacity === 1
        if (material.transparent === solid) {
          material.transparent = !solid
          material.needsUpdate = true
        }
        material.opacity = alpha > 0.996 ? opacity : alpha * opacity
        if (veil) material.depthWrite = !!solids[i] && alpha > 0.7
      })
    },
    night: (on) => {
      for (const own of coats) own.material.color.copy(on ? own.night : own.day)
    },
  }
}
