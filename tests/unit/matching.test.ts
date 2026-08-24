import { describe, it, expect } from 'vitest';
import { computeMatchScore, MATCH_THRESHOLD, keywordSimilarity, type MatchableReport } from '@/lib/matching';

function mk(over: Partial<MatchableReport>): MatchableReport {
  return {
    id: 'id',
    kind: 'LOST',
    title: 'Black Samsung Galaxy phone',
    description: 'Lost my Samsung Galaxy A54 near Mall Road central market',
    color: 'black',
    brand: 'Samsung',
    model: 'Galaxy A54',
    distinguishing: 'sticker on the back',
    categorySlug: 'electronics',
    approxLat: 31.1054,
    approxLng: 77.172,
    city: 'Shimla',
    eventDate: new Date('2026-08-20T10:00:00Z'),
    ...over,
  };
}

describe('matching engine', () => {
  it('matches near-identical lost/found pairs above threshold', () => {
    const lost = mk({});
    const found = mk({
      id: 'found',
      kind: 'FOUND',
      title: 'Samsung mobile found near Mall Road',
      description: 'Found a black Samsung smartphone near the central market benches',
      distinguishing: 'has sticker',
    });
    const { score, reasons } = computeMatchScore(lost, found);
    expect(score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
    expect(reasons.length).toBeGreaterThan(0);
  });

  it('scores zero for different categories', () => {
    const lost = mk({});
    const found = mk({ id: 'f', kind: 'FOUND', categorySlug: 'wallet' });
    expect(computeMatchScore(lost, found).score).toBe(0);
  });

  it('scores zero when both are LOST', () => {
    const a = mk({});
    const b = mk({ id: 'b' });
    expect(computeMatchScore(a, b).score).toBe(0);
  });

  it('rewards shared brand and model', () => {
    const lost = mk({
      brand: 'Apple',
      model: 'iPhone 13',
      title: 'iPhone 13 lost',
      description: 'lost iphone near ridge',
      color: null,
      distinguishing: null,
    });
    const found = mk({
      id: 'f',
      kind: 'FOUND',
      brand: 'Apple',
      model: 'iPhone 13',
      color: null,
      distinguishing: null,
      title: 'iPhone found at ridge',
      description: 'found an iphone near the ridge',
    });
    const { score, reasons } = computeMatchScore(lost, found);
    expect(reasons).toContain('Same brand');
    expect(reasons).toContain('Same model');
    expect(score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
  });

  it('heavily discounts far-away reports', () => {
    const lost = mk({});
    const found = mk({
      id: 'f',
      kind: 'FOUND',
      approxLat: 28.61,
      approxLng: 77.21,
      city: 'Delhi',
      title: 'Samsung mobile found',
      description: 'Found Samsung handset far away',
      brand: null,
      model: null,
      color: null,
      distinguishing: null,
    });
    const { score } = computeMatchScore(lost, found);
    expect(score).toBeLessThan(MATCH_THRESHOLD);
  });

  it('uses synonym bridging for mobile/phone wording', () => {
    const sim = keywordSimilarity(
      mk({ title: 'lost mobile', description: 'lost my mobile near mall', brand: null, model: null, color: null, distinguishing: null }),
      mk({ kind: 'FOUND', title: 'found smartphone', description: 'found a smartphone near mall', brand: null, model: null, color: null, distinguishing: null }),
    );
    expect(sim).toBeGreaterThanOrEqual(0.3);
  });
});
