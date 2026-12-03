import { ExternalLink } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

interface StreamPlayerProps {
  track: {
    name: string;
    artist?: string;
    image?: string | null;
    uri?: string;
    stream_url: string;
    license_url?: string;
  };
  onEnded: () => void;
}

/** Full-length audio player for tracks with a direct stream (Jamendo), with the artist credit the license requires. */
const StreamPlayer = ({ track, onEnded }: StreamPlayerProps) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const accent = isDark ? "rgba(110,231,183,0.85)" : "rgb(6,95,70)";

  return (
    <div
      className="mt-4 rounded-xl p-3"
      style={
        isDark
          ? {
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(52,211,153,0.2)",
              boxShadow: "0 0 24px rgba(52,211,153,0.08)",
              backdropFilter: "blur(8px)",
            }
          : { border: "1px solid var(--border-color)", backgroundColor: "var(--bg-card)" }
      }
    >
      <div className="flex items-center gap-3 mb-3">
        {track.image && (
          <img src={track.image} alt={track.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate" style={{ color: "var(--text-primary)" }}>
            {track.name}
          </p>
          <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
            {track.artist}
          </p>
        </div>
      </div>

      <audio
        key={track.stream_url}
        src={track.stream_url}
        controls
        autoPlay
        onEnded={onEnded}
        className="w-full"
        style={{ colorScheme: isDark ? "dark" : "light" }}
      />

      <div className="flex items-center gap-3 mt-2 text-xs" style={{ color: "var(--text-faint)" }}>
        {track.uri && (
          <a href={track.uri} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1" style={{ color: accent }}>
            Jamendo <ExternalLink className="w-3 h-3" />
          </a>
        )}
        {track.license_url && (
          <a href={track.license_url} target="_blank" rel="noopener noreferrer" style={{ color: accent }}>
            Creative Commons license
          </a>
        )}
      </div>
    </div>
  );
};

export default StreamPlayer;
