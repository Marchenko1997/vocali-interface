# Vocali

A voice-controlled audio platform with real-time transcription, Spotify integration, and multilingual voice commands. Built with React 19 and a FastAPI backend.

## Features

- **Real-time recording** with live transcription via Speechmatics WebSocket API
- **Spotify integration** — search, play, and browse tracks with infinite scroll
- **Favorites** — save and manage favorite Spotify tracks
- **My Playlists** — every AI playlist (voice or MCP client) is saved on the backend; open it in the Spotify panel or delete it
- **Voice commands** — control playback, recording, favorites, moods, and AI playlist generation hands-free (EN/RU/UK)
- **AI voice agent** — understands free-form phrases the fixed commands miss, including several actions in one phrase
- **Vocali Studio** — real-time audio visualizer with multiple modes, moods, and audio sources
- **Audio file management** — upload, playback with waveform visualization, download transcriptions
- **Auth** — login, register, password reset with JWT tokens

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| State | Redux Toolkit |
| Transcription | Speechmatics real-time API (recording), Groq Whisper via backend (voice commands) |
| AI | OpenRouter via backend (voice agent, AI playlists) |
| Music | Spotify API (via FastAPI backend), Jamendo full-length tracks (AI playlists, via backend), Deezer and MusicBrainz APIs (Insights) |
| Audio | WaveSurfer.js, Web Audio API |
| Backend | FastAPI (separate repo, deployed on Render) |
| Hosting | Vercel |

## Vocali Studio

A built-in audio visualizer at `/studio` that reacts to live audio in real time.

![Vocali Studio](./src/assets/visual.png)

### Audio Sources

- **Microphone** — captures sound via mic input (e.g. music playing through speakers)
- **System Audio** — captures audio directly from a browser tab using the `getDisplayMedia` API (user selects a tab and checks "Share tab audio" in the browser dialog)

### Moods

Select a mood to change the color palette and default visualization mode:

| Mood | Default Mode | Color Palette |
|------|-------------|---------------|
| 🌙 Chill | Wave | Blue tones |
| 🔥 Party | Particles | Red/orange tones |
| 🧠 Focus | Spectrum | Green tones |
| 🌑 Dark | Circle | Purple tones |

### Visualization Modes

| Mode | Description |
|------|-------------|
| 📊 Spectrum | Frequency bars mirrored around the center |
| 🌊 Wave | Oscilloscope-style waveform |
| 🔵 Circle | Radial frequency bars around a pulsing ring |
| ✨ Particles | Particles that explode from the center on bass hits |

### Sensitivity Slider

Adjust how strongly the visualizer reacts to audio (0.2x – 3.0x) in real time.

## Insights

A dedicated dashboard at `/insights` that visualizes music trends and artist data from free APIs (`src/services/musicApi.ts`):

- **Deezer** — charts, artist search, top tracks, albums, similar artists and tracks. Deezer sends no CORS headers, so calls go through the `/deezer` proxy (`vite.config.ts` in dev, `vercel.json` in production).
- **MusicBrainz** — artist genres and artists by genre. Called from the browser; limited to about one request per second, so genres can take a few seconds to load.

