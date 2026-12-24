import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  Scene,
} from 'three'

/** light for the reflections: a bright room with one large soft lamp above and two strips at the sides */
export const studio = (): Scene => {
  const scene = new Scene()
  const box = new BoxGeometry()
  const panel = (
    light: number,
    size: readonly [number, number, number],
    place: readonly [number, number, number]
  ): void => {
    const lamp = new Mesh(
      box,
      new MeshBasicMaterial({ color: new Color().setScalar(light) })
    )
    lamp.scale.set(...size)
    lamp.position.set(...place)
    scene.add(lamp)
  }
  const room = new Mesh(
    box,
    new MeshBasicMaterial({
      color: new Color().setScalar(0.62),
      side: BackSide,
    })
  )
  room.scale.setScalar(20)
  scene.add(room)
  panel(5.5, [9, 0.2, 7], [-1, 9.4, 2])
  panel(3.2, [0.2, 7, 5], [-9.4, 1.5, 3])
  panel(2.2, [0.2, 8, 2.4], [9.4, 1, 4])
  panel(1.4, [8, 3, 0.2], [0, 2, 9.6])
  panel(0.42, [14, 0.2, 14], [0, -9.4, 0])
  return scene
}
