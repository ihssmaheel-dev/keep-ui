export type DiffInput =
  | string
  | number
  | boolean
  | Date
  | null
  | undefined
  | Record<string, unknown>
  | unknown[];

export type DiffViewMode = "auto" | "inline" | "unified" | "split";
export type ResolvedDiffViewMode = "inline" | "unified" | "split";
export type DiffGranularity = "word" | "char" | "line";

export interface AnimatedDiffLabels {
  before?: string;
  after?: string;
  unchanged?: string;
  noChanges?: string;
}

export interface AnimatedDiffProps {
  /** Previous value or snapshot. */
  before: DiffInput;
  /** Current or proposed value/snapshot. */
  after: DiffInput;
  /** Layout mode. "auto" uses inline for single-line scalars/strings and unified for objects or multi-line strings. */
  mode?: DiffViewMode;
  /** Default view mode when mode="auto" or mode switching is enabled. */
  defaultMode?: ResolvedDiffViewMode;
  /** Show an interactive Inline / Unified / Split switcher. */
  showModeToggle?: boolean;
  /** Diff granularity for string values. */
  granularity?: DiffGranularity;
  /** Enable 150-250ms CSS highlight transitions on updates (respects prefers-reduced-motion). */
  animate?: boolean;
  /** Show unchanged rows/lines initially instead of collapsing them. */
  showUnchanged?: boolean;
  /** Custom labels for headers and screen-reader context. */
  labels?: AnimatedDiffLabels;
  /** Custom formatter for scalar or field values. */
  formatValue?: (value: unknown, key?: string) => string;
  /** Callback fired when the active view mode changes. */
  onModeChange?: (mode: ResolvedDiffViewMode) => void;
  /** Optional heading/caption for the diff region. */
  title?: string;
  className?: string;
}

export interface TokenChunk {
  kind: "equal" | "added" | "removed";
  value: string;
}

export interface DiffEntry {
  key: string;
  kind: "added" | "removed" | "modified" | "unchanged";
  beforeValue: unknown;
  afterValue: unknown;
  beforeText: string;
  afterText: string;
}

const CIRCULAR_SENTINEL = Symbol("circular");
const MAX_LCS_CELLS = 250_000;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  if (value instanceof Date || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function isStructured(
  value: unknown,
): value is Record<string, unknown> | unknown[] {
  return Array.isArray(value) || isPlainObject(value);
}

export function scalarEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === "number" && typeof b === "number") {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    if (a === 0 && b === 0) return true;
  }
  if (a instanceof Date && b instanceof Date) {
    const ta = a.getTime();
    const tb = b.getTime();
    return ta === tb || (Number.isNaN(ta) && Number.isNaN(tb));
  }
  return false;
}

export function formatScalar(
  value: unknown,
  key?: string,
  formatValue?: (value: unknown, key?: string) => string,
): string {
  if (value === CIRCULAR_SENTINEL) return "[Circular]";
  if (formatValue) return formatValue(value, key);
  if (value === undefined) return "undefined";
  if (value === null) return "null";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "Invalid Date" : value.toISOString();
  }
  if (typeof value === "number" && Object.is(value, -0)) return "0";
  return String(value);
}

function flattenEntries(
  input: unknown,
  prefix = "",
  seen = new WeakSet<object>(),
): Map<string, unknown> {
  const result = new Map<string, unknown>();

  if (!isStructured(input)) {
    result.set(prefix || "value", input);
    return result;
  }

  if (seen.has(input)) {
    result.set(prefix || "value", CIRCULAR_SENTINEL);
    return result;
  }

  seen.add(input);

  if (Array.isArray(input)) {
    if (input.length === 0 && prefix) {
      result.set(prefix, "[]");
    } else {
      input.forEach((item, index) => {
        const nextKey = prefix ? `${prefix}[${index}]` : `[${index}]`;
        if (isStructured(item)) {
          for (const [k, v] of flattenEntries(item, nextKey, seen)) {
            result.set(k, v);
          }
        } else {
          result.set(nextKey, item);
        }
      });
    }
  } else {
    const entries = Object.entries(input);
    if (entries.length === 0 && prefix) {
      result.set(prefix, "{}");
    } else {
      for (const [key, value] of entries) {
        const nextKey = prefix ? `${prefix}.${key}` : key;
        if (isStructured(value)) {
          for (const [k, v] of flattenEntries(value, nextKey, seen)) {
            result.set(k, v);
          }
        } else {
          result.set(nextKey, value);
        }
      }
    }
  }

  seen.delete(input);
  return result;
}

function tokenize(text: string, granularity: DiffGranularity): string[] {
  if (granularity === "char") return Array.from(text);
  if (granularity === "line") return text.split(/\r?\n/);
  return text.split(/(\s+)/).filter((part) => part.length > 0);
}

