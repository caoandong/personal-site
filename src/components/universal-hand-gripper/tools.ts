/** the robot arms whose gripper the front can copy */
export const TOOLS = ['piper', 'metal', 'yam'] as const
export type Tool = (typeof TOOLS)[number]

export const NAMES: Readonly<Record<Tool, string>> = {
  piper: 'PiPER',
  metal: 'Metal',
  yam: 'YAM',
}
