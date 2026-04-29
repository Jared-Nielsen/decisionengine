import type { EchoTag, SiteTag, MatchStatus } from '../types';

function normalizeTagName(raw: string): string {
  return raw.toUpperCase().replace(/[._\-\/\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

export interface TagMatchScore {
  echoTagId: string;
  score: number;
  matchedKeywords: string[];
}

// Returns a 0–100 score for how well a site tag matches an echo tag.
// Score = (matched_keywords / total_keywords) * 100 with a bonus when the
// site tag name is unusually short (reducing false-positive risk).
export function scoreTagMatch(siteTag: SiteTag, echoTag: EchoTag): TagMatchScore {
  const normName = normalizeTagName(siteTag.tagName);
  const normDesc = siteTag.description ? normalizeTagName(siteTag.description) : '';
  const combined = normName + ' ' + normDesc;

  const matched: string[] = [];
  for (const kw of echoTag.keywords) {
    // Word-boundary-aware: the keyword must appear as a complete token or
    // at a separator boundary to avoid 'S1' matching inside 'SUCTION'.
    const re = new RegExp(`(^|\\s)${kw}(\\s|$)`);
    if (re.test(combined)) {
      matched.push(kw);
    }
  }

  const total = echoTag.keywords.length;
  const score = total === 0 ? 0 : Math.round((matched.length / total) * 100);
  return { echoTagId: echoTag.id, score, matchedKeywords: matched };
}

export function statusFromScore(score: number): MatchStatus {
  if (score >= 60) return 'matched';
  if (score >= 35) return 'fuzzy_match';
  return 'missing';
}

// Find the best-matching echo tag for a given site tag.
// Returns undefined if no echo tag scores above the fuzzy threshold.
export function findBestMatch(
  siteTag: SiteTag,
  echoTags: EchoTag[],
): { echoTag: EchoTag; score: number } | undefined {
  let best: { echoTag: EchoTag; score: number } | undefined;
  for (const et of echoTags) {
    const { score } = scoreTagMatch(siteTag, et);
    if (!best || score > best.score) {
      best = { echoTag: et, score };
    }
  }
  if (!best || best.score < 35) return undefined;
  return best;
}

// For each echo tag, find the best-matching site tag (if any).
export function matchEchoTagsToSite(
  echoTags: EchoTag[],
  siteTags: SiteTag[],
): Map<string, { siteTag: SiteTag; score: number }> {
  const result = new Map<string, { siteTag: SiteTag; score: number }>();

  for (const et of echoTags) {
    let best: { siteTag: SiteTag; score: number } | undefined;
    for (const st of siteTags) {
      const { score } = scoreTagMatch(st, et);
      if (!best || score > best.score) {
        best = { siteTag: st, score };
      }
    }
    if (best && best.score >= 35) {
      result.set(et.id, best);
    }
  }
  return result;
}
