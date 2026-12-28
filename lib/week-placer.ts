/** Deterministic week placer. The same notes always produce the same week. */

export type DayId = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export const DAY_ORDER: DayId[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const DAY_NAMES: Record<DayId, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

const DAY_ALIASES: Record<string, DayId> = {
  mon: "Mon", monday: "Mon", mondays: "Mon",
  tue: "Tue", tues: "Tue", tuesday: "Tue", tuesdays: "Tue",
  wed: "Wed", weds: "Wed", wednesday: "Wed", wednesdays: "Wed",
  thu: "Thu", thur: "Thu", thurs: "Thu", thursday: "Thu", thursdays: "Thu",
  fri: "Fri", friday: "Fri", fridays: "Fri",
  sat: "Sat", saturday: "Sat", saturdays: "Sat",
  sun: "Sun", sunday: "Sun", sundays: "Sun",
};

export type Window = { day: DayId; start: number; end: number; source: string };
export type Task = {
  id: string;
  title: string;
  priority: number;
  minutes: number;
  day: DayId | null;
  start: number | null;
  end: number | null;
  source: string;
};
export type Placed = {
  task: Task;
  day: DayId;
  start: number;
  end: number;
  conflict: boolean;
  note: string;
};
export type Unplaced = { task: Task; reason: string };
export type Skipped = { source: string; reason: string };
export type Gap = { day: DayId; start: number; end: number };

export type Block =
  | { kind: "task"; start: number; end: number; title: string; priority: number; conflict: boolean; note: string }
  | { kind: "gap"; start: number; end: number };

export type DayView = {
  day: DayId;
  name: string;
  windows: Window[];
  blocks: Block[];
  unplaced: Unplaced[];
};

export type WeekResult = {
  timezone: string | null;
  windows: Window[];
  placed: Placed[];
  unplaced: Unplaced[];
  skipped: Skipped[];
  gaps: Gap[];
  conflicts: Placed[];
  text: string;
  days: DayView[];
  /** Set when the notes parsed to nothing: an honest note instead of an error. */
  note?: string;
};

export function formatMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, total));
  const hour = Math.floor(clamped / 60);
  const minute = clamped % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function parseClock(raw: string): number | null {
  const text = raw.trim().toLowerCase().replace(/\./g, ":");
  const match = text.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3];
  if (minute > 59 || hour > 24) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (hour === 12) hour = 0;
    if (meridiem === "pm") hour += 12;
  } else if (hour === 24 && minute === 0) {
    return 24 * 60;
  } else if (hour > 23) {
    return null;
  }
  return hour * 60 + minute;
}

function parseRange(raw: string): { start: number; end: number } | null {
  const parts = raw.trim().split(/\s*(?:–|—|-|to)\s*/i);
  if (parts.length !== 2) return null;
  const start = parseClock(parts[0] ?? "");
  const end = parseClock(parts[1] ?? "");
  if (start === null || end === null) return null;
  return { start, end };
}

function parseDuration(raw: string): number | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;
  if (/^\d+$/.test(text)) {
    const value = Number(text);
    return value > 0 ? value : null;
  }
  const match = text.match(/^(?:(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours))?(?:\s*(\d+)\s*(?:m|min|mins|minute|minutes))?$/i);
  if (!match || (!match[1] && !match[2])) return null;
  const hours = match[1] ? Number(match[1]) : 0;
  const mins = match[2] ? Number(match[2]) : 0;
  const total = Math.round(hours * 60 + mins);
  return total > 0 ? total : null;
}

function dayOf(token: string): DayId | null {
  return DAY_ALIASES[token.toLowerCase().replace(/[.,:]+$/, "")] ?? null;
}

type ParseBag = {
  timezone: string | null;
  windows: Window[];
  tasks: Task[];
  skipped: Skipped[];
};

function addWindow(bag: ParseBag, day: DayId, rangeRaw: string, source: string) {
  const range = parseRange(rangeRaw);
  if (!range) {
    bag.skipped.push({ source, reason: "The time range could not be read." });
    return;
  }
  if (range.end <= range.start) {
    bag.skipped.push({ source, reason: "The range ends before it starts, so it is not an all-day block." });
    return;
  }
  bag.windows.push({ day, start: range.start, end: range.end, source });
}

