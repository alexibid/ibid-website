export interface PictureSources {
  readonly src: string;
  readonly srcset: string;
}

export interface PictureTarget {
  readonly widthPx: number;
  readonly pixelRatio: number;
}

interface Candidate {
  readonly url: string;
  readonly unit: 'w' | 'x';
  readonly value: number;
}

export function pickPictureUrl(sources: PictureSources, target: PictureTarget): string {
  const candidates = parseCandidates(sources.srcset);
  const widths = candidates.filter(candidate => candidate.unit === 'w');
  if (widths.length > 0) return closestUp(widths, target.widthPx * target.pixelRatio);
  if (candidates.length > 0) return closestUp(candidates, target.pixelRatio);
  return sources.src;
}

function parseCandidates(srcset: string): readonly Candidate[] {
  return srcset.split(',').flatMap(entry => candidateOf(entry.trim()));
}

function candidateOf(entry: string): readonly Candidate[] {
  const [url = '', descriptor = '1x'] = entry.split(/\s+/);
  const match = /^(\d+(?:\.\d+)?)([wx])$/.exec(descriptor);
  if (url === '' || match === null) return [];
  return [{ url, unit: match[2] === 'w' ? 'w' : 'x', value: Number(match[1]) }];
}

function closestUp(candidates: readonly Candidate[], wanted: number): string {
  const fitting = candidates.filter(candidate => candidate.value >= wanted);
  if (fitting.length === 0) return largestOf(candidates).url;
  return fitting.reduce((best, candidate) => candidate.value < best.value ? candidate : best).url;
}

function largestOf(candidates: readonly Candidate[]): Candidate {
  return candidates.reduce((best, candidate) => candidate.value > best.value ? candidate : best);
}
