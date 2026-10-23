export type Mood =
'idle' |
'hop' |
'fly' |
'hover' |
'wave' |
'dance' |
'talk' |
'think' |
'happy' |
'alert' |
'error' |
'sleep' |
'look' |
'ruffle';

export type Facing = 'l' | 'r';

export type AraForce = 'greet' | 'alert' | 'think' | 'happy' | 'error' | null;

/** Position (coin bas-gauche du sprite) où l'ara se pose : x depuis la gauche, y au-dessus du sol. */
export type Perch = {x: number;y: number;};