// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skip: "Skip to content",
  skipToContent: "Skip to content",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  mainNav: "Pages",
  navLabel: "Pages",
  footerNav: "Footer",
  homeLink: "AI Scheduling Assistant home",
  accountMenu: "Account",

  notesLabel: "Paste free time and tasks",
  notesHint: "One line for the time zone, then free windows and tasks.",
  notesPlaceholder: "America/New_York\nTue 09:00-12:00 free\nP1 Draft the brief 90m",
  moreOptions: "More options",
  weekStartLabel: "Week starts",
  weekStartMonday: "Monday",
  weekStartSunday: "Sunday",
  planWeek: "Plan this week",
  addNotes: "Paste notes first",
  chooseFile: "Choose file (.txt notes)",
  placing: "Placing tasks…",
  planning: "Placing tasks…",
  stopPlanning: "Stop",
  planningStatus: "Reading windows and placing higher-priority tasks first.",
  copyWeek: "Copy the week",
  copied: "Copied",
  copiedWeek: "Copied",
  downloadWeek: "Download .txt",
  downloadTxt: "Download .txt",
  startOver: "Start over",
  clear: "Start over",
  weekTitle: "Placed week",
  weekSummary: "{placed} placed, {unplaced} unplaced",
  toolLabel: "Week planner",
  dropHint: "or drop a .txt file",
  needNotes: "Paste notes",
  place: "Place by priority",
  reason: "reason",
  copy: "Copy week",
  open: "Open",
  unplaced: "Unplaced",
  privacyLine: "Notes stay in this browser. Nothing is uploaded.",
  unreadableNotes: "These notes could not be read. Add a time zone, a free window, and a task.",
  sampleLabel: "Sample",
  trySample: "Try this sample",
  sampleCaption: "A pasted Tuesday window, placed as a paper strip.",
  sampleNotes: "America/New_York\nTue 09:00-12:00 free\nP1 Draft the brief 90m",
  sampleUndo: "Undo sample",
  emptyNotes: "Paste free windows and tasks before planning the week.",
  noWindows: "No free window was found. Add a line such as Tue 09:00-12:00 free.",
  noTasks: "No task was found. Add a line such as P1 Draft the brief 90m.",
  badZone: "That time zone is not recognized. Use a name such as America/New_York.",
  placeFailed: "The week could not be placed. Check the notes and try again.",
  conflictMark: "Conflict",
  gapMark: "Gap",
  unplacedHeading: "Unplaced",
  placedCount: "{count} placed",
  gapCount: "{count} gaps",
  unplacedCount: "{count} unplaced",
  zoneLabel: "Time zone",
  weekAria: "Placed week",
  progressAria: "Placing the week",
  placedAria: "Placed",
  conflictAria: "Conflicts with another task",
  gapAria: "Open time left in the window",

  contactEmail: "Email",
  contactMessage: "Message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactStored: "Message stored. A reply goes to the email you gave.",
  contactFailed: "The message was not stored. Try again in a moment.",
  contactEmailInvalid: "Enter an email so a reply can reach you.",
  contactMessageMissing: "Write a message before sending.",

  priceMonthly: "Monthly",
  priceYearly: "Yearly",
  perMonth: "/mo",
  billedYearly: "billed yearly",
  currentPlan: "Current plan",
  notConnected: "Checkout is not connected yet.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
