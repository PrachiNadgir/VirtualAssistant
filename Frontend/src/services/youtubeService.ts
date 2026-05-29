import axios from 'axios';

export type YouTubeVideoResult = {
  title: string;
  videoId: string;
  thumbnail: string;
};

export type YouTubePlaybackRequest = {
  query: string;
  label: string;
};

function normalizeText(value: string) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function stripMusicNoise(command: string) {
  return normalizeText(command)
    .replace(/^(please\s+)?(play|search|open|find|show|listen to|put on)\s+/i, '')
    .replace(/\b(search\s+artist|artist|playlist(?:s)?|song(?:s)?|music|video(?:s)?|official|latest|top|hits?|recommended|suggested|next|track(?:s)?|album(?:s)?)\b/gi, ' ')
    .replace(/\b(the|a|an)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildYouTubeWatchUrl(videoId: string) {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function buildYouTubeSearchUrl(query: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(normalizeText(query))}`;
}

export function resolveYouTubePlaybackRequest(command: string): YouTubePlaybackRequest | null {
  const normalized = normalizeText(command);
  const lower = normalized.toLowerCase();
  if (!lower) return null;

  if (/\bplay\s+next\s+song\b/.test(lower) || /\bnext\s+song\b/.test(lower)) {
    return { query: 'top trending songs', label: 'Play next song' };
  }

  if (/\brecommended\s+song\b/.test(lower) || /\brecommended\s+music\b/.test(lower) || /\bsuggested\s+song\b/.test(lower)) {
    return { query: 'top music hits 2025', label: 'Play recommended song' };
  }

  if (/\bmotivational\s+music\b/.test(lower) || /\bmotivation\b/.test(lower)) {
    return { query: 'motivational music', label: 'Play motivational music' };
  }

  if (/\blofi\b/.test(lower) || /\blo-fi\b/.test(lower)) {
    return { query: 'lofi music', label: 'Play lofi music' };
  }

  if (/\barijit\s+singh\b/.test(lower)) {
    if (/\bplaylist(s)?\b/.test(lower)) {
      return { query: 'Arijit Singh playlists', label: 'Search Arijit Singh playlists' };
    }

    return { query: 'Arijit Singh latest songs', label: 'Play Arijit Singh songs' };
  }

  if (/\bsearch\s+artist\b/.test(lower) || /\bartist\b/.test(lower)) {
    const subject = stripMusicNoise(normalized);
    return {
      query: subject ? `${subject} latest songs` : 'latest songs',
      label: subject ? `Search artist ${subject}` : 'Search artist',
    };
  }

  if (/\bplaylist(s)?\b/.test(lower)) {
    const subject = stripMusicNoise(normalized);
    return {
      query: subject ? `${subject} playlists` : 'music playlists',
      label: subject ? `Search playlists for ${subject}` : 'Search playlists',
    };
  }

  if (/\bmusic\s+video(s)?\b/.test(lower) || /\bopen\s+music\s+video(s)?\b/.test(lower)) {
    const subject = stripMusicNoise(normalized);
    return {
      query: subject ? `${subject} official music video` : 'music videos',
      label: subject ? `Open music videos for ${subject}` : 'Open music videos',
    };
  }

  if (/\bplay\b/.test(lower) || /\bsong\b/.test(lower) || /\bmusic\b/.test(lower)) {
    const subject = stripMusicNoise(normalized);
    return {
      query: subject || 'top trending songs',
      label: subject ? `Play ${subject}` : 'Play a song',
    };
  }

  return null;
}

export async function searchYouTubeVideo(serverURL: string, query: string) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) {
    return null;
  }

  try {
    const base = (serverURL || '').replace(/\/$/, '');
    const response = await axios.get(`${base}/api/youtube/search`, {
      params: { q: normalizedQuery },
      withCredentials: true,
    });

    if (!response.data?.videoId) {
      return null;
    }

    return response.data as YouTubeVideoResult;
  } catch {
    return null;
  }
}