function addTask(bag: ParseBag, raw: Omit<Task, "id">) {
  bag.tasks.push({ ...raw, id: `t${bag.tasks.length + 1}` });
}

function parseWindowLine(line: string, bag: ParseBag) {
  const cleaned = line.replace(/\b(?:free|open|available|window)\b/gi, " ").replace(/\s+/g, " ").trim();
  const clauses = cleaned.split(/\s*(?:;|\band\b|,)\s*/i).map((part) => part.trim()).filter(Boolean);
  let found = false;
  for (const clause of clauses.length ? clauses : [cleaned]) {
    const match = clause.match(/^([A-Za-z]{3,9})\s+(.+)$/);
    if (!match) continue;
    const day = dayOf(match[1] ?? "");
    if (!day) continue;
    found = true;
    addWindow(bag, day, match[2] ?? "", line);
  }
  if (!found) bag.skipped.push({ source: line, reason: "A free-window line needs a day and a range." });
}

function parseTaskBody(body: string, priority: number, source: string, bag: ParseBag) {
  let text = body.trim();
  if (!text) {
    bag.skipped.push({ source, reason: "A priority line needs a task title." });
    return;
  }
  let minutes = 60;
  const durationWord = text.match(/\b(?:for|takes|need(?:s)?|duration)\s+(\d+(?:\.\d+)?\s*(?:h|hr|hrs|hour|hours)(?:\s*\d+\s*(?:m|min|mins|minutes))?|\d+\s*(?:m|min|mins|minutes)|\d+)\b/i);
  const durationTail = text.match(/\b(\d+(?:\.\d+)?\s*(?:h|hr|hrs|hours)(?:\s*\d+\s*(?:m|min|mins|minutes))?|\d+\s*(?:m|min|mins|minutes))\s*$/i);
  const picked = durationWord ?? durationTail;
  if (picked?.[1]) {
    const parsed = parseDuration(picked[1]);
    if (parsed) {
      minutes = parsed;
      text = `${text.slice(0, picked.index ?? 0)}${text.slice((picked.index ?? 0) + picked[0].length)}`.replace(/[,:\-]\s*$/, "").replace(/^\s*[,:\-]\s*/, "").trim();
    }
  }
  let day: DayId | null = null;
  let start: number | null = null;
  let end: number | null = null;
  const fixed = text.match(/\b(?:on\s+)?([A-Za-z]{3,9})\s+(\d{1,2}(?::\d{2})?(?:\s*[ap]m)?)\s*[-–—]\s*(\d{1,2}(?::\d{2})?(?:\s*[ap]m)?)\s*$/i);
  if (fixed && dayOf(fixed[1] ?? "")) {
    day = dayOf(fixed[1] ?? "");
    const range = parseRange(`${fixed[2]}-${fixed[3]}`);
    if (!range) {
      bag.skipped.push({ source, reason: "The fixed time range could not be read." });
      return;
    }
    if (range.end <= range.start) {
      bag.skipped.push({ source, reason: "The range ends before it starts, so it is not an all-day block." });
      return;
    }
    start = range.start;
    end = range.end;
    minutes = end - start;
    text = text.slice(0, fixed.index).replace(/[,:\-]\s*$/, "").trim();
  } else {
    const dayOnly = text.match(/\b(?:on\s+)([A-Za-z]{3,9})\s*$/i) ?? text.match(/\b([A-Za-z]{3,9})\s*$/i);
    if (dayOnly && dayOf(dayOnly[1] ?? "") && /\bon\s+/i.test(dayOnly[0] ?? "")) {
      day = dayOf(dayOnly[1] ?? "");
      text = text.slice(0, dayOnly.index).replace(/[,:\-]\s*$/, "").trim();
    }
  }
  if (!text) text = body.trim();
  addTask(bag, { title: text, priority, minutes, day, start, end, source });
}

