export type LocaleCode =
  | 'zh-CN'
  | 'zh-TW'
  | 'en'
  | 'ja'
  | 'ko'
  | 'vi'
  | 'th'
  | 'id'
  | 'es'
  | 'pt-BR';

export interface LocaleMeta {
  code: LocaleCode;
  nativeName: string;
  shortLabel: string;
  tier: 1 | 2;
  htmlLang: string;
  englishName: string;
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'zh-CN', nativeName: '简体中文', shortLabel: '简中', tier: 1, htmlLang: 'zh-CN', englishName: 'Simplified Chinese' },
  { code: 'en', nativeName: 'English', shortLabel: 'EN', tier: 1, htmlLang: 'en', englishName: 'English' },
  { code: 'zh-TW', nativeName: '繁體中文', shortLabel: '繁中', tier: 1, htmlLang: 'zh-TW', englishName: 'Traditional Chinese' },
  { code: 'ja', nativeName: '日本語', shortLabel: '日本語', tier: 1, htmlLang: 'ja', englishName: 'Japanese' },
  { code: 'ko', nativeName: '한국어', shortLabel: '한국어', tier: 1, htmlLang: 'ko', englishName: 'Korean' },
  { code: 'vi', nativeName: 'Tiếng Việt', shortLabel: 'VI', tier: 2, htmlLang: 'vi', englishName: 'Vietnamese' },
  { code: 'th', nativeName: 'ภาษาไทย', shortLabel: 'TH', tier: 2, htmlLang: 'th', englishName: 'Thai' },
  { code: 'id', nativeName: 'Bahasa Indonesia', shortLabel: 'ID', tier: 2, htmlLang: 'id', englishName: 'Indonesian' },
  { code: 'es', nativeName: 'Español', shortLabel: 'ES', tier: 2, htmlLang: 'es', englishName: 'Spanish' },
  { code: 'pt-BR', nativeName: 'Português (BR)', shortLabel: 'PT', tier: 2, htmlLang: 'pt-BR', englishName: 'Brazilian Portuguese' },
];

export interface LocaleDictionary {
  // Brand & Nav
  brandName: string;
  pageTitle: string;
  navRadar: string;
  navTeardowns: string;
  navReports: string;
  navSearch: string;
  navEditorial: string;
  langLabel: string;
  langTier1: string;
  langTier2: string;
  openMenu: string;
  closeMenu: string;
  footerDisclaimer: string;

  // Radar View
  radarEyebrow: string;
  radarTitle: string;
  radarAiRefresh: string;
  radarAiRefreshing: string;
  radarLoadingBrief: string;
  radarSnapshotDate: string;
  radarBriefSourceAi: string;
  radarBriefSourceRule: string;
  radarMonetizationNote: string;
  kpiNewEntry: string;
  kpiNewEntryHint: string;
  kpiSurge: string;
  kpiSurgeHint: string;
  kpiDivergence: string;
  kpiDivergenceHint: string;
  kpiCandidate: string;
  kpiCandidateHint: string;
  boardBestseller: string;
  boardPopular: string;
  searchPlaceholderRadar: string;
  filterDate: string;
  filterAllMonetization: string;
  filterAllSignals: string;
  filterGenreLabel: string;
  filterAllGenres: string;
  resetFilters: string;
  colRank: string;
  colDelta: string;
  colEntity: string;
  colStreak: string;
  colSignals: string;
  colTeardown: string;
  deltaNew: string;
  deltaFlat: string;
  consecutiveRise: string;
  consecutiveDrop: string;
  streakDaysUnit: string;
  signalNewEntry: string;
  signalSurge: string;
  signalDivergencePrefix: string;
  readL3: string;
  readL2: string;
  startDraft: string;
  emptyRadarTitle: string;
  emptyRadarDesc: string;
  clearAllFilters: string;
  retry: string;

  // Game Detail Drawer
  drawerSubtitle: string;
  drawerWriteTeardown: string;
  drawerClose: string;
  metaPublisher: string;
  metaGenre: string;
  metaMonetization: string;
  metaFirstSeen: string;
  chart14dTitle: string;
  chartBestseller: string;
  chartPopular: string;
  drawerLinkedTitle: string;
  drawerNoLinked: string;
  drawerEventsTitle: string;
  drawerNoEvents: string;
  drawerAliasTitle: string;
  drawerAliasDesc: string;
  drawerNoAppId: string;
  drawerAliasPlaceholder: string;
  drawerAppIdPlaceholder: string;
  drawerAliasSubmit: string;
  drawerAliasSuccess: string;
  drawerAliasRequired: string;

