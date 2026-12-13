export type Role = 'students' | 'companies' | 'mentors';

export type Me = { role: Role; id: number; name: string; key: string; photo?: string; banner?: string };

export type Person = { id: number; name: string; photo?: string; banner?: string };

export type Company = Person & { website?: string };

export type Mentor = Person & {
  companyId: number;
  specialty: string;
  free: string[];
  available: boolean;
};

export type OfferKind = 'workshop' | 'internship' | 'event';

export type Offer = {
  id: number;
  companyId: number;
  title: string;
  kind: OfferKind;
  topic: string;
  location: string;
  schedule: string;
  deadline: string;
  eligibility: string;
  benefit: string;
  description: string;
  capacity: number;
  pairs: boolean;
  selective: boolean;
  question: string;
  art: string;
  left: number;
};

export type AppStatus =
  | 'submitted'
  | 'accepted'
  | 'registered'
  | 'invited'
  | 'declined'
  | 'withdrawn';

export type Note = {
  id: number;
  mentorId: number;
  studentId?: number;
  roomId?: number;
  date: string;
  text?: string;
};

export type PortfolioSnapshot = {
  studentId: number;
  school: string;
  bio: string;
  tags: string[];
  interests: string[];
  projects: ProfileProject[];
};

export type Application = {
  id: number;
  studentId: number;
  partnerId: number | null;
  offerId: number;
  answer: string;
  created: string;
  status: AppStatus;
  shareNotes?: boolean;
  roomId?: number;
  feedback?: string;
  delivered?: boolean;
  attachment?: { title: string; body: string; revision?: string };
  notes?: Note[];
  portfolios?: PortfolioSnapshot[];
};

export type ChatMessage = { author: string; text: string; date: string };

export type Room = {
  id: number;
  mentorId: number;
  students: number[];
  title: string;
  body: string;
  messages: ChatMessage[];
  portfolios?: PortfolioSnapshot[];
  time?: string;
  confirmed?: boolean;
  revision?: string;
  reason?: string;
};

export type Project = {
  id: number;
  studentId?: number;
  title: string;
  body: string;
  question: string;
};

export type Competition = {
  id: number;
  companyId: number;
  title: string;
  topic?: string;
  winner?: number;
  finished?: boolean;
};

export type AdviceRequest = {
  id: number;
  projectId: number;
  competitionId?: number;
  roomId?: number;
  feedback?: string;
};

export type DailyQuestion = {
  id: string;
  prompt: string;
  code: string;
  options: string[];
  difficulty: string;
  topic: string;
  answer?: number;
  explain?: string;
};

export type DailyShare = { count: number; share: number };

export type DailyView = {
  date: string;
  question: DailyQuestion;
  mine: { choice: number; correct: boolean } | null;
  distribution: DailyShare[] | null;
  streak: number;
  correct: number;
};

export type DailyReportRow = {
  studentId: number;
  recent: { date: string; correct: boolean; prompt: string }[];
};

export type ProfileProject = { id: number; title: string; body: string; url: string };

export type StudentProfile = {
  bio: string;
  school: string;
  tags: string[];
  interests: string[];
  projects: ProfileProject[];
};

export type Snapshot = {
  version: number;
  profile?: StudentProfile;
  me: Me;
  students: Person[];
  saved: number[];
  companies: Company[];
  mentors: Mentor[];
  offers: Offer[];
  applications: Application[];
  notes: Note[];
  rooms: Room[];
  requests: AdviceRequest[];
  projects: Project[];
  competitions: Competition[];
  daily?: DailyView;
  dailyReport?: DailyReportRow[];
};

export type ActionBody = Record<string, string | string[] | number | boolean | undefined>;

export function byId<T extends { id: number }>(list: T[] | undefined, id: number | null | undefined) {
  if (id == null || !list) return undefined;
  return list.find((item) => item.id === Number(id));
}