function parseLine(line: string, bag: ParseBag) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) return;
  const labeledZone = trimmed.match(/^(?:tz|timezone|time\s*zone)\s*[:=]?\s*(.+)$/i);
  if (labeledZone) {
    bag.timezone = (labeledZone[1] ?? "").trim();
    return;
  }
  if (/^[A-Za-z]+(?:[_-][A-Za-z]+)?\/[A-Za-z_]+(?:\/[A-Za-z_]+)?$/.test(trimmed) && !/\d/.test(trimmed)) {
    bag.timezone = trimmed;
    return;
  }
  const compact = trimmed.match(/^([A-Za-z]{3,9})\s+(\d{1,2}(?::\d{2})?(?:\s*[ap]m)?)\s*[-–—]\s*(\d{1,2}(?::\d{2})?(?:\s*[ap]m)?)(?:\s+free)?$/i);
  if (compact && dayOf(compact[1] ?? "")) {
    addWindow(bag, dayOf(compact[1] ?? "") as DayId, `${compact[2]}-${compact[3]}`, trimmed);
    return;
  }
  const priority = trimmed.match(/^(?:P\s*([1-5])|priority\s*([1-5]))\b[:\s-]*(.*)$/i);
  if (priority) {
    parseTaskBody(priority[3] ?? "", Number(priority[1] || priority[2]), trimmed, bag);
    return;
  }
  if (/\b(?:free|open|available|window)\b/i.test(trimmed)) {
    parseWindowLine(trimmed, bag);
    return;
  }
  const loose = trimmed.match(/^(?:task|todo)\s*[:\-]?\s*(.+)$/i);
  if (loose) {
    parseTaskBody(loose[1] ?? "", 3, trimmed, bag);
    return;
  }
  bag.skipped.push({ source: trimmed, reason: "This line has no day and no task, so it was skipped." });
}

export function parseNotes(notes: string): ParseBag {
  const bag: ParseBag = { timezone: null, windows: [], tasks: [], skipped: [] };
  // Accept literal "\n" two-character sequences as line breaks too (pasted notes).
  const lines = notes.replace(/\\n/g, "\n").split(/\r?\n/);
  for (const line of lines) parseLine(line, bag);
  return bag;
}

type Slot = { day: DayId; start: number; end: number };

function subtract(slots: Slot[], start: number, end: number, day: DayId): Slot[] {
  const next: Slot[] = [];
  for (const slot of slots) {
    if (slot.day !== day || end <= slot.start || start >= slot.end) {
      next.push(slot);
      continue;
    }
    if (start > slot.start) next.push({ day, start: slot.start, end: start });
    if (end < slot.end) next.push({ day, start: end, end: slot.end });
  }
  return next;
}

