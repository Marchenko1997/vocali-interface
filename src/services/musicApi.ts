/**
 * Music data for the Insights page from free sources.
 *
 * Deezer (charts, artists, tracks, albums) goes through the `/deezer` proxy
 * (Vite in dev, vercel.json in prod) because it sends no CORS headers.
 * MusicBrainz (genres) allows browser calls but only about 1 request per second.
 *
 * Results use the Last.fm item shape the Insights components already render.
 */

const DEEZER = "/deezer";
const MUSICBRAINZ = "https://musicbrainz.org/ws/2";
const MB_GAP_MS = 1100;
const HIDDEN_ARTISTS = new Set(["Various Artists", "[unknown]"]);

type Image = { "#text": string; size: string };

const images = (small?: string, medium?: string, big?: string): Image[] => [
  { "#text": small ?? "", size: "small" },
  { "#text": medium ?? "", size: "medium" },
  { "#text": big ?? "", size: "large" },
];

/** Higher in the list means more relevant: 1.0 for the first item down to 0.5 for the last. */
const rankScore = (index: number, total: number) =>
  String(1 - index / (2 * Math.max(total, 1)));

async function deezer(path: string): Promise<any> {
  const res = await fetch(`${DEEZER}${path}`);
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(`Deezer ${path}: ${data.error?.message ?? res.status}`);
  return data;
}

let mbQueue: Promise<unknown> = Promise.resolve();

/** Run MusicBrainz calls one by one with a pause, retrying once when the server is busy. */
function musicbrainz(path: string): Promise<any> {
  const call = async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(`${MUSICBRAINZ}${path}${path.includes("?") ? "&" : "?"}fmt=json`);
      if (res.ok) return res.json();
      await new Promise((r) => setTimeout(r, MB_GAP_MS * 2));
    }
    throw new Error(`MusicBrainz ${path}: busy`);
  };
  const result = mbQueue.then(call);
  mbQueue = result.catch(() => undefined).then(() => new Promise((r) => setTimeout(r, MB_GAP_MS)));
  return result;
}

const artistIds = new Map<string, number>();

async function findArtist(name: string): Promise<any | null> {
  const data = await deezer(`/search/artist?q=${encodeURIComponent(name)}&limit=1`);
  const artist = data.data?.[0] ?? null;
  if (artist) artistIds.set(name, artist.id);
  return artist;
}

async function artistId(name: string): Promise<number | null> {
  return artistIds.get(name) ?? (await findArtist(name))?.id ?? null;
}

const toArtist = (a: any, index = 0, total = 1) => ({
  name: a.name,
  listeners: String(a.nb_fan ?? 0),
  playcount: String(a.nb_fan ?? 0),
  url: a.link ?? "",
  image: images(a.picture_small, a.picture_medium, a.picture_big),
  match: rankScore(index, total),
});

const toTrack = (t: any, index = 0, total = 1) => ({
  name: t.title,
  artist: { name: t.artist?.name ?? "" },
  listeners: String(t.rank ?? 0),
  playcount: String(t.rank ?? 0),
  url: t.link ?? "",
  image: images(t.album?.cover_small, t.album?.cover_medium, t.album?.cover_big),
  match: rankScore(index, total),
});

async function chartTracks(limit: number) {
  const data = await deezer(`/chart/0/tracks?limit=${limit}`);
  return data.data ?? [];
}

async function withFans(artists: any[]) {
  return Promise.all(
    artists.map((a) => deezer(`/artist/${a.id}`).catch(() => a)),
  );
}

export const music = {
  /** Artists from the current track chart, with their Deezer fan counts. */
  async getTopArtists(limit = 12) {
    const tracks = await chartTracks(100);
    const unique = new Map<number, any>();
    for (const t of tracks) if (t.artist && !unique.has(t.artist.id)) unique.set(t.artist.id, t.artist);
    const artists = await withFans([...unique.values()].slice(0, limit));
    return artists.map((a) => toArtist(a));
  },

  async getTopTracks(limit = 10) {
    const tracks = await chartTracks(limit);
    return tracks.map((t: any, i: number) => toTrack(t, i, tracks.length));
  },

  async searchArtist(query: string) {
    const data = await deezer(`/search/artist?q=${encodeURIComponent(query)}&limit=8`);
    return (data.data ?? []).map((a: any) => {
      if (!artistIds.has(a.name)) artistIds.set(a.name, a.id);
      return toArtist(a);
    });
  },

  async getArtistTopTracks(artist: string, limit = 10) {
    const id = await artistId(artist);
    if (!id) return [];
    const data = await deezer(`/artist/${id}/top?limit=${limit}`);
    return (data.data ?? []).map((t: any, i: number, all: any[]) => toTrack(t, i, all.length));
  },

  /** Most popular albums (by Deezer fans) out of the artist's latest 50 releases. */
  async getArtistTopAlbums(artist: string, limit = 8) {
    const id = await artistId(artist);
    if (!id) return [];
    const data = await deezer(`/artist/${id}/albums?limit=50`);
    return (data.data ?? [])
      .filter((a: any) => a.record_type === "album")
      .sort((a: any, b: any) => (b.fans ?? 0) - (a.fans ?? 0))
      .slice(0, limit)
      .map((a: any) => ({
        name: a.title,
        playcount: a.fans ?? 0,
        url: a.link ?? "",
        image: images(a.cover_small, a.cover_medium, a.cover_big),
        artist: { name: artist },
      }));
  },

  /** Related artists in Deezer's order; `match` is derived from that order. */
  async getSimilarArtists(artist: string, limit = 10) {
    const id = await artistId(artist);
    if (!id) return [];
    const data = await deezer(`/artist/${id}/related?limit=${limit}`);
    const related = data.data ?? [];
    return related.map((a: any, i: number) => toArtist(a, i, related.length));
  },

  /** Tracks from the artist's Deezer radio, without the artist's own songs. */
  async getSimilarTracks(artist: string, limit = 10) {
    const id = await artistId(artist);
    if (!id) return [];
    const data = await deezer(`/artist/${id}/radio?limit=50`);
    const others = (data.data ?? []).filter((t: any) => t.artist?.id !== id).slice(0, limit);
    return others.map((t: any, i: number) => toTrack(t, i, others.length));
  },

  /** Genres of the artist from MusicBrainz, most voted first. */
  async getArtistTopTags(artist: string, limit = 6) {
    const found = await musicbrainz(
      `/artist?query=artist:${encodeURIComponent(`"${artist}"`)}&limit=1`,
    );
    const mbid = found.artists?.[0]?.id;
    if (!mbid) return [];
    const data = await musicbrainz(`/artist/${mbid}?inc=genres`);
    return (data.genres ?? [])
      .sort((a: any, b: any) => b.count - a.count)
      .slice(0, limit)
      .map((g: any) => ({ name: g.name, count: g.count }));
  },

  /** Well-known artists tagged with the genre on MusicBrainz, with Deezer pictures and fans. */
  async getTagTopArtists(tag: string, limit = 12) {
    const data = await musicbrainz(
      `/artist?query=tag:${encodeURIComponent(`"${tag}"`)}&limit=${limit + 5}`,
    );
    const names: string[] = (data.artists ?? [])
      .map((a: any) => a.name)
      .filter((name: string) => !HIDDEN_ARTISTS.has(name))
      .slice(0, limit);
    const found = await Promise.all(names.map((n) => findArtist(n).catch(() => null)));
    return names.map((name, i) =>
      found[i] ? toArtist({ ...found[i], name }) : { name, listeners: "0", url: "", image: images() },
    );
  },
};
