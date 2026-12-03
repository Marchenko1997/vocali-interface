import { ListMusic, Loader2, Play, Trash2 } from "lucide-react";
import type { SavedPlaylist } from "../hooks/useSavedPlaylists";
import { useTheme } from "../context/ThemeContext";

interface SavedPlaylistsListProps {
  playlists: SavedPlaylist[];
  loading: boolean;
  busyIds: Record<number, boolean>;
  onOpen: (playlist: SavedPlaylist) => void;
  onDelete: (playlist: SavedPlaylist) => void;
}

const ORANGE = {
  icon: "rgb(251,146,60)",
  iconLight: "rgb(234,88,12)",
  soft: "rgba(249,115,22,0.1)",
  border: "rgba(249,115,22,0.22)",
  glow: "rgba(249,115,22,0.15)",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const SavedPlaylistsList = ({ playlists, loading, busyIds, onOpen, onDelete }: SavedPlaylistsListProps) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const iconColor = isDark ? ORANGE.icon : ORANGE.iconLight;

  const iconBox = isDark
    ? { background: ORANGE.soft, border: `1px solid ${ORANGE.border}`, boxShadow: `0 0 14px ${ORANGE.glow}` }
    : { background: "rgba(249,115,22,0.08)", border: "1px solid rgba(249,115,22,0.18)" };

  return (
    <div
      className="rounded-2xl p-4 sm:p-6 transition-colors duration-300 relative overflow-hidden"
      style={
        isDark
          ? {
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(249,115,22,0.15)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              boxShadow: "0 4px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)",
            }
          : { backgroundColor: "var(--bg-card)", boxShadow: "var(--shadow-card)" }
      }
    >
      {isDark && (
        <div
          className="absolute top-0 left-8 right-8 h-px pointer-events-none"
          style={{ background: "linear-gradient(90deg, transparent, rgba(249,115,22,0.45), rgba(251,191,36,0.4), transparent)" }}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg" style={iconBox}>
            <ListMusic className="h-5 w-5" style={{ color: iconColor }} />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
            My Playlists
          </h2>
        </div>

        {loading && (
          <div
            className="flex items-center space-x-2 px-3 py-1.5 rounded-full text-sm"
            style={
              isDark
                ? { background: ORANGE.soft, border: `1px solid ${ORANGE.border}`, color: "rgba(253,186,116,0.8)" }
                : { background: "var(--bg-card-hover)", color: "var(--text-muted)" }
            }
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Loading...</span>
          </div>
        )}
      </div>

      {playlists.length === 0 && !loading ? (
        <div className="text-center py-12 sm:py-16">
          <div
            className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-2xl mx-auto mb-5"
            style={iconBox}
          >
            <ListMusic className="h-8 w-8 sm:h-10 sm:w-10" style={{ color: iconColor, opacity: 0.6 }} />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold mb-2" style={{ color: "var(--text-muted)" }}>
            No playlists yet
          </h3>
          <p className="text-sm sm:text-base" style={{ color: "var(--text-faint)" }}>
            Say "create chill playlist for 30 minutes" or ask an AI client through MCP
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {playlists.map((playlist) => (
            <div
              key={playlist.id}
              className="rounded-xl p-3 sm:p-4 transition-all duration-300 group relative overflow-hidden"
              style={
                isDark
                  ? { background: "rgba(255,255,255,0.025)", border: "1px solid rgba(249,115,22,0.1)", backdropFilter: "blur(8px)" }
                  : { border: "1px solid var(--border-color)", backgroundColor: "var(--bg-card)" }
              }
              onMouseEnter={(e) => {
                if (isDark) {
                  e.currentTarget.style.border = "1px solid rgba(249,115,22,0.35)";
                  e.currentTarget.style.background = "rgba(249,115,22,0.05)";
                  e.currentTarget.style.boxShadow = "0 0 24px rgba(249,115,22,0.12)";
                } else {
                  e.currentTarget.style.backgroundColor = "var(--bg-card-hover)";
                  e.currentTarget.style.boxShadow = "var(--shadow-card)";
                }
              }}
              onMouseLeave={(e) => {
                if (isDark) {
                  e.currentTarget.style.border = "1px solid rgba(249,115,22,0.1)";
                  e.currentTarget.style.background = "rgba(255,255,255,0.025)";
                } else {
                  e.currentTarget.style.backgroundColor = "var(--bg-card)";
                }
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              {isDark && (
                <div
                  className="absolute top-0 right-0 w-20 h-20 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: "radial-gradient(circle at top right, rgba(249,115,22,0.14) 0%, transparent 70%)" }}
                />
              )}

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                  <div
                    className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex-shrink-0"
                    style={iconBox}
                  >
                    <ListMusic className="h-5 w-5 sm:h-6 sm:w-6" style={{ color: iconColor }} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm sm:text-base truncate" style={{ color: "var(--text-primary)" }}>
                      {playlist.title}
                    </h3>
                    <div
                      className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm mt-1"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <span
                        className="px-2 py-0.5 rounded-md text-xs font-medium"
                        style={
                          isDark
                            ? { background: "rgba(249,115,22,0.08)", color: "rgba(253,186,116,0.75)", border: "1px solid rgba(249,115,22,0.18)" }
                            : { background: "var(--bg-card-hover)", color: "var(--text-muted)" }
                        }
                      >
                        {playlist.track_count} tracks
                      </span>
                      <span>{playlist.total_minutes} min</span>
                      <span style={{ color: isDark ? "rgba(249,115,22,0.35)" : "var(--border-color)" }}>•</span>
                      <span>{formatDate(playlist.created_at)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-1 sm:space-x-2">
                  <button
                    onClick={() => onOpen(playlist)}
                    disabled={busyIds[playlist.id]}
                    className="p-2 sm:p-2.5 rounded-lg flex items-center justify-center transition-all duration-200 focus:outline-none"
                    style={{ color: iconColor, background: isDark ? ORANGE.soft : "rgba(249,115,22,0.08)", border: `1px solid ${ORANGE.border}` }}
                    onMouseEnter={(e) => {
                      if (isDark) e.currentTarget.style.boxShadow = "0 0 14px rgba(249,115,22,0.35)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = "none";
                    }}
                    title="Play in Spotify panel"
                  >
                    {busyIds[playlist.id] ? (
                      <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4 sm:h-5 sm:w-5" />
                    )}
                  </button>

                  <button
                    onClick={() => onDelete(playlist)}
                    disabled={busyIds[playlist.id]}
                    className="p-2 sm:p-2.5 rounded-lg flex items-center justify-center transition-all duration-200 focus:outline-none"
                    style={{ color: "var(--text-muted)", backgroundColor: "transparent", border: "1px solid transparent" }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = isDark ? "rgba(252,165,165,1)" : "#ef4444";
                      e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.1)";
                      e.currentTarget.style.border = "1px solid rgba(239,68,68,0.3)";
                      if (isDark) e.currentTarget.style.boxShadow = "0 0 12px rgba(239,68,68,0.2)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "var(--text-muted)";
                      e.currentTarget.style.backgroundColor = "transparent";
                      e.currentTarget.style.border = "1px solid transparent";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                    title="Delete playlist"
                  >
                    <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedPlaylistsList;