export function placeWeek(notes: string): WeekResult | { error: "empty" | "unreadable"; message: string } {
  const trimmed = notes.trim();
  if (!trimmed) return { error: "empty", message: "Paste free windows and tasks before planning the week." };
  const parsed = parseNotes(trimmed);
  if (!parsed.windows.length && !parsed.tasks.length) {
    const noteText = [
      "No free window or task line was found in these notes.",
      "",
      "Add lines like:",
      "  America/New_York",
      "  Tue 09:00-12:00 free",
      "  P1 Draft the brief 90m",
    ];
    if (parsed.skipped.length) {
      noteText.push("", "Skipped");
      for (const item of parsed.skipped) noteText.push(`  ${item.source} — ${item.reason}`);
    }
    return {
      timezone: null,
      windows: [],
      placed: [],
      unplaced: [],
      skipped: parsed.skipped,
      gaps: [],
      conflicts: [],
      text: noteText.join("\n"),
      days: [],
      note: "No free window or task line was found in these notes. Add a time zone line, a free window line like “Tue 09:00-12:00 free”, and a task line like “P1 Draft the brief 90m”.",
    };
  }

  const placed: Placed[] = [];
  const unplaced: Unplaced[] = [];
  let slots: Slot[] = parsed.windows.map((window) => ({ day: window.day, start: window.start, end: window.end }));
  const fixed = parsed.tasks.filter((task) => task.day && task.start !== null && task.end !== null);
  const flexible = parsed.tasks
    .filter((task) => !(task.day && task.start !== null && task.end !== null))
    .slice()
    .sort((a, b) => a.priority - b.priority || a.title.localeCompare(b.title));

  const groups = new Map<string, Task[]>();
  for (const task of fixed) {
    const key = `${task.day}|${task.start}|${task.end}`;
    groups.set(key, [...(groups.get(key) ?? []), task]);
  }
  for (const group of groups.values()) {
    const sample = group[0];
    if (!sample?.day || sample.start === null || sample.end === null) continue;
    const conflict = group.length > 1;
    for (const task of group) {
      placed.push({
        task,
        day: sample.day,
        start: sample.start,
        end: sample.end,
        conflict,
        note: conflict ? "Both tasks are fixed to these minutes." : "Fixed time, kept as written.",
      });
    }
    slots = subtract(slots, sample.start, sample.end, sample.day);
  }

  for (const task of flexible) {
    const candidates = slots
      .filter((slot) => (!task.day || slot.day === task.day) && slot.end - slot.start >= task.minutes)
      .slice()
      .sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) || a.start - b.start);
    const slot = candidates[0];
    if (!slot) {
      const dayWindows = parsed.windows.filter((window) => !task.day || window.day === task.day);
      const longEnough = dayWindows.some((window) => window.end - window.start >= task.minutes);
      unplaced.push({
        task,
        reason: !dayWindows.length
          ? `No free window${task.day ? ` on ${DAY_NAMES[task.day]}` : ""}.`
          : !longEnough
            ? "No open slot is long enough, and the task is not split."
            : "A higher-priority task took the open slot.",
      });
      continue;
    }
    placed.push({
      task,
      day: slot.day,
      start: slot.start,
      end: slot.start + task.minutes,
      conflict: false,
      note: "Placed by priority into the earliest open slot.",
    });
    slots = subtract(slots, slot.start, slot.start + task.minutes, slot.day);
  }

  const conflicts = placed.filter((item) => item.conflict);
  const gaps: Gap[] = slots
    .filter((slot) => slot.end - slot.start >= 15)
    .map((slot) => ({ day: slot.day, start: slot.start, end: slot.end }));

  const days: DayView[] = DAY_ORDER.map((day) => {
    const windows = parsed.windows.filter((window) => window.day === day);
    const dayPlaced = placed
      .filter((item) => item.day === day)
      .sort((a, b) => a.start - b.start || a.task.priority - b.task.priority);
    const blocks: Block[] = [
      ...dayPlaced.map((item) => ({
        kind: "task" as const,
        start: item.start,
        end: item.end,
        title: item.task.title,
        priority: item.task.priority,
        conflict: item.conflict,
        note: item.note,
      })),
      ...gaps.filter((gap) => gap.day === day).map((gap) => ({ kind: "gap" as const, start: gap.start, end: gap.end })),
    ].sort((a, b) => a.start - b.start || (a.kind === "task" ? -1 : 1));
    return {
      day,
      name: DAY_NAMES[day],
      windows,
      blocks,
      unplaced: unplaced.filter((item) => item.task.day === day),
    };
  }).filter((day) => day.windows.length || day.blocks.length || day.unplaced.length);

  const lines: string[] = [];
  if (parsed.timezone) lines.push(`Timezone: ${parsed.timezone}`);
  for (const day of days) {
    if (lines.length) lines.push("");
    lines.push(day.name);
    if (!day.blocks.length && !day.unplaced.length) lines.push("  (nothing placed)");
    for (const block of day.blocks) {
      if (block.kind === "gap") {
        lines.push(`  Open ${formatMinutes(block.start)}-${formatMinutes(block.end)}`);
      } else {
        const mark = block.conflict ? "Conflict" : `P${block.priority}`;
        lines.push(`  ${formatMinutes(block.start)}-${formatMinutes(block.end)}  ${mark} ${block.title}`);
      }
    }
    for (const item of day.unplaced) {
      lines.push(`  Unplaced  P${item.task.priority} ${item.task.title} — reason: ${item.reason}`);
    }
  }
  const floating = unplaced.filter((item) => !item.task.day);
  if (floating.length) {
    lines.push("");
    lines.push("Unplaced");
    for (const item of floating) {
      lines.push(`  P${item.task.priority} ${item.task.title} (${item.task.minutes} min) — reason: ${item.reason}`);
    }
  }
  if (conflicts.length) {
    lines.push("");
    lines.push("Conflicts");
    for (const item of conflicts) {
      lines.push(`  ${DAY_NAMES[item.day]} ${formatMinutes(item.start)}-${formatMinutes(item.end)}  ${item.task.title}`);
    }
  }
  if (parsed.skipped.length) {
    lines.push("");
    lines.push("Skipped");
    for (const item of parsed.skipped) lines.push(`  ${item.source} — ${item.reason}`);
  }

  return {
    timezone: parsed.timezone,
    windows: parsed.windows,
    placed,
    unplaced,
    skipped: parsed.skipped,
    gaps,
    conflicts,
    text: lines.join("\n").trim(),
    days,
  };
}
