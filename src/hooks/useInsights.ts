import { useState, useEffect, useCallback } from "react";
import { music } from "../services/musicApi";
import type { TopArtist, TopTrack, Tag, ArtistAlbum } from "../types/insights";

export const useInsights = () => {
  const [topArtists, setTopArtists] = useState<TopArtist[]>([]);
  const [topTracks, setTopTracks] = useState<TopTrack[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [artistTopTracks, setArtistTopTracks] = useState<TopTrack[]>([]);
  const [artistTracksLoading, setArtistTracksLoading] = useState(false);
  const [artistAlbums, setArtistAlbums] = useState<ArtistAlbum[]>([]);
  const [artistAlbumsLoading, setArtistAlbumsLoading] = useState(false);

  const [similarArtists, setSimilarArtists] = useState<any[]>([]);
  const [similarArtistsLoading, setSimilarArtistsLoading] = useState(false);

  const [similarTracks, setSimilarTracks] = useState<any[]>([]);
  const [similarTracksLoading, setSimilarTracksLoading] = useState(false);

  const [tagArtists, setTagArtists] = useState<any[]>([]);
  const [tagArtistsLoading, setTagArtistsLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);

        const [artists, tracks] = await Promise.all([
          music.getTopArtists(12),
          music.getTopTracks(10),
        ]);

        setTopArtists(artists);
        setTopTracks(tracks);
      } catch (error) {
        console.error(error);
        setError("Failed to load music data");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    if (!selectedArtist) return;

    const loadSimilarArtists = async () => {
      try {
        setSimilarArtistsLoading(true);
        setSimilarArtists(await music.getSimilarArtists(selectedArtist, 10));
      } finally {
        setSimilarArtistsLoading(false);
      }
    };

    loadSimilarArtists();
  }, [selectedArtist]);

  useEffect(() => {
    if (!selectedArtist) return;

    const loadSimilarTracks = async () => {
      try {
        setSimilarTracksLoading(true);
        setSimilarTracks(await music.getSimilarTracks(selectedArtist, 10));
      } finally {
        setSimilarTracksLoading(false);
      }
    };

    loadSimilarTracks();
  }, [selectedArtist]);

  useEffect(() => {
    if (!tags.length) return;

    const mainTag = tags[0]?.name;
    if (!mainTag) return;

    const loadTagArtists = async () => {
      try {
        setTagArtistsLoading(true);
        setTagArtists(await music.getTagTopArtists(mainTag, 12));
      } finally {
        setTagArtistsLoading(false);
      }
    };

    loadTagArtists();
  }, [tags]);

  useEffect(() => {
    if (!selectedArtist) return;

    music
      .getArtistTopTags(selectedArtist, 6)
      .then(setTags)
      .catch((err) => console.warn("Genres unavailable:", err));
  }, [selectedArtist]);

  useEffect(() => {
    if (!selectedArtist) return;
    setArtistAlbumsLoading(true);
    music
      .getArtistTopAlbums(selectedArtist, 8)
      .then(setArtistAlbums)
      .finally(() => setArtistAlbumsLoading(false));
  }, [selectedArtist]);

  useEffect(() => {
    if (!selectedArtist) return;

    const loadArtistTracks = async () => {
      try {
        setArtistTracksLoading(true);

        setArtistTopTracks(await music.getArtistTopTracks(selectedArtist, 10));
      } finally {
        setArtistTracksLoading(false);
      }
    };

    loadArtistTracks();
  }, [selectedArtist]);

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;
    try {
      setLoading(true);
      setTopArtists(await music.searchArtist(searchQuery));
    } catch (error) {
      setError("Search failed");
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  return {
    topArtists,
    topTracks,
    tags,
    selectedArtist,
    setSelectedArtist,
    searchQuery,
    setSearchQuery,
    artistAlbums,
    artistAlbumsLoading,
    artistTopTracks,
    artistTracksLoading,
    similarArtists,
    similarArtistsLoading,
    similarTracks,
    similarTracksLoading,
    tagArtists,
    tagArtistsLoading,
    handleSearch,
    loading,
    error,
  };
};
