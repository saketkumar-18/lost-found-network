export interface MatchableReport {
  id: string;
  kind: 'LOST' | 'FOUND';
  title: string;
  description: string;
  color: string | null;
  brand: string | null;
  model: string | null;
  distinguishing: string | null;
  categorySlug: string;
  approxLat: number;
  approxLng: number;
  city: string;
  eventDate: Date;
}

export interface MatchScore {
  score: number;
  reasons: string[];
}

const STOPWORDS = new Set([
  'the', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'near', 'my', 'is', 'it',
  'was', 'with', 'has', 'have', 'for', 'this', 'that', 'around', 'from',
  'some', 'had', 'by', 'please', 'contact', 'them', 'then',
]);

const SYNONYM_GROUPS: string[][] = [
  ['mobile', 'phone', 'smartphone', 'cellphone', 'device'],
  ['bag', 'bagpack', 'backpack', 'pack'],
  ['wallet', 'purse'],
  ['keys', 'key', 'keychain'],
  ['cycle', 'bike', 'bicycle', 'scooter'],
  ['dog', 'puppy', 'pup', 'pet'],
  ['cat', 'kitten', 'kitty'],
  ['spectacles', 'glasses', 'spectacle'],
  ['licence', 'license'],
  ['watch', 'wristwatch', 'timepiece'],
  ['jewellery', 'jewelry'],
];

export function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t)),
  );
}

function synonymWeightOf(token: string, tokensB: Set<string>): number {
  for (const group of SYNONYM_GROUPS) {
    if (group.includes(token) && group.some((s) => tokensB.has(s))) return 0.75;
  }
  return 0;
}

export function keywordSimilarity(a: MatchableReport, b: MatchableReport): number {
  const tokensA = tokenize(`${a.title} ${a.description} ${a.distinguishing ?? ''}`);
  const tokensB = tokenize(`${b.title} ${b.description} ${b.distinguishing ?? ''}`);
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let hits = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) {
      hits += 1;
    } else {
      hits += synonymWeightOf(t, tokensB);
    }
  }
  const smaller = Math.min(tokensA.size, tokensB.size);
  return Math.min(1, hits / smaller);
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function computeMatchScore(lost: MatchableReport, found: MatchableReport): MatchScore {
  if (lost.kind !== 'LOST' || found.kind !== 'FOUND') return { score: 0, reasons: [] };
  if (lost.categorySlug !== found.categorySlug) return { score: 0, reasons: [] };

  const reasons: string[] = [];
  let score = 0;

  score += 0.2;
  reasons.push('Same category');

  if (lost.city.toLowerCase() === found.city.toLowerCase()) score += 0.05;

  if (lost.brand && lost.brand.toLowerCase() === (found.brand ?? '').toLowerCase()) {
    score += 0.15;
    reasons.push('Same brand');
  }
  if (lost.model && lost.model.toLowerCase() === (found.model ?? '').toLowerCase()) {
    score += 0.1;
    reasons.push('Same model');
  }
  if (lost.color && lost.color.toLowerCase() === (found.color ?? '').toLowerCase()) {
    score += 0.05;
    reasons.push('Same colour');
  }

  const sim = keywordSimilarity(lost, found);
  if (sim >= 0.25) {
    score += 0.3 * sim;
    reasons.push('Similar keywords in description');
  }

  const distanceKm = haversineKm(lost.approxLat, lost.approxLng, found.approxLat, found.approxLng);
  if (distanceKm <= 1) {
    score += 0.1;
    reasons.push('Very close locations');
  } else if (distanceKm <= 5) {
    score += 0.07;
    reasons.push('Nearby locations');
  } else if (distanceKm <= 15) {
    score += 0.03;
  }
  const distFactor = distanceKm <= 5 ? 1 : distanceKm <= 25 ? 0.95 : distanceKm <= 50 ? 0.75 : 0.5;

  const foundTime = found.eventDate.getTime();
  const lostTime = lost.eventDate.getTime();
  const dayDiff = Math.abs(foundTime - lostTime) / 86400000;
  if (foundTime >= lostTime - 7 * 86400000) {
    if (dayDiff <= 3) {
      score += 0.1;
      reasons.push('Reported within 3 days');
    } else if (dayDiff <= 10) {
      score += 0.05;
    }
  }

  return { score: Math.min(1, score * distFactor), reasons: [...new Set(reasons)] };
}

export const MATCH_THRESHOLD = 0.35;
