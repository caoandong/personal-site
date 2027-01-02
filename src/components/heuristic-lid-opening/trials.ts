/** How far a try can get. Each step includes the ones before it. */
export const STEPS = [
  'Finds the box',
  'Holds it',
  'Slides it into reach',
  'Reaches the tab',
  'Grips the tab',
  'Pops the lid',
  'Lid flat open',
]

export interface Trial {
  /** The furthest step it reached, counted from 1. */
  reached: number
  what: string
  next: string
  /** Lines of the policy that changed between this try and the next. */
  lines?: number
  diff?: [before: string, after: string]
  /** Real footage, with the second its poster shows. */
  film?: [name: string, at: number]
  /** A real photo, where no film is on hand. */
  photo?: string
}

/**
 * The 15 tries on the real robot, from data/sim2real_gap_ledger.jsonl and the release diffs in
 * https://github.com/caoandong/bimanual_hl.
 */
export const TRIALS: Trial[] = [
  {
    reached: 1,
    what: 'Shoved the box 4 cm.',
    next: 'Aim the left hand by camera.',
    lines: 684,
    film: ['trial-01', 4.2],
  },
  {
    reached: 1,
    what: 'Missed the box again.',
    next: 'Measure the real tab again.',
    lines: 308,
  },
  {
    reached: 2,
    what: 'Held it, but couldn’t reach.',
    next: 'Let the left hand tilt to reach lower.',
    lines: 11,
  },
  {
    reached: 3,
    what: 'Held it, then asked the right hand to close too fast.',
    next: 'Close the right hand at half speed.',
    lines: 78,
    photo: 'trial-04',
  },
  {
    reached: 4,
    what: 'Reached the tab and lost sight of it.',
    next: 'Ignore the left fingers in the right camera.',
    lines: 13,
    photo: 'trial-05',
  },
  {
    reached: 4,
    what: 'Stopped with the arms 0.3 mm too close.',
    next: 'Come in at an angle, clear of the other arm.',
    lines: 127,
  },
  {
    reached: 4,
    what: 'Bit the air six times.',
    next: 'Give the fingertip its real shape.',
    lines: 55,
    diff: ['toe = [-10.67, 0., …]', 'toe = [-2.0, 0., … - 3.7]'],
  },
  {
    reached: 5,
    what: 'Touched the tab for the first time.',
    next: 'Reach deeper and squeeze less.',
    lines: 24,
  },
  {
    reached: 5,
    what: 'Gripped the tab and tore off it.',
    next: 'Pull back less and lift at once.',
    lines: 37,
    photo: 'trial-09',
  },
  {
    reached: 5,
    what: 'Slid up and off the tab.',
    next: 'Turn the wrist 90°.',
    lines: 109,
    diff: ['"latch_roll_deg": 0', '"latch_roll_deg": 90'],
    film: ['trial-10', 4.2],
  },
  {
    reached: 1,
    what: 'Needed a pose 0.2 mm out of its reach.',
    next: 'None. Same code again.',
  },
  {
    reached: 3,
    what: 'Turned the wrist, but found no path to the tab.',
    next: 'Take a detour the arm can follow.',
    lines: 18,
  },
  {
    reached: 6,
    what: 'Popped the lid, then let it fall shut.',
    next: 'Loosen the grip while the lid swings.',
    lines: 29,
    diff: ['"sweep_gap_mm": 30.0', '"sweep_gap_mm": 33.5'],
    film: ['trial-13', 3.2],
  },
  {
    reached: 7,
    what: 'Opened it flat.',
    next: 'None. The code is frozen.',
    film: ['opening-film', 5.6],
  },
  {
    reached: 7,
    what: 'Opened it again. Same code.',
    next: 'None. The code is frozen.',
  },
]
