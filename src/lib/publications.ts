import data from '../data/publications.json';

export interface Publication {
  id: string;
  title: string;
  label?: string;
  authors: string[];
  venue: string;
  year?: number;
  date: string;
  arxiv?: string;
  pdf?: string;
  link: string;
  scholar: string;
  hidden?: boolean;
}

/** 'Other' has no venue (a poster, a report): listed under All only. */
export type Kind = 'Published' | 'Workshop' | 'Preprint' | 'Software' | 'Other';

export function kindOf(p: Publication): Kind {
  if (p.label === 'Software') return 'Software';
  if (!p.venue) return 'Other';
  if (/arxiv|preprint/i.test(p.venue)) return 'Preprint';
  if (/workshop|EWRL/i.test(p.venue)) return 'Workshop';
  return 'Published';
}

/** Short venue for chips: "ICLR", "RLC Workshop", "Preprint", else the venue as written. */
export function shortVenue(p: Publication): string {
  const v = p.venue;
  const known: [RegExp, string][] = [
    [/ICLR.*Workshop|Workshop.*ICLR/i, 'ICLR Workshop'],
    [/RLC.*Workshop|Workshop.*RLC/i, 'RLC Workshop'],
    [/EWRL|European Workshop on Reinforcement Learning/i, 'EWRL'],
    [/Workshop/i, 'Workshop'],
    [/International Conference on Learning Representations|\bICLR\b/i, 'ICLR'],
    [/International Conference on Machine Learning|\bICML\b/i, 'ICML'],
    [/Neural Information Processing|NeurIPS/i, 'NeurIPS'],
    [/Asian Conference on Machine Learning|\bACML\b/i, 'ACML'],
    [/Reinforcement Learning Journal|\bRLC\b/i, 'RLC'],
    [/arXiv|preprint/i, 'Preprint'],
  ];
  return known.find(([re]) => re.test(v))?.[1] ?? v;
}

const me = /^(W\.? Radji|Waris Radji)$/;
export const isMe = (author: string) => me.test(author);

export const scholar = {
  updated: data.updated,
  profile: data.profile,
};

/** Newest first: by year, then by date (the sync script writes them in this order too). */
export const publications: Publication[] = (data.papers as Publication[])
  .filter((p) => !p.hidden)
  .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || b.date.localeCompare(a.date));
