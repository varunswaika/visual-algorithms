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
 * The counts stay small, since they hold up the first frame (fluid and
 * reaction-diffusion take about half and a third of a second).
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
