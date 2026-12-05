// Where each demo opens: on a finished run, or a telling moment of one, never
// on its starting state.
import { describe, expect, it } from 'vitest';
import { parseRle, parseRule, placePattern, stepLife } from '../core/automata/life';
import { seeded } from '../core/random';
import { createDiscs, gridFor, stepDiscs } from '../core/sim/collisions';
import { LIFE_PATTERN_KEYS, OPENING_TICKS, openingPosition, openingTicks } from './opening';

describe('replayed traces', () => {
  it('open finished the first time', () => {
    expect(openingPosition(127, undefined, false)).toBe(127);
  });

  it('show new input at its start, before it runs', () => {
    expect(openingPosition(127, undefined, true)).toBe(0);
  });

  it('keep a position the demo names', () => {
    expect(openingPosition(200, 80, false)).toBe(80);
    expect(openingPosition(36, 0, true)).toBe(0);
  });
});

describe('simulations open well into their run', () => {
  it('the Gosper glider gun has fired gliders', () => {
    // The Life demo's opening pattern: its grid, edges and placement.
    const cols = 96;
    const rows = 72;
    const gun =
      '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!';
    let cells = new Uint8Array(cols * rows);
    placePattern(cells, cols, rows, parseRle(gun), cols * 0.3, rows * 0.2);
    let next = new Uint8Array(cells.length);
    const rule = parseRule('B3/S23');
    const start = cells.reduce((sum, c) => sum + c, 0);
    let population = start;
    for (let g = 0; g < OPENING_TICKS.life; g++) {
      population = stepLife(cells, next, cols, rows, rule, false);
      [cells, next] = [next, cells];
    }
    // A glider is five cells, and the gun fires one every 30 generations.
    expect(population).toBeGreaterThanOrEqual(start + 3 * 5);
  });

  it('the discs have mixed, so their speeds are no longer all the same', () => {
    // The Elastic collisions demo's defaults: every disc starts at speed 120.
    const discs = createDiscs(400, 800, 600, 7, 1, 120, seeded(5));
    const grid = gridFor(discs);
    const counts = { candidates: 0, contacts: 0 };
    const params = { gravity: 0, restitution: 1, brute: false };
    const spread = () => {
      const speeds = Array.from({ length: discs.n }, (_, i) =>
        Math.hypot(discs.vx[i], discs.vy[i]),
      );
      const mean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
      return Math.sqrt(speeds.reduce((a, s) => a + (s - mean) ** 2, 0) / speeds.length) / mean;
    };
    expect(spread()).toBeLessThan(1e-9);
    for (let k = 0; k < OPENING_TICKS.collisions; k++)
      stepDiscs(discs, params, grid, 1 / 120, counts);
    expect(spread()).toBeGreaterThan(0.3);
  });
});

describe('Life opens a shared or hand-drawn pattern at generation 0', () => {
  const ticks = (hash: string) =>
    openingTicks(new URLSearchParams(hash), LIFE_PATTERN_KEYS, OPENING_TICKS.life);

  it('runs the default gun ahead', () => {
    expect(ticks('')).toBe(OPENING_TICKS.life);
    // Speed is not part of the pattern.
    expect(ticks('speed=2')).toBe(OPENING_TICKS.life);
  });

  it('shows a drawn or shared pattern as it was made', () => {
    expect(ticks('preset=custom&cells=AAAB')).toBe(0);
    expect(ticks('preset=glider')).toBe(0);
    expect(ticks('rule=highlife')).toBe(0);
    expect(ticks('seed=7')).toBe(0);
  });
});
