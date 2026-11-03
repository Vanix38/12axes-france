import { describe, expect, it } from 'vitest';
import { FR2027_CANDIDATE_COUNT, rankPresidentielle2027 } from './rankPresidentielle2027';
import type { Axis, AxisResult } from '../types/quiz';

const axes: Axis[] = [{ id: 'estrutura', label: 'S', leftPole: 'L', rightPole: 'R', leftColor: '#000', rightColor: '#fff' }];
const results = new Map<string, AxisResult>([
  [
    'estrutura',
    {
      axisId: 'estrutura',
      label: 'S',
      leftPole: 'L',
      rightPole: 'R',
      leftPercent: 50,
      rightPercent: 50,
      dominantPole: 'L',
      intensity: ''
    }
  ]
]);

describe('rankPresidentielle2027', () => {
  it('classe tous les candidats du manifest', () => {
    const ranked = rankPresidentielle2027(axes, results);
    expect(ranked.length).toBe(FR2027_CANDIDATE_COUNT);
    expect(ranked[0].compatibility).toBeGreaterThanOrEqual(ranked[ranked.length - 1].compatibility);
  });
});
