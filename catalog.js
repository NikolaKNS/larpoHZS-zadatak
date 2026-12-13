const seed = require('./seed');

// Titles and the invented company from the previous demo catalog.
const legacyOfferTitles = new Set([
  'Dizajn video-igara',
  'Praksa iz veb razvoja',
  'Lov na bagove',
]);
const legacyCompanyNames = new Set(['Most Softver']);
const legacyCompetitionTitles = new Set(['Ideja bez granica']);

function needsLegacyMigration(data) {
  if (!data) return false;
  return (
    (data.companies || []).some((company) => legacyCompanyNames.has(company.name)) ||
    (data.offers || []).some((offer) => legacyOfferTitles.has(offer.title)) ||
    (data.competitions || []).some((competition) => legacyCompetitionTitles.has(competition.title))
  );
}

function claimer(reserved) {
  const taken = new Set(reserved);
  let cursor = taken.size ? Math.max(...taken) : 0;
  return (preferred) => {
    let id = preferred;
    if (taken.has(id)) {
      do {
        cursor += 1;
      } while (taken.has(cursor));
      id = cursor;
    }
    taken.add(id);
    return id;
  };
}

// Replace the old demo catalog. Keep profiles, projects, notes, rooms and daily
// answers. Drop applications, saved ids and requests that pointed at removed offers
// or the invented company. User-created companies, offers and mentors stay, with
// new ids when they would collide with the catalog.
function migrateLegacyCatalog(data) {
  if (!needsLegacyMigration(data)) return { data, rekeys: [], changed: false };

  const source = structuredClone(data);
  const rekeys = [];
  const removedCompanyIds = new Set(
    (source.companies || []).filter((company) => legacyCompanyNames.has(company.name)).map((company) => company.id),
  );
  const removedOfferIds = new Set(
    (source.offers || [])
      .filter((offer) => legacyOfferTitles.has(offer.title) || removedCompanyIds.has(offer.companyId))
      .map((offer) => offer.id),
  );
  const removedCompetitionIds = new Set(
    (source.competitions || [])
      .filter(
        (competition) =>
          legacyCompetitionTitles.has(competition.title) || removedCompanyIds.has(competition.companyId),
      )
      .map((competition) => competition.id),
  );

  const seedCompanies = structuredClone(seed.companies);
  const nordeus = seedCompanies.find((company) => company.name === 'Nordeus');
  const oldNordeus = (source.companies || []).find((company) => company.name === 'Nordeus');
  const companyIdMap = new Map();
  if (oldNordeus) companyIdMap.set(oldNordeus.id, nordeus.id);

  const claimCompany = claimer(seedCompanies.map((company) => company.id));
  const userCompanies = [];
  for (const company of source.companies || []) {
    if (legacyCompanyNames.has(company.name) || company.name === 'Nordeus') continue;
    const id = claimCompany(company.id);
    if (id !== company.id) rekeys.push({ role: 'companies', from: company.id, to: id });
    companyIdMap.set(company.id, id);
    userCompanies.push({ ...company, id });
  }

  const claimOffer = claimer(seed.offers.map((offer) => offer.id));
  const offerIdMap = new Map();
  const userOffers = [];
  for (const offer of source.offers || []) {
    if (removedOfferIds.has(offer.id)) continue;
    const companyId = companyIdMap.get(offer.companyId);
    if (!companyId) continue;
    const id = claimOffer(offer.id);
    offerIdMap.set(offer.id, id);
    userOffers.push({ ...offer, id, companyId });
  }

  const replacedMentor = (mentor) =>
    (mentor.id === 1 && mentor.name === 'Una') || (mentor.id === 2 && mentor.name === 'Luka');
  const claimMentor = claimer(seed.mentors.map((mentor) => mentor.id));
  const mentorIdMap = new Map(seed.mentors.map((mentor) => [mentor.id, mentor.id]));
  const userMentors = [];
  for (const mentor of source.mentors || []) {
    if (replacedMentor(mentor)) continue;
    let companyId = companyIdMap.get(mentor.companyId);
    if (!companyId && removedCompanyIds.has(mentor.companyId)) companyId = nordeus.id;
    if (!companyId) continue;
    const id = claimMentor(mentor.id);
    if (id !== mentor.id) rekeys.push({ role: 'mentors', from: mentor.id, to: id });
    mentorIdMap.set(mentor.id, id);
    userMentors.push({ ...mentor, id, companyId });
  }

  const seedTitles = new Map(seed.competitions.map((competition) => [competition.title, competition.id]));
  const claimCompetition = claimer(seed.competitions.map((competition) => competition.id));
  const competitionIdMap = new Map();
  const userCompetitions = [];
  for (const competition of source.competitions || []) {
    if (removedCompetitionIds.has(competition.id)) continue;
    if (seedTitles.has(competition.title)) {
      competitionIdMap.set(competition.id, seedTitles.get(competition.title));
      continue;
    }
    const companyId = companyIdMap.get(competition.companyId);
    if (!companyId) continue;
    const id = claimCompetition(competition.id);
    competitionIdMap.set(competition.id, id);
    userCompetitions.push({ ...competition, id, companyId });
  }

  function keptOfferId(id) {
    if (removedOfferIds.has(id) || !offerIdMap.has(id)) return undefined;
    return offerIdMap.get(id);
  }

  const students = (source.students || []).map((student) => ({
    ...student,
    saved: (student.saved || []).map(keptOfferId).filter((id) => id != null),
  }));

  const applications = (source.applications || []).flatMap((application) => {
    const offerId = keptOfferId(application.offerId);
    return offerId == null ? [] : [{ ...application, offerId }];
  });

  const requests = (source.requests || []).flatMap((request) => {
    if (!companyIdMap.has(request.companyId)) return [];
    if (request.competitionId && !competitionIdMap.has(request.competitionId)) return [];
    return [
      {
        ...request,
        companyId: companyIdMap.get(request.companyId),
        ...(request.competitionId
          ? { competitionId: competitionIdMap.get(request.competitionId) }
          : {}),
      },
    ];
  });

  function resolveMentor(id) {
    return mentorIdMap.has(id) ? mentorIdMap.get(id) : seed.mentors[0].id;
  }

  const rooms = (source.rooms || []).map((room) => ({
    ...room,
    mentorId: resolveMentor(room.mentorId),
  }));
  const notes = (source.notes || []).map((note) => ({
    ...note,
    mentorId: resolveMentor(note.mentorId),
  }));

  return {
    changed: true,
    rekeys,
    data: {
      ...source,
      students,
      companies: [...seedCompanies, ...userCompanies],
      mentors: [...structuredClone(seed.mentors), ...userMentors],
      offers: [...structuredClone(seed.offers), ...userOffers],
      competitions: [...structuredClone(seed.competitions), ...userCompetitions],
      applications,
      requests,
      rooms,
      notes,
    },
  };
}

module.exports = { migrateLegacyCatalog };