Charts are regional (Deezer uses the requester's country), artist numbers are Deezer fans, and similarity percentages follow Deezer's order rather than a real score. Last.fm was dropped because its API now requires a paid Pro subscription.

### Features

- **Top Artists & Tracks** — view popular artists and top tracks.
- **Interactive Charts** — features a Top Artists bar chart and a Genre donut chart for a visual breakdown of musical tags.
- **Artist Search & Details** — search for any artist or click on an artist from the chart to dynamically view their specific top tags and statistics.
- **Modern UI** — styled with a glassmorphism design and neon accents, fully supporting both dark and light themes.

## Voice Commands

Voice control supports **English**, **Russian**, and **Ukrainian**. Toggle the microphone icon in the header to activate. Requires a signed-in user.

How it works (`src/hooks/useVoiceCommands.ts`):

1. The microphone volume is checked every 50 ms (`src/hooks/speechSegmenter.ts`, Web Audio `AnalyserNode`). Recording starts when you speak and stops after 0.7 s of silence, so each phrase is sent whole to `POST /voice/transcribe` (Groq Whisper on the backend). Silence is never sent.
2. The text is matched against the fixed commands below (`src/constants/voiceCommands.ts`).
3. If nothing matches, the phrase is sent to the AI voice agent (see below).

| Action | EN | RU | UK |
|--------|----|----|-----|
| Play track | `play / start / launch / open / put on / turn on / search for / find / i want to hear / play me <query>` | `играй / включи / поставь / запусти / воспроизведи <query>` | `грай / увімкни / постав / запусти / відтвори <query>` |
| Pause | `pause / stop / halt / freeze / mute / quiet / silence / be quiet` | `пауза / стоп / остановить / тишина` | `пауза / стоп / зупини` |
| Next track | `next / skip / forward / next one / another one / change song / change track` | `следующий / дальше / далее / вперёд / пропусти` | `наступний / далі / вперед / пропусти` |
| Previous | `previous / back / rewind / prev / last one / that one again` | `предыдущий / назад / вернись` | `попередній / назад / поверни` |
| Favorite | `favorite / like / save / bookmark` | `в избранное / лайк / сохранить / запомни` | `до улюблених / лайк / зберегти` |
| Unfavorite | `remove from favorites / remove from favourites / remove favorite / remove favourite / delete from favorites / delete from favourites / delete favorite / delete favourite / unfavorite / unlike / unheart / remove bookmark / unsave` | `удалить из избранного / убрать из избранного / удали из избранного / убери из избранного / не нравится / разлюбить` | `видалити з улюблених / прибрати з улюблених / видали з улюблених / не подобається` |
| Record | `start recording / stop recording / record` | `начать запись / остановить запись / записать` | `почати запис / зупинити запис / записати` |
| Create playlist | `create / make / generate / build playlist` | `создай / сделай / сгенерируй плейлист` | `зроби / створи / згенеруй плейлист` |
| Mood | `chill / party / focus / dark (mode)` | `режим чилл / режим вечеринки / режим фокуса / тёмный режим` | `режим чіл / режим вечірки / режим фокусу / темний режим` |

Fixed commands must match the whole phrase. Phrases starting with a play word (`включи ...`) are treated as a track search, except when the rest is a next/previous command (`поставь следующую` skips to the next track).

### AI Voice Agent

Phrases that match no fixed command go to `POST /voice/agent`. An LLM picks one or more actions (tool calling) and the app runs them with the same handlers as the fixed commands.

| Agent action | Handler |
|--------------|---------|
| `play` | `onPlay(query)` |
| `pause` / `next_track` / `previous_track` | `onPause` / `onNext` / `onPrevious` |
| `favorite` / `unfavorite` | `onFavorite` / `onUnfavorite` |
| `toggle_record` | `onRecord` |
| `set_mood` | `onMoodChange(mood_id)` |
| `generate_playlist` | `onGeneratePlaylist(prompt)` |

Examples: "хочу послушать Coldplay", "эта надоела", "next song and like it", "хочется чего-то спокойного для учёбы на час".

Known limitations:

- Short single words are sometimes misheard by Whisper (e.g. "пауза" as "pausa"); the agent ignores phrases it cannot map to an action.
- A quiet first sound (e.g. "в" in "включи") can be cut off, because recording starts only once the volume crosses the threshold.
- Loud music from speakers can keep the phrase open until the 10 s limit; headphones avoid this.
- `next_track` / `previous_track` do nothing when no track is playing.
- `toggle_record` toggles, so "start recording" stops a recording that is already running.

### AI Playlist Generation

Voice commands can generate full playlists via AI. Say something like:

- "create jazz playlist for 30 minutes"
- "create chill playlist music for 2 hours"

The command is transcribed by Whisper and matched by `PLAYLIST_REGEX` in `src/constants/voiceCommands.ts` (or chosen by the voice agent). The prompt is sent to `POST /ai/playlist` on the backend (bearer token required), which uses OpenRouter AI (`openai/gpt-oss-120b`) to parse the intent — extracting genre, duration and Jamendo tags. The backend fills the requested time with full-length, Creative Commons tracks from Jamendo and saves the playlist. The queue is displayed in the SpotifyPanel under the label **"AI Playlist · N tracks"**.

Tracks with a `stream_url` play in `StreamPlayer` (`src/components/StreamPlayer.tsx`), a plain `<audio>` element with the artist credit and license link, instead of the Spotify embed. When a track ends, the next one in the AI playlist starts; voice "next" / "previous" also move through the AI playlist. Spotify tracks still use the embed, which plays 30-second previews unless the visitor is signed in to Spotify.

## Setup

```bash
git clone <repository-url>
cd vocali-interface
pnpm install
```

### Environment Variables

Create a `.env` file based on `.env.example`:

```
VITE_API_BASE_URL=http://localhost:8000
VITE_SPEECHMATICS_API_KEY=your_speechmatics_api_key
```

- `VITE_API_BASE_URL` — FastAPI backend URL, without `/api` and without a trailing slash
- `VITE_SPEECHMATICS_API_KEY` — API key from [Speechmatics](https://www.speechmatics.com/) for real-time transcription
To point local development at a local backend without touching `.env`, put `VITE_API_BASE_URL=http://localhost:8000` in `.env.local` (git-ignored, read by Vite on top of `.env`).

### Run

Start the backend first (see the backend repo README), then:

```bash
pnpm run dev
```

The app runs at `http://localhost:3000`. Restart the dev server after changing any `.env` file.

## Deployment

The app is deployed on **Vercel**; every push to `main` triggers a new deployment.

- Set `VITE_API_BASE_URL` (the Render backend URL) and the other `VITE_*` keys in Vercel → Settings → Environment Variables for the Production environment.
- `VITE_*` values are baked in at build time, so redeploy after changing them.
- When an API contract changes in both repos, deploy the backend first and the frontend right after.

## Scripts

- `pnpm run dev` — development server
- `pnpm run build` — production build
- `pnpm run preview` — preview production build
- `pnpm run lint` — ESLint

## Project Structure

```
src/
  components/     UI components (SpotifyPanel, FavoritesPanel, RealTimeRecording, studio/, etc.)
  constants/      Voice commands, studio config
  hooks/          useSpotify, useVoiceCommands, useAIPlaylist, useAudioFiles, useAudioAnalyzer, useVisualizer, useInsights
  pages/          Main, Studio, Insights, auth pages (Login, Register, Confirmation, ForgotPassword, ResetPassword)
  redux/          Store and auth slice
  services/       API client (adds the bearer token), Spotify and Insights music services
  types/          TypeScript interfaces
```
