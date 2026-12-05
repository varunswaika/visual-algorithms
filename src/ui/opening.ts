/**
 * Where each demo opens: on a finished run, or a telling moment of one, never on
 * its starting state. Restart, Step back, Play and Step forward replay it from
 * the start. Kept free of the DOM so the tests can read it.
 */

/**
 * Where a replayed trace sits after `setLength`. A demo that names a position
 * keeps it. Otherwise the first trace opens finished, and a later one (new
 * input) opens at its start, so the visitor sees it before it runs.
 */
export const openingPosition = (length: number, at: number | undefined, opened: boolean): number =>
  at ?? (opened ? 0 : length);

/**
 * Steps each simulation runs, unseen and all at once, before its first picture,
 * so it opens well into its run. Nothing moves until the visitor presses Play.
 * The steps run in short slices across frames, so the first picture can be
 * the starting state for a moment before the opening replaces it.
 */
export const OPENING_TICKS = {
  /** 10 a second: the gun has fired a stream of gliders. */
  life: 120,
  /** 60 a second: the seeds have grown into spots that are starting to split. */
  'reaction-diffusion': 200,
  /** 60 a second: the scattered birds have formed flocks. */
  boids: 360,
  /** 60 a second: the galaxy has started to wind into arms. */
  'n-body': 180,
  /** 120 a second: the neat rows have mixed and the speeds have spread out. */
  collisions: 480,
  /** 60 a second: the cloth has dropped and hangs from its pins. */
  cloth: 120,
  /** 60 a second: the two jets of dye have met in the middle. */
  fluid: 150,
  /** 60 a second: the blobs have drifted into each other. */
  metaballs: 150,
} as const;

/**
 * Steps to run before the first picture. A link that names any of `keys` (the
 * settings that make the starting state, such as a hand-drawn pattern) opens
 * on that state as it was shared; only the default example opens advanced.
 */
export const openingTicks = (
  params: URLSearchParams,
  keys: readonly string[],
  ticks: number,
): number => (keys.some((key) => params.has(key)) ? 0 : ticks);

/** The Life settings that make its starting pattern. */
export const LIFE_PATTERN_KEYS = ['preset', 'rule', 'wrap', 'cells', 'seed'] as const;
