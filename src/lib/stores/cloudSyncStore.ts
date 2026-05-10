import { create } from "zustand";

export type CloudSyncPhase = "idle" | "scheduled" | "syncing" | "offline" | "error";

export interface CloudSyncUiState {
  phase: CloudSyncPhase;
  isSyncing: boolean;
  isScheduled: boolean;
  lastReason?: string;
  lastSyncedAt?: string;
  lastError?: string;
  userEmail?: string;
  setCloudSyncState: (state: CloudSyncUiPatch) => void;
}

export type CloudSyncUiPatch = Partial<Omit<CloudSyncUiState, "setCloudSyncState">>;

export const useCloudSyncStore = create<CloudSyncUiState>((set) => ({
  phase: "idle",
  isSyncing: false,
  isScheduled: false,
  setCloudSyncState: (state) => set(state),
}));
