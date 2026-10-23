export type MotionPresetKey =
'wave' |
'tap' |
'drop' |
'guard' |
'weigh' |
'lounge' |
'unroll' |
'present' |
'ponder' |
'cheer' |
'brief' |
'stand' |
'heart' |
'invite';

export type AccentKey = 'brand' | 'mane' | 'leaf' | 'berry' | 'violet';

export interface MascotSituation {
  id: string;
  /** Name of the pose itself, e.g. "Mor Calculateur" */
  name: string;
  /** The product surface this derivative belongs to */
  tool: string;
  description: string;
  image: string;
  motion: MotionPresetKey;
  accent: AccentKey;
  /** Short label describing the looping animation */
  loop: string;
}