export function diffTokens(
  beforeText: string,
  afterText: string,
  granularity: DiffGranularity,
): TokenChunk[] {
  if (beforeText === afterText) {
    return beforeText ? [{ kind: "equal", value: beforeText }] : [];
  }

  const a = tokenize(beforeText, granularity);
  const b = tokenize(afterText, granularity);

  let prefixLen = 0;
  while (
    prefixLen < a.length &&
    prefixLen < b.length &&
    a[prefixLen] === b[prefixLen]
  ) {
    prefixLen++;
  }

  let suffixLen = 0;
  while (
    suffixLen < a.length - prefixLen &&
    suffixLen < b.length - prefixLen &&
    a[a.length - 1 - suffixLen] === b[b.length - 1 - suffixLen]
  ) {
    suffixLen++;
  }

  const aMid = a.slice(prefixLen, a.length - suffixLen);
  const bMid = b.slice(prefixLen, b.length - suffixLen);
  const joiner = granularity === "line" ? "\n" : "";

  const chunks: TokenChunk[] = [];
  if (prefixLen > 0) {
    chunks.push({ kind: "equal", value: a.slice(0, prefixLen).join(joiner) });
  }

  if (aMid.length === 0 && bMid.length === 0) {
    // Nothing in middle
  } else if (aMid.length * bMid.length > MAX_LCS_CELLS) {
    if (aMid.length > 0) {
      chunks.push({ kind: "removed", value: aMid.join(joiner) });
    }
    if (bMid.length > 0) {
      chunks.push({ kind: "added", value: bMid.join(joiner) });
    }
  } else {
    const m = aMid.length;
    const n = bMid.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] =
          aMid[i] === bMid[j]
            ? dp[i + 1][j + 1] + 1
            : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    const raw: TokenChunk[] = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (aMid[i] === bMid[j]) {
        raw.push({ kind: "equal", value: aMid[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        raw.push({ kind: "removed", value: aMid[i] });
        i++;
      } else {
        raw.push({ kind: "added", value: bMid[j] });
        j++;
      }
    }
    while (i < m) {
      raw.push({ kind: "removed", value: aMid[i++] });
    }
    while (j < n) {
      raw.push({ kind: "added", value: bMid[j++] });
    }

    for (const part of raw) {
      const prev = chunks[chunks.length - 1];
      if (prev && prev.kind === part.kind) {
        prev.value = joiner
          ? `${prev.value}${joiner}${part.value}`
          : `${prev.value}${part.value}`;
      } else {
        chunks.push({ ...part });
      }
    }
  }

  if (suffixLen > 0) {
    const suffix = a.slice(a.length - suffixLen).join(joiner);
    const prev = chunks[chunks.length - 1];
    if (prev && prev.kind === "equal") {
      prev.value = joiner
        ? `${prev.value}${joiner}${suffix}`
        : `${prev.value}${suffix}`;
    } else {
      chunks.push({ kind: "equal", value: suffix });
    }
  }

  return chunks;
}

export function computeDiffEntries(
  before: DiffInput,
  after: DiffInput,
  formatValue?: (value: unknown, key?: string) => string,
): {
  structured: boolean;
  isMultilineString: boolean;
  entries: DiffEntry[];
} {
  const structured = isStructured(before) || isStructured(after);
  const isMultilineString =
    typeof before === "string" &&
    typeof after === "string" &&
    (before.includes("\n") || after.includes("\n"));

  if (structured) {
    const beforeMap = isStructured(before) ? flattenEntries(before) : new Map();
    const afterMap = isStructured(after) ? flattenEntries(after) : new Map();
    const keys = Array.from(new Set([...beforeMap.keys(), ...afterMap.keys()]));

    return {
      structured: true,
      isMultilineString: false,
      entries: keys.map((key) => {
        const hasBefore = beforeMap.has(key);
        const hasAfter = afterMap.has(key);
        const bVal = beforeMap.get(key);
        const aVal = afterMap.get(key);

        if (!hasBefore && hasAfter) {
          return {
            key,
            kind: "added",
            beforeValue: undefined,
            afterValue: aVal,
            beforeText: "",
            afterText: formatScalar(aVal, key, formatValue),
          };
        }
        if (hasBefore && !hasAfter) {
          return {
            key,
            kind: "removed",
            beforeValue: bVal,
            afterValue: undefined,
            beforeText: formatScalar(bVal, key, formatValue),
            afterText: "",
          };
        }
        const equal = scalarEqual(bVal, aVal);
        return {
          key,
          kind: equal ? "unchanged" : "modified",
          beforeValue: bVal,
          afterValue: aVal,
          beforeText: formatScalar(bVal, key, formatValue),
          afterText: formatScalar(aVal, key, formatValue),
        };
      }),
    };
  }

  if (isMultilineString) {
    const chunks = diffTokens(String(before), String(after), "line");
    const lineEntries: DiffEntry[] = [];
    let lineNumber = 1;
    for (let idx = 0; idx < chunks.length; idx++) {
      const chunk = chunks[idx];
      const next = chunks[idx + 1];
      if (chunk.kind === "removed" && next?.kind === "added") {
        const removedLines = chunk.value.split("\n");
        const addedLines = next.value.split("\n");
        const pairCount = Math.max(removedLines.length, addedLines.length);
        for (let k = 0; k < pairCount; k++) {
          const hasB = k < removedLines.length;
          const hasA = k < addedLines.length;
          lineEntries.push({
            key: `Line ${lineNumber++}`,
            kind: hasB && hasA ? "modified" : hasB ? "removed" : "added",
            beforeValue: removedLines[k] ?? "",
            afterValue: addedLines[k] ?? "",
            beforeText: removedLines[k] ?? "",
            afterText: addedLines[k] ?? "",
          });
        }
        idx++;
        continue;
      }
      for (const line of chunk.value.split("\n")) {
        lineEntries.push({
          key: `Line ${lineNumber++}`,
          kind:
            chunk.kind === "equal"
              ? "unchanged"
              : chunk.kind === "added"
                ? "added"
                : "removed",
          beforeValue: chunk.kind === "added" ? "" : line,
          afterValue: chunk.kind === "removed" ? "" : line,
          beforeText: chunk.kind === "added" ? "" : line,
          afterText: chunk.kind === "removed" ? "" : line,
        });
      }
    }
    return {
      structured: false,
      isMultilineString: true,
      entries: lineEntries,
    };
  }

  return { structured: false, isMultilineString: false, entries: [] };
}

function parsePathSegments(path: string): (string | number)[] {
  const segments: (string | number)[] = [];
  const pattern = /([^.[\]]+)|\[(\d+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(path)) !== null) {
    if (match[1] !== undefined) {
      segments.push(match[1]);
    } else if (match[2] !== undefined) {
      segments.push(Number(match[2]));
    }
  }
  return segments;
}

function cloneDiffValue(
  value: unknown,
  seen = new WeakMap<object, unknown>(),
): unknown {
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return new Date(value.getTime());
  if (seen.has(value)) return seen.get(value);

  if (Array.isArray(value)) {
    const arr: unknown[] = [];
    seen.set(value, arr);
    for (const item of value) {
      arr.push(cloneDiffValue(item, seen));
    }
    return arr;
  }

  if (isPlainObject(value)) {
    const obj: Record<string, unknown> = {};
    seen.set(value, obj);
    for (const [k, v] of Object.entries(value)) {
      obj[k] = cloneDiffValue(v, seen);
    }
    return obj;
  }

  return value;
}

function getValueAtSegments(
  root: unknown,
  segments: (string | number)[],
): { found: boolean; value: unknown } {
  let current: unknown = root;
  for (const segment of segments) {
    if (current === null || typeof current !== "object") {
      return { found: false, value: undefined };
    }
    if (typeof segment === "number") {
      if (!Array.isArray(current) || !(segment in current)) {
        return { found: false, value: undefined };
      }
      current = current[segment];
    } else {
      if (!isPlainObject(current) || !Object.hasOwn(current, segment)) {
        return { found: false, value: undefined };
      }
      current = current[segment];
    }
  }
  return { found: true, value: current };
}

function applySegmentRevert(
  current: unknown,
  segments: (string | number)[],
  index: number,
  hasBefore: boolean,
  beforeValue: unknown,
): unknown {
  const segment = segments[index];
  const isLast = index === segments.length - 1;

  if (typeof segment === "number") {
    const base = Array.isArray(current) ? [...current] : [];
    if (isLast) {
      if (!hasBefore) {
        if (segment >= 0 && segment < base.length) {
          base.splice(segment, 1);
        }
        return base;
      }
      base[segment] = cloneDiffValue(beforeValue);
      return base;
    }

    base[segment] = applySegmentRevert(
      base[segment],
      segments,
      index + 1,
      hasBefore,
      beforeValue,
    );
    return base;
  }

  const base = isPlainObject(current) ? { ...current } : {};
  if (isLast) {
    if (!hasBefore) {
      delete base[segment];
      return base;
    }
    base[segment] = cloneDiffValue(beforeValue);
    return base;
  }

  base[segment] = applySegmentRevert(
    base[segment],
    segments,
    index + 1,
    hasBefore,
    beforeValue,
  );
  return base;
}

/** Immutably restores a flattened diff path on `after` from `before`. */
export function revertDiffPath<T extends DiffInput>(
  before: T,
  after: T,
  path: string,
): T {
  const segments = parsePathSegments(path);
  if (segments.length === 0) {
    return cloneDiffValue(before) as T;
  }
  const { found, value } = getValueAtSegments(before, segments);
  return applySegmentRevert(after, segments, 0, found, value) as T;
}
