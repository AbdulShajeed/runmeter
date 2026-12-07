import { runEntrySchema, type NewRunEntry, type RunEntry } from "./entry";

/** The part of the browser's Storage API that the run log uses. */
export type LogStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const RUN_LOG_KEY = "runmeter:runlog";
/** The oldest entries are dropped beyond this, to keep localStorage small. */
export const MAX_ENTRIES = 500;

export interface RunLogOptions {
  now?: () => Date;
  newId?: () => string;
}

/** Turn the stored text back into entries. Entries that fail validation (old format, hand edits) are skipped. */
export function parseRunLog(raw: string | null): RunEntry[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    const parsed = runEntrySchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

function readAll(storage: LogStorage): RunEntry[] {
  try {
    return parseRunLog(storage.getItem(RUN_LOG_KEY));
  } catch {
    return [];
  }
}

/** A log of every send, kept in the browser only. */
export function createRunLog(storage: LogStorage, options: RunLogOptions = {}) {
  const now = options.now ?? (() => new Date());
  const newId = options.newId ?? (() => crypto.randomUUID());

  return {
    /** All entries, newest first. */
    list(): RunEntry[] {
      return readAll(storage);
    },

    /** Save a send at the top of the log. Returns the saved entry, or null if storage refused it. */
    add(entry: NewRunEntry): RunEntry | null {
      const saved: RunEntry = runEntrySchema.parse({
        ...entry,
        id: newId(),
        at: now().toISOString(),
      });
      const next = [saved, ...readAll(storage)].slice(0, MAX_ENTRIES);
      try {
        storage.setItem(RUN_LOG_KEY, JSON.stringify(next));
      } catch {
        return null;
      }
      return saved;
    },

    clear(): void {
      try {
        storage.removeItem(RUN_LOG_KEY);
      } catch {
        // Nothing to clear if storage is blocked.
      }
    },
  };
}

export type RunLog = ReturnType<typeof createRunLog>;
