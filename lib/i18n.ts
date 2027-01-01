export type LanguageCode = 'en' | 'es' | 'vi';

export const LANGUAGES: { code: LanguageCode; short: string; label: string }[] = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'es', short: 'ES', label: 'Español' },
  { code: 'vi', short: 'VI', label: 'Tiếng Việt' },
];

export interface Chrome {
  resultsKicker: string;
  perYear: string;
  howWeCompare: string;
  mostToolsOnly: string;
  federalStateBarLabel: string;
  pdxNavigatorBarLabel: string;
  youdMiss: string;
  readFirst: string;
  programsCountSingular: string; // exactly "1 program you qualify for"
  programsCountTemplate: string; // "{count} programs you qualify for"
  hiddenGem: string;
  confidenceHigh: string;
  confidenceMedium: string;
  confidenceLow: string;
  estimatedYear: string;
  askTheProgram: string; // shown in place of a dollar figure for an unestimated match
  whyYouQualify: string;
  nextSteps: string;
  whatToBring: string;
  applyNow: string;
  workRulesNote: string; // on the OHP and SNAP cards, before the link to the coverage check
  workRulesLink: string; // the coverage check opens in a new tab, in the language of the results where it has one
  jurisdictionFederal: string;
  jurisdictionOregon: string;
  jurisdictionMultnomah: string;
  jurisdictionPortland: string;
  translatedByAI: string;
  translating: string;
  disclaimer: string;
  downloadPacket: string;
  buildingPacket: string;
  packetFailed: string;
  exportCalendar: string;
  renewalCalendarTitle: string;
  renewalCalendarSubtitle: string;
  renewalUpcoming: string;
  countRenewalsSingular: string; // exactly "1 renewal"
  countRenewalsTemplate: string; // contains "{count}"
  urgencyCriticalKicker: string;
  urgencyHighKicker: string;
  urgencyEvictionTitle: string;
  urgencyEvictionBody: string;
  urgencyEvictionCall: string; // label of the link that dials 211
  urgencyRentIncreaseTitle: string;
  urgencyRentIncreaseBodyTemplate: string; // contains "{pct}"
  // Status control (BenefitCard)
  statusNotStarted: string;
  statusInProgress: string;
  statusApplied: string;
  myStatus: string;
  // Progress bar
  applicationProgress: string;
  appliedOfTotalTemplate: string; // contains "{applied}" and "{total}"
  // Share / action buttons
  copySummary: string;
  print: string;
  // Application-status metadata row
  savedOnDevice: string;
  clearProgress: string;
  progressCleared: string; // toast shown after clearProgress
  undo: string;
  // Filter chips
  filterCategory: string;
  filterJurisdiction: string;
  filterAll: string;
  showingNofMTemplate: string; // contains "{shown}" and "{total}"
  noFilterMatch: string;
  clearFilters: string;
  // Copy-summary toast messages
  copySummarySuccess: string;
  copySummaryFallback: string;
  // Near-miss section (NearMissSection)
  nearMissHeaderLabel: string;
  nearMissSuffixSingular: string; // exactly "1 program close but not yet qualifying"
  nearMissSuffixTemplate: string; // contains "{count}" — plural form
  nearMissIntro: string;
  nearMissVerifyNote: string;
  nearMissReferral211: string;
  nearMissNoReasonKnown: string;
  nearMissWhyNotYet: string;
  // Per-requirement breakdown eyebrow (BenefitCard)
  whatYouQualifyOn: string;
  // Zero-eligible empty state (results/page.tsx)
  emptyStateHeading: string;
  emptyStateBody: string;
  emptyStateCall: string; // label of the link that dials 211
  emptyStateWebsite: string; // label of the link to 211info.org
  emptyStateReferralNote: string;
  // Page header and hero (results/page.tsx, MoneyCounter)
  backToNavigator: string;
  briefKicker: string;
  likelyRangeTemplate: string; // contains "{low}" and "{high}"
  heroSummaryTemplate: string; // contains "{programs}" and "{gems}"
  heroSummaryNoGemsTemplate: string; // contains "{programs}"
  countProgramsSingular: string; // exactly "1 program"
  countProgramsTemplate: string; // contains "{count}"
  countGemsSingular: string; // exactly "1 hyperlocal Portland gem"
  countGemsTemplate: string; // contains "{count}"
  chooseLanguage: string;
  // Sort control and the note above the card list
  sortGroupLabel: string;
  sortGemsFirst: string;
  sortLargestAmount: string;
  sortedGemsFirst: string;
  sortedLargestAmount: string;
  filterGroupLabel: string;
  // Household summary (HouseholdSummary)
  householdTitle: string;
  householdSize: string;
  householdChildren: string;
  householdIncome: string;
  householdHousing: string;
  householdLanguage: string;
  householdEmployment: string;
  countPeopleSingular: string; // exactly "1 person"
  countPeopleTemplate: string; // contains "{count}"
  housingRent: string;
  housingOwn: string;
  housingWithOthers: string;
  housingUnhoused: string;
  employmentFullTime: string;
  employmentPartTime: string;
  employmentSelfEmployed: string;
  employmentUnemployed: string;
  employmentRetired: string;
  employmentDisabled: string;
  // Comparison chart figures (ComparisonChart)
  compareFederalLabel: string;
  compareFederalNote: string;
  compareDeltaLabel: string;
  compareDeltaNote: string;
  compareUpliftLabel: string;
  compareUpliftNote: string;
  // Card details (BenefitCard)
  timeSensitive: string;
  expandTemplate: string; // contains "{name}"
  collapseTemplate: string; // contains "{name}"
  requirementMet: string;
  requirementUnknown: string;
  aboutProgram: string;
  programRunBy: string;
  programCall: string;
  programDecision: string;
  programRenews: string;
  programLegalBasis: string;
  verifiedSource: string;
  // Program categories (lib/programLabels.ts)
  categoryFood: string;
  categoryHealthcare: string;
  categoryHousing: string;
  categoryUtility: string;
  categoryChildcare: string;
  categoryEducation: string;
  categoryTax: string;
  categoryTransportation: string;
  categoryCash: string;
  categoryConnectivity: string;
  categoryRecreation: string;
}

