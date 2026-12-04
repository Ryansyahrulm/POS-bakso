import { createEmptyDraft, createInitialPosState } from '@/data/seed';
import type { PosState } from '@/types/pos';

export const STORAGE_KEY = 'mbma_pos_state_v2';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidState(candidate: unknown): candidate is PosState {
  if (!isRecord(candidate)) return false;
  if (candidate.version !== 2) return false;
  if (typeof candidate.nextOrderNumber !== 'number') return false;
  if (!Array.isArray(candidate.menu)) return false;
  if (!Array.isArray(candidate.orders)) return false;
  if (!Array.isArray(candidate.alerts)) return false;
  if (!isRecord(candidate.draft)) return false;
  return true;
}

export function loadPosState(): PosState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialPosState();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidState(parsed)) {
      return createInitialPosState();
    }
    return {
      ...parsed,
      draft: {
        ...createEmptyDraft(),
        ...parsed.draft,
        quantities: isRecord(parsed.draft.quantities) ? parsed.draft.quantities : {},
        flavorNotes: Array.isArray(parsed.draft.flavorNotes)
          ? parsed.draft.flavorNotes
          : [],
      },
    };
  } catch {
    return createInitialPosState();
  }
}

export type SaveStorageResult =
  | { ok: true }
  | { ok: false; error: string };

export function savePosState(state: PosState): SaveStorageResult {
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Gagal menulis ke penyimpanan lokal';
    return { ok: false, error: message };
  }
}
