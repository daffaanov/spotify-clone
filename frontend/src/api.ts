const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message ?? 'Request failed');
  }

  return response.json() as Promise<T>;
}

export const api = {
  loginUrl: `${API_BASE_URL}/api/auth/login`,
  status: () => request<AuthStatus>('/api/spotify/status'),
  me: () => request<SpotifyProfile>('/api/spotify/me'),
  playlists: () => request<SpotifyPaging<SpotifyPlaylist>>('/api/spotify/playlists'),
  topTracks: () => request<SpotifyPaging<SpotifyTrack>>('/api/spotify/top-tracks'),
  recentlyPlayed: () => request<SpotifyPaging<RecentlyPlayedItem>>('/api/spotify/recently-played'),
  albums: () => request<SpotifyPaging<SavedAlbumItem>>('/api/spotify/albums'),
  search: (query: string) => request<SearchResponse>(`/api/spotify/search?q=${encodeURIComponent(query)}`),
  logout: () =>
    fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'DELETE',
      credentials: 'include',
    }),
};

export type AuthStatus = {
  authenticated: boolean;
  expiresAt?: string;
};

export type SpotifyImage = {
  url: string;
  width: number;
  height: number;
};

export type SpotifyProfile = {
  display_name: string;
  email?: string;
  followers?: { total: number };
  images?: SpotifyImage[];
};

export type SpotifyPaging<T> = {
  items: T[];
  total?: number;
};

export type SpotifyArtist = {
  id: string;
  name: string;
  images?: SpotifyImage[];
};

export type SpotifyAlbum = {
  id: string;
  name: string;
  images?: SpotifyImage[];
  artists?: SpotifyArtist[];
};

export type SpotifyTrack = {
  id: string;
  name: string;
  duration_ms: number;
  artists: SpotifyArtist[];
  album: SpotifyAlbum;
  preview_url?: string;
};

export type SpotifyPlaylist = {
  id: string;
  name: string;
  description?: string;
  images?: SpotifyImage[];
  owner?: { display_name: string };
  tracks?: { total: number };
};

export type RecentlyPlayedItem = {
  track: SpotifyTrack;
  played_at: string;
};

export type SavedAlbumItem = {
  album: SpotifyAlbum;
  added_at: string;
};

export type SearchResponse = {
  tracks?: SpotifyPaging<SpotifyTrack>;
  artists?: SpotifyPaging<SpotifyArtist>;
  albums?: SpotifyPaging<SpotifyAlbum>;
  playlists?: SpotifyPaging<SpotifyPlaylist>;
};
