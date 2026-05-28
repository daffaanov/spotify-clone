import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Home,
  Library,
  LogOut,
  Play,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  UserRound,
} from 'lucide-react';
import {
  api,
  AuthStatus,
  RecentlyPlayedItem,
  SavedAlbumItem,
  SearchResponse,
  SpotifyPlaylist,
  SpotifyProfile,
  SpotifyTrack,
} from './api';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

const fallbackCovers = [
  'linear-gradient(135deg, #1db954, #2563eb)',
  'linear-gradient(135deg, #ff6b6b, #f59e0b)',
  'linear-gradient(135deg, #7c3aed, #06b6d4)',
  'linear-gradient(135deg, #14b8a6, #84cc16)',
];

export function App() {
  const [auth, setAuth] = useState<AuthStatus>({ authenticated: false });
  const [profile, setProfile] = useState<SpotifyProfile | null>(null);
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [topTracks, setTopTracks] = useState<SpotifyTrack[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<RecentlyPlayedItem[]>([]);
  const [albums, setAlbums] = useState<SavedAlbumItem[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);
  const [query, setQuery] = useState('');
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    void bootstrap();
  }, []);

  async function bootstrap() {
    setLoadState('loading');
    try {
      const status = await api.status();
      setAuth(status);

      if (status.authenticated) {
        const [me, playlistData, trackData, recentData, albumData] = await Promise.all([
          api.me(),
          api.playlists(),
          api.topTracks(),
          api.recentlyPlayed(),
          api.albums(),
        ]);
        setProfile(me);
        setPlaylists(playlistData.items ?? []);
        setTopTracks(trackData.items ?? []);
        setRecentlyPlayed(recentData.items ?? []);
        setAlbums(albumData.items ?? []);
      }
      setLoadState('ready');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong');
      setLoadState('error');
    }
  }

  async function onSearch(event: FormEvent) {
    event.preventDefault();
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }

    setSearchResults(await api.search(query.trim()));
  }

  async function logout() {
    await api.logout();
    window.location.reload();
  }

  const heroTrack = useMemo(() => topTracks[0], [topTracks]);
  const displayName = profile?.display_name ?? 'Spotify listener';
  const avatar = profile?.images?.[0]?.url;

  if (!auth.authenticated && loadState !== 'loading') {
    return <LoginScreen error={error} />;
  }

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand">
          <div className="brand-mark">
            <Sparkles size={20} />
          </div>
          <span>Soundspace</span>
        </div>
        <nav>
          <a className="nav-item active" href="#home">
            <Home size={20} />
            Home
          </a>
          <a className="nav-item" href="#search">
            <Search size={20} />
            Search
          </a>
          <a className="nav-item" href="#library">
            <Library size={20} />
            Library
          </a>
        </nav>
      </aside>

      <main className="content" id="home">
        <header className="topbar">
          <form className="search" onSubmit={onSearch} id="search">
            <Search size={18} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tracks, artists, albums"
            />
          </form>
          <div className="profile">
            {avatar ? <img src={avatar} alt="" /> : <UserRound size={20} />}
            <span>{displayName}</span>
            <button className="icon-button" onClick={logout} aria-label="Log out" title="Log out">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        {loadState === 'loading' ? (
          <Loading />
        ) : (
          <>
            <section className="hero">
              <div>
                <p className="eyebrow">Connected to Spotify</p>
                <h1>{heroTrack ? heroTrack.name : `Welcome, ${displayName}`}</h1>
                <p>
                  {heroTrack
                    ? `Your current top track by ${heroTrack.artists.map((artist) => artist.name).join(', ')}`
                    : 'Start exploring your Spotify profile, playlists, saved albums, and music taste.'}
                </p>
                <button className="primary-button">
                  <Play size={18} fill="currentColor" />
                  Play Preview
                </button>
              </div>
              <Cover item={heroTrack} index={0} large />
            </section>

            {searchResults && <SearchResults results={searchResults} />}

            <Section title="Top Tracks">
              <div className="track-list">
                {topTracks.map((track, index) => (
                  <TrackRow key={track.id} track={track} index={index} />
                ))}
              </div>
            </Section>

            <Section title="Your Playlists">
              <div className="grid">
                {playlists.map((playlist, index) => (
                  <PlaylistCard key={playlist.id} playlist={playlist} index={index} />
                ))}
              </div>
            </Section>

            <Section title="Recently Played">
              <div className="grid compact">
                {recentlyPlayed.map((item, index) => (
                  <MediaCard key={`${item.track.id}-${item.played_at}`} track={item.track} index={index} />
                ))}
              </div>
            </Section>

            <Section title="Saved Albums">
              <div className="grid compact" id="library">
                {albums.map((item, index) => (
                  <AlbumCard key={`${item.album.id}-${item.added_at}`} item={item} index={index} />
                ))}
              </div>
            </Section>
          </>
        )}
      </main>

      <footer className="player">
        <div className="now-playing">
          <Cover item={heroTrack} index={1} />
          <div>
            <strong>{heroTrack?.name ?? 'Nothing playing'}</strong>
            <span>{heroTrack?.artists.map((artist) => artist.name).join(', ') ?? 'Choose a track'}</span>
          </div>
        </div>
        <div className="player-controls">
          <button className="icon-button" aria-label="Shuffle" title="Shuffle">
            <Shuffle size={18} />
          </button>
          <button className="icon-button" aria-label="Previous" title="Previous">
            <SkipBack size={18} />
          </button>
          <button className="play-button" aria-label="Play" title="Play">
            <Play size={20} fill="currentColor" />
          </button>
          <button className="icon-button" aria-label="Next" title="Next">
            <SkipForward size={18} />
          </button>
        </div>
        <div className="progress">
          <span />
        </div>
      </footer>
    </div>
  );
}