  // Teardown Library & Reader
  teardownEyebrow: string;
  teardownTitle: string;
  teardownSubtitle: string;
  teardownCountLabel: string;
  tierAll: string;
  tierL3: string;
  tierL2: string;
  tierL3Short: string;
  tierL2Short: string;
  tierL3Featured: string;
  tierL2Featured: string;
  searchPlaceholderTeardown: string;
  tagsLabel: string;
  allLabel: string;
  emptyTeardown: string;
  viewAllTeardowns: string;
  soulHookLabel: string;
  soulHookFullLabel: string;
  readFullTeardown: string;
  expandFullText: string;
  feasibilityMatrixTitle: string;
  feasibilityScaleHint: string;
  feasibilityAvgLabel: string;
  dimArt: string;
  dimMechanic: string;
  dimUa: string;
  dimDepth: string;
  backToLibrary: string;
  viewRankCurve: string;
  editInStudio: string;
  tocTitle: string;
  relatedTagsTitle: string;
  translateBarOriginal: string;
  translateBarTranslated: string;
  translateAction: string;
  translatingAction: string;
  showOriginal: string;
  showTranslated: string;
  translationCachedNote: string;

  // Reports View
  reportsEyebrow: string;
  reportsTitle: string;
  reportsSubtitle: string;
  periodAll: string;
  periodWeekly: string;
  periodMonthly: string;
  periodQuarterly: string;
  periodHalfYear: string;
  reportsDirectory: string;
  publishedAtPrefix: string;
  metricNewEntryRatio: string;
  metricTop10Conc: string;
  metricOverlap: string;
  metricDarkHorses: string;
  genreShareTitle: string;
  bestsellerShort: string;
  popularShort: string;
  quadrantTitle: string;
  quadrantSubtitle: string;
  quadrantXAxis: string;
  quadrantYAxis: string;
  darkHorseTableTitle: string;
  colGame: string;
  colGenre: string;
  colPeakRank: string;
  colHighlight: string;
  colDeepDive: string;
  viewTeardown: string;
  pendingWrite: string;
  relatedTeardownsTitle: string;
  relatedTeardownsDesc: string;
  jumpToTeardown: string;
  emptyReports: string;
  visualShowcaseTitle: string;
  toggleAnnotations: string;
  zoomImage: string;
  closeLightbox: string;
  figLabel: string;
  reportVisualsTitle: string;
  reportVisualsDesc: string;

  // Public trend fallback & hidden editorial auth gate
  viewTrend: string;
  editorialAuthTitle: string;
  editorialAuthSubmit: string;
  editorialAuthCancel: string;
  editorialAuthError: string;
  editorialLockBtn: string;

  // Global Search View
  searchEyebrow: string;
  searchTitle: string;
  searchPlaceholderGlobal: string;
  matchedGamesTitle: string;
  matchedGamesHint: string;
  colGameAliases: string;
  colGenreMonetization: string;
  colTeardownCount: string;
  aliasPrefix: string;
  articlesUnit: string;
  matchedTeardownsTitle: string;
  emptyGames: string;
  emptyMatchedTeardowns: string;
  readAction: string;

  // Editorial Studio View
  editorialEyebrow: string;
  editorialTitle: string;
  tabPool: string;
  tabEditor: string;
  tabEditing: string;
  tabIngestion: string;
  candidatePoolTitle: string;
  candidatePoolDesc: string;
  candidatePoolEmpty: string;
  ruleNewEntry: string;
  ruleSurge: string;
  ruleDivergence: string;
  claimTeardown: string;
  ignoreCandidate: string;
  manuscriptListTitle: string;
  manuscriptListDesc: string;
  newTeardownBtn: string;
  statusPublished: string;
  statusDraft: string;
  editBtn: string;
  unpublishBtn: string;
  publishBtn: string;
  viewLiveBtn: string;
  deleteBtn: string;
  aiDraftPanelTitle: string;
  aiDraftPanelDesc: string;
  aiNotesLabel: string;
  aiNotesPlaceholder: string;
  aiDraftBtn: string;
  aiDraftingBtn: string;
  aiQualityRule: string;
  editorNewTitle: string;
  editorEditTitle: string;
  switchNewBlank: string;
  fieldGame: string;
  fieldTier: string;
  fieldTitle: string;
  fieldTitlePlaceholder: string;
  fieldSoulHook: string;
  fieldSoulHookPlaceholder: string;
  fieldTags: string;
  fieldTagsPlaceholder: string;
  fieldFeasibilityTitle: string;
  fieldReasonPlaceholder: string;
  fieldSectionsTitle: string;
  addSectionBtn: string;
  sectionTitlePlaceholder: string;
  sectionSubtitlePlaceholder: string;
  sectionMdPlaceholder: string;
  saveDraftBtn: string;
  savePublishBtn: string;
  savingBtn: string;
  uploadTitle: string;
  uploadDesc: string;
  uploadDateLabel: string;
  uploadBoardLabel: string;
  uploadThresholdLabel: string;
  uploadPayloadLabel: string;
  loadGoodCsv: string;
  loadPartialCsv: string;
  submitUploadBtn: string;
  submittingUploadBtn: string;
  crawlRunsTitle: string;
  crawlRunsDesc: string;
  colDate: string;
  colBoard: string;
  colSource: string;
  colStatus: string;
  colCount: string;
  colLog: string;
  sourceManual: string;
  sourceAuto: string;
  logPassed: string;

  // Domain Enums
  genres: Record<string, string>;
  monetizations: Record<string, string>;
  quadrants: Record<string, string>;
  divergences: Record<string, string>;
}
