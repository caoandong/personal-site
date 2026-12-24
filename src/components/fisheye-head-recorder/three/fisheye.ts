import {
  CustomBlending,
  HalfFloatType,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three'

/** A fisheye lens on its sensor. The angle off the axis grows evenly with the distance from the middle of the picture. Radians */
export interface Lens {
  readonly px: readonly number[]
  /** at the middle of the left and right edge */
  readonly halfH: number
  /** where the lens ends */
  readonly circle: number
  /** light left at the rim, of 1 in the middle */
  readonly edgeLight: number
  /** sides of a cube around the lens that it can see */
  readonly faces: readonly number[]
}

/** The scene is drawn onto the sides of a cube around the lens, then every pixel looks up the direction that its lens sends it to. */
export interface Eyes {
  /** draws the picture of lens i, `wide` pixels across. `place`: the lens, looking along -z with y at the top of the picture */
  readonly see: (i: number, scene: Scene, place: Matrix4, wide: number) => void
  /** puts the last picture of lens i into the viewport */
  readonly lay: (i: number, share: number) => void
  readonly stop: () => void
}

const NEAR = 0.004
const FAR = 12
/** spare pixels around each side, so that the filter never leaves it */
const PAD = 2

type Way = readonly [number, number, number]
/** right, up and forward of each side of the cube: front, right, left, up, down */
const SIDES: readonly (readonly [Way, Way, Way])[] = [
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, -1],
  ],
  [
    [0, 0, 1],
    [0, 1, 0],
    [1, 0, 0],
  ],
  [
    [0, 0, -1],
    [0, 1, 0],
    [-1, 0, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, -1, 0],
  ],
]
const TURNS = SIDES.map(([right, up, forward]) =>
  new Matrix4().makeBasis(
    new Vector3(...right),
    new Vector3(...up),
    new Vector3(...forward).negate()
  )
)

const VERTEX = `
varying vec2 at;
void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const LOOK = `
varying vec2 at;
uniform sampler2D f0, f1, f2, f3, f4;
uniform vec2 px;
uniform float halfH, circle, edgeLight, side;
vec2 on(vec2 p) { return (p * 0.5 * side + 0.5 * side + ${PAD}.0) / (side + ${2 * PAD}.0); }
vec3 look(vec3 d) {
  vec3 a = abs(d);
  if (d.z < 0.0 && a.z >= a.x && a.z >= a.y) return texture2D(f0, on(vec2(d.x, d.y) / a.z)).rgb;
  if (a.x >= a.y) return d.x > 0.0 ? texture2D(f1, on(vec2(d.z, d.y) / a.x)).rgb : texture2D(f2, on(vec2(-d.z, d.y) / a.x)).rgb;
  return d.y > 0.0 ? texture2D(f3, on(vec2(d.x, d.z) / a.y)).rgb : texture2D(f4, on(vec2(d.x, -d.z) / a.y)).rgb;
}
vec3 tone(vec3 c) {
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float p = max(c.r, max(c.g, c.b));
  if (p < 0.76) return c;
  float n = 1.0 - 0.0576 / (p + 0.24 - 0.76);
  c *= n / p;
  return mix(c, vec3(n), 1.0 - 1.0 / (0.15 * (p - n) + 1.0));
}
vec3 encode(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  vec2 o = (at - 0.5) * px;
  float r = length(o), t = r / (px.x * 0.5) * halfH, soft = max(fwidth(t), 0.004);
  vec3 c = vec3(0.0);
  if (t < circle + soft) {
    c = look(vec3(o * (r > 1e-4 ? sin(t) / r : 0.0), -cos(t)));
    float e = clamp(t / circle, 0.0, 1.0);
    c *= mix(1.0, edgeLight, e * e * e * e) * (1.0 - smoothstep(circle - soft, circle + soft, t));
  }
  gl_FragColor = vec4(encode(clamp(tone(c), 0.0, 1.0)), 1.0);
}`

const LAY = `
varying vec2 at;
uniform sampler2D map;
uniform float share;
void main() { gl_FragColor = vec4(texture2D(map, at).rgb * share, share); }`

export const makeEyes = (
  renderer: WebGLRenderer,
  lens: Lens,
  count: number
): Eyes => {
  const [w, h] = lens.px as [number, number]
  const sides = SIDES.map(
    () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
  )
  const pictures = Array.from(
    { length: count },
    () => new WebGLRenderTarget(1, 1, { depthBuffer: false })
  )
  const camera = new PerspectiveCamera()
  camera.matrixAutoUpdate = false
  const look = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: LOOK,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...Object.fromEntries(
        sides.map(({ texture }, i) => [`f${i}`, { value: texture }])
      ),
      px: { value: new Vector2(w, h) },
      halfH: { value: lens.halfH },
      circle: { value: lens.circle },
      edgeLight: { value: lens.edgeLight },
      side: { value: 1 },
    },
  })
  const lay = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: LAY,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: { map: { value: null }, share: { value: 1 } },
  })
  const sheet = new Mesh(new PlaneGeometry(2, 2), look)
  sheet.frustumCulled = false
  const flat = new Scene().add(sheet)
  const straight = new OrthographicCamera(-1, 1, 1, -1, 0, 1)

  return {
    see: (i, scene, place, wide) => {
      const picture = pictures[i]
      const across = Math.max(16, Math.round(wide))
      picture.setSize(across, Math.round((across * h) / w))
      // the sides are twice as fine as the picture
      const fine = across / lens.halfH
      const side =
        [192, 256, 384, 512, 768, 1024].find((n) => n >= fine * 0.92) ?? 1024
      const half = NEAR * (1 + (2 * PAD) / side)
      camera.projectionMatrix.makePerspective(
        -half,
        half,
        half,
        -half,
        NEAR,
        FAR
      )
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      for (const f of lens.faces) {
        const target = sides[f]
        target.setSize(side + 2 * PAD, side + 2 * PAD)
        camera.matrix.multiplyMatrices(place, TURNS[f])
        camera.updateMatrixWorld(true)
        renderer.setRenderTarget(target)
        renderer.clear()
        renderer.render(scene, camera)
      }
      look.uniforms.side.value = side
      sheet.material = look
      renderer.setRenderTarget(picture)
      renderer.render(flat, straight)
      renderer.setRenderTarget(null)
    },
    lay: (i, share) => {
      lay.uniforms.map.value = pictures[i].texture
      lay.uniforms.share.value = share
      sheet.material = lay
      renderer.render(flat, straight)
    },
    stop: () => {
      for (const target of [...sides, ...pictures]) target.dispose()
      sheet.geometry.dispose()
      look.dispose()
      lay.dispose()
    },
  }
}