function LoginScreen({ error }: { error: string }) {
  return (
    <main className="login-screen">
      <section className="login-panel">
        <div className="brand big">
          <div className="brand-mark">
            <Sparkles size={24} />
          </div>
          <span>Soundspace</span>
        </div>
        <h1>Listen through your Spotify account</h1>
        <p>Connect once, then browse your Spotify profile, playlists, albums, and top tracks from this clone UI.</p>
        {error && <p className="error">{error}</p>}
        <a className="primary-button" href={api.loginUrl}>
          <Play size={18} fill="currentColor" />
          Continue with Spotify
        </a>
      </section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function SearchResults({ results }: { results: SearchResponse }) {
  return (
    <Section title="Search Results">
      <div className="grid compact">
        {(results.tracks?.items ?? []).map((track, index) => (
          <MediaCard key={track.id} track={track} index={index} />
        ))}
        {(results.playlists?.items ?? []).map((playlist, index) => (
          <PlaylistCard key={playlist.id} playlist={playlist} index={index} />
        ))}
      </div>
    </Section>
  );
}

function TrackRow({ track, index }: { track: SpotifyTrack; index: number }) {
  return (
    <article className="track-row">
      <span className="track-index">{index + 1}</span>
      <Cover item={track} index={index} />
      <div>
        <strong>{track.name}</strong>
        <span>{track.artists.map((artist) => artist.name).join(', ')}</span>
      </div>
      <span className="album-name">{track.album.name}</span>
      <span>{formatDuration(track.duration_ms)}</span>
    </article>
  );
}

function PlaylistCard({ playlist, index }: { playlist: SpotifyPlaylist; index: number }) {
  return (
    <article className="media-card">
      <Cover item={playlist} index={index} />
      <strong>{playlist.name}</strong>
      <span>{playlist.tracks?.total ?? 0} tracks</span>
    </article>
  );
}

function MediaCard({ track, index }: { track: SpotifyTrack; index: number }) {
  return (
    <article className="media-card">
      <Cover item={track} index={index} />
      <strong>{track.name}</strong>
      <span>{track.artists.map((artist) => artist.name).join(', ')}</span>
    </article>
  );
}

function AlbumCard({ item, index }: { item: SavedAlbumItem; index: number }) {
  return (
    <article className="media-card">
      <Cover item={item.album} index={index} />
      <strong>{item.album.name}</strong>
      <span>{item.album.artists?.map((artist) => artist.name).join(', ')}</span>
    </article>
  );
}

function Cover({
  item,
  index,
  large = false,
}: {
  item?: SpotifyTrack | SpotifyPlaylist | SavedAlbumItem['album'];
  index: number;
  large?: boolean;
}) {
  const images = 'album' in (item ?? {}) ? (item as SpotifyTrack).album.images : item?.images;
  const imageUrl = images?.[0]?.url;
  const style = imageUrl
    ? { backgroundImage: `url(${imageUrl})` }
    : { background: fallbackCovers[index % fallbackCovers.length] };

  return <div className={large ? 'cover large-cover' : 'cover'} style={style} aria-hidden="true" />;
}

function Loading() {
  return (
    <div className="loading">
      <div />
      <span>Loading your Spotify library...</span>
    </div>
  );
}

function formatDuration(duration: number) {
  const minutes = Math.floor(duration / 60000);
  const seconds = Math.floor((duration % 60000) / 1000)
    .toString()
    .padStart(2, '0');
  return `${minutes}:${seconds}`;
}
