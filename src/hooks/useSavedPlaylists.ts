import { useCallback, useEffect, useState } from "react";
import { Confirm, Notify } from "notiflix";
import api from "../services/api";
import type { AITrack } from "./useAIPlaylist";
import { getConfirmOptions, getNotifyOptions } from "./useAudioFiles";

export interface SavedPlaylist {
  id: number;
  title: string;
  track_count: number;
  total_minutes: number;
  created_at: string;
}

/** Playlists saved on the backend for the signed-in user. */
export function useSavedPlaylists(isAuthenticated: boolean) {
  const [playlists, setPlaylists] = useState<SavedPlaylist[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyIds, setBusyIds] = useState<Record<number, boolean>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<SavedPlaylist[]>("/playlists");
      setPlaylists(data);
    } catch (error) {
      console.error("Failed to load playlists:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) refresh();
  }, [isAuthenticated, refresh]);

  const setBusy = (id: number, busy: boolean) =>
    setBusyIds((prev) => ({ ...prev, [id]: busy }));

  const openPlaylist = async (id: number): Promise<AITrack[]> => {
    setBusy(id, true);
    try {
      const { data } = await api.get<{ tracks: AITrack[] }>(`/playlists/${id}`);
      return data.tracks;
    } catch (error) {
      console.error("Failed to open playlist:", error);
      Notify.failure("Failed to open playlist", getNotifyOptions());
      return [];
    } finally {
      setBusy(id, false);
    }
  };

  const deletePlaylist = async (playlist: SavedPlaylist) => {
    const confirmed = await new Promise<boolean>((resolve) => {
      Confirm.show(
        "Delete Playlist",
        `Are you sure you want to delete "${playlist.title}"? This action cannot be undone.`,
        "Delete",
        "Cancel",
        () => resolve(true),
        () => resolve(false),
        getConfirmOptions(),
      );
    });
    if (!confirmed) return;

    setBusy(playlist.id, true);
    try {
      await api.delete(`/playlists/${playlist.id}`);
      setPlaylists((prev) => prev.filter((p) => p.id !== playlist.id));
      Notify.success("Playlist deleted", getNotifyOptions());
    } catch (error) {
      console.error("Failed to delete playlist:", error);
      Notify.failure("Failed to delete playlist", getNotifyOptions());
    } finally {
      setBusy(playlist.id, false);
    }
  };

  return { playlists, loading, busyIds, refresh, openPlaylist, deletePlaylist };
}
