const axios = require('axios');

function normalizeQuery(query) {
  return String(query || '').trim();
}

function getThumbnail(snippet) {
  return (
    snippet?.thumbnails?.high?.url ||
    snippet?.thumbnails?.medium?.url ||
    snippet?.thumbnails?.default?.url ||
    ''
  );
}

async function searchYouTubeVideo(query, maxResults = 5) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const normalizedQuery = normalizeQuery(query);

  if (!apiKey) {
    const error = new Error('YOUTUBE_API_KEY is missing');
    error.statusCode = 503;
    throw error;
  }

  if (!normalizedQuery) {
    const error = new Error('q is required');
    error.statusCode = 400;
    throw error;
  }

  const response = await axios.get('https://www.googleapis.com/youtube/v3/search', {
    params: {
      part: 'snippet',
      type: 'video',
      maxResults,
      q: normalizedQuery,
      key: apiKey,
    },
    timeout: 10000,
  });

  const items = Array.isArray(response.data?.items) ? response.data.items : [];
  const item = items.find((entry) => entry?.id?.videoId && entry?.snippet) || null;

  if (!item) {
    return null;
  }

  return {
    title: item.snippet.title || normalizedQuery,
    videoId: item.id.videoId,
    thumbnail: getThumbnail(item.snippet),
  };
}

module.exports = {
  searchYouTubeVideo,
  normalizeQuery,
};