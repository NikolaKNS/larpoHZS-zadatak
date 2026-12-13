import type { AppStatus, Offer, OfferKind } from './types';

export const kinds: Record<OfferKind, string> = {
  workshop: 'Radionica',
  internship: 'Praksa',
  event: 'Događaj',
};

export const categories: { kind: '' | OfferKind; label: string }[] = [
  { kind: '', label: 'Sve' },
  { kind: 'workshop', label: 'Radionice' },
  { kind: 'internship', label: 'Prakse' },
  { kind: 'event', label: 'Događaji' },
];

export const statuses: Record<AppStatus, string> = {
  submitted: 'Na pregledu',
  accepted: 'Prihvaćeno',
  registered: 'Mesto je potvrđeno',
  invited: 'Čeka se potvrda para',
  declined: 'Nije odabrano',
  withdrawn: 'Povučeno',
};

export const roleLabels = {
  students: 'Učenici',
  companies: 'Kompanije',
  mentors: 'Mentori',
} as const;

export const portfolioNotice =
  'Uz prijavu kompanija dobija kopiju tvog profila i projekata iz odeljka „Moji projekti“. Ako ti dodeli mentora, i on dobija kopiju.';

export function openOffer(offer: { closed?: boolean; deadline: string }) {
  return !offer.closed && Date.parse(offer.deadline) > Date.now();
}

export function unavailable(offer: Offer) {
  if (!openOffer(offer)) return 'Rok za prijavu je istekao.';
  if (offer.left < 1) return 'Sva mesta su popunjena.';
  return '';
}

export function places(number: number) {
  return number + (number % 10 === 1 && number % 100 !== 11 ? ' mesto' : ' mesta');
}

export function dayLabel(iso: string) {
  const [year, month, day] = String(iso).split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('sr-Latn-RS', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function answersLabel(count: number) {
  return count + (count % 10 === 1 && count % 100 !== 11 ? ' odgovor' : ' odgovora') + ' danas';
}

export function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return date.toLocaleString('sr-Latn-RS', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Europe/Belgrade',
    });
  } catch {
    return date.toLocaleString();
  }
}

export function names(people: { id: number; name: string }[], ids: (number | null | undefined)[]) {
  return ids
    .filter((id): id is number => typeof id === 'number' && id > 0)
    .map((id) => people.find((person) => person.id === id)?.name || 'Učenik')
    .join(' i ');
}