export const CHROME_EN: Chrome = {
  resultsKicker: 'We found benefits you qualify for',
  perYear: '/ year',
  howWeCompare: 'How we compare',
  mostToolsOnly: 'Most benefits tools only check federal & state programs.',
  federalStateBarLabel: 'Federal & state tools',
  pdxNavigatorBarLabel: 'PDX Benefits Navigator',
  youdMiss: "you'd otherwise miss",
  readFirst: 'Read these first',
  programsCountSingular: '1 program you qualify for',
  programsCountTemplate: '{count} programs you qualify for',
  hiddenGem: 'Hidden gem',
  confidenceHigh: 'High confidence',
  confidenceMedium: 'Worth checking',
  confidenceLow: 'Edge case',
  estimatedYear: 'estimated / year',
  askTheProgram: 'Ask the program',
  whyYouQualify: 'Why you qualify',
  nextSteps: 'Next steps',
  whatToBring: 'What to bring',
  applyNow: 'Apply now',
  workRulesNote: 'New work rules can affect this benefit.',
  workRulesLink: 'Take the two-minute check (opens in a new tab)',
  // One name per jurisdiction, on the card pill and the filter chip alike.
  jurisdictionFederal: 'Federal',
  jurisdictionOregon: 'Oregon',
  jurisdictionMultnomah: 'Multnomah County',
  jurisdictionPortland: 'Portland',
  translatedByAI: 'Translated by AI',
  translating: 'Translating…',
  disclaimer:
    'Estimates only — not legal advice. Confirm eligibility with each program. We never store your answers. They go to Anthropic for the analysis, and to our server only when you download the PDF.',
  downloadPacket: 'Download packet (PDF)',
  buildingPacket: 'Building packet…',
  packetFailed: "We couldn't build your PDF. Try again, or use Print instead.",
  exportCalendar: 'Export to calendar (.ics)',
  renewalCalendarTitle: 'Renewal calendar',
  renewalCalendarSubtitle:
    'When each benefit needs to be renewed so you never lose coverage.',
  renewalUpcoming: 'Upcoming renewals',
  countRenewalsSingular: '1 renewal',
  countRenewalsTemplate: '{count} renewals',
  urgencyCriticalKicker: 'Time-critical · today',
  urgencyHighKicker: 'Time-sensitive · this week',
  // Urgency copy points to help and never promises an outcome: results are
  // estimates, not legal advice.
  urgencyEvictionTitle: 'Call 211 today about emergency rent help',
  urgencyEvictionBody:
    'Multnomah Eviction Prevention funds emergency rent help, and a tenant lawyer or caseworker can check your notice for errors. Call 211 today — the earlier you call, the more options you have. Start with the program below.',
  urgencyEvictionCall: 'Call 211',
  urgencyRentIncreaseTitle: 'Ask within 45 days',
  urgencyRentIncreaseBodyTemplate:
    'Your rent went up {pct}% in the past year. Under Portland City Code 30.01.085, you may be owed $2,900–$4,500 in Renter Relocation Assistance from your landlord. You have 45 days from the rent-increase notice to ask for it in writing, so check the program below now.',
  // Status control (BenefitCard)
  statusNotStarted: 'Not started',
  statusInProgress: 'In progress',
  statusApplied: 'Applied',
  myStatus: 'My status',
  // Progress bar
  applicationProgress: 'Application progress',
  appliedOfTotalTemplate: '{applied} of {total} applied', // interpolate {applied} and {total}
  // Share / action buttons
  copySummary: 'Copy summary',
  print: 'Print',
  // Application-status metadata row
  savedOnDevice: 'Saved only on this device',
  clearProgress: 'Clear my saved progress',
  progressCleared: 'Saved progress cleared',
  undo: 'Undo',
  // Filter chips
  filterCategory: 'Category',
  filterJurisdiction: 'Jurisdiction',
  filterAll: 'All',
  showingNofMTemplate: 'Showing {shown} of {total}', // interpolate {shown} and {total}
  noFilterMatch: 'No programs match this filter.',
  clearFilters: 'Clear filters',
  // Copy-summary toast messages
  copySummarySuccess: 'Summary copied to clipboard',
  copySummaryFallback: 'Copy not supported — use the PDF instead',
  // Near-miss section (NearMissSection)
  nearMissHeaderLabel: 'Programs you just missed',
  nearMissSuffixSingular: '1 program close but not yet qualifying',
  nearMissSuffixTemplate: '{count} programs close but not yet qualifying',
  nearMissIntro:
    "You're close on these programs. A small change in income, household size, or enrollment in another program could open the door.",
  nearMissVerifyNote:
    'These are estimates — a caseworker may see options the tool missed.',
  nearMissReferral211:
    'Call 211 (Oregon 2-1-1) or visit 211info.org to connect with a navigator who can confirm your eligibility in person.',
  nearMissNoReasonKnown:
    'Specific reason not available — contact the program directly to ask.',
  nearMissWhyNotYet: 'Why not yet',
  // Per-requirement breakdown eyebrow (BenefitCard)
  whatYouQualifyOn: 'What you qualify on',
  // Zero-eligible empty state (results/page.tsx)
  emptyStateHeading: 'No programs matched this time',
  emptyStateBody:
    'That can change — income, household size, and life events all affect eligibility. A local caseworker often finds options the tool misses, especially for locally-funded programs.',
  emptyStateCall: 'Call 211',
  emptyStateWebsite: 'Visit 211info.org',
  emptyStateReferralNote: 'Free, confidential, available in your language',
  // Page header and hero (results/page.tsx, MoneyCounter)
  backToNavigator: 'Back to navigator',
  briefKicker: 'Personal benefits brief',
  likelyRangeTemplate: 'Likely range {low} – {high} / year',
  heroSummaryTemplate: 'across {programs}, including {gems} that national tools would miss.',
  heroSummaryNoGemsTemplate: 'across {programs}.',
  countProgramsSingular: '1 program',
  countProgramsTemplate: '{count} programs',
  countGemsSingular: '1 hyperlocal Portland gem',
  countGemsTemplate: '{count} hyperlocal Portland gems',
  chooseLanguage: 'Choose language',
  // Sort control and the note above the card list
  sortGroupLabel: 'Sort programs',
  sortGemsFirst: 'Hidden gems first',
  sortLargestAmount: 'Largest amount',
  sortedGemsFirst: 'hidden gems first',
  sortedLargestAmount: 'largest amount first',
  filterGroupLabel: 'Filter programs',
  // Household summary (HouseholdSummary)
  householdTitle: 'Your household',
  householdSize: 'Household',
  householdChildren: 'Children',
  householdIncome: 'Income',
  householdHousing: 'Housing',
  householdLanguage: 'Language',
  householdEmployment: 'Employment',
  countPeopleSingular: '1 person',
  countPeopleTemplate: '{count} people',
  housingRent: 'Renting',
  housingOwn: 'Own home',
  housingWithOthers: 'With others',
  housingUnhoused: 'Unhoused',
  employmentFullTime: 'Full-time',
  employmentPartTime: 'Part-time',
  employmentSelfEmployed: 'Self-employed',
  employmentUnemployed: 'Unemployed',
  employmentRetired: 'Retired',
  employmentDisabled: 'On disability',
  // Comparison chart figures (ComparisonChart)
  compareFederalLabel: 'Federal-only finds',
  compareFederalNote: 'the national tools',
  compareDeltaLabel: 'Hyperlocal delta',
  compareDeltaNote: 'what we add on top',
  compareUpliftLabel: 'Total uplift',
  compareUpliftNote: 'more for your household',
  // Card details (BenefitCard)
  timeSensitive: 'Time-sensitive',
  expandTemplate: 'Expand {name}',
  collapseTemplate: 'Collapse {name}',
  requirementMet: 'Met',
  requirementUnknown: 'Unknown',
  aboutProgram: 'About this program',
  programRunBy: 'Run by',
  programCall: 'Call',
  programDecision: 'Decision',
  programRenews: 'Renews',
  programLegalBasis: 'Legal basis',
  verifiedSource: 'Verified per official source',
  // Program categories (lib/programLabels.ts)
  categoryFood: 'Food',
  categoryHealthcare: 'Healthcare',
  categoryHousing: 'Housing',
  categoryUtility: 'Utility',
  categoryChildcare: 'Childcare',
  categoryEducation: 'Education',
  categoryTax: 'Tax',
  categoryTransportation: 'Transportation',
  categoryCash: 'Cash',
  categoryConnectivity: 'Connectivity',
  categoryRecreation: 'Recreation',
};
