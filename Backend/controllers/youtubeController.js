const { searchYouTubeVideo } = require('../config/youtubeSearch');

const search = async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    if (!query) {
      return res.status(400).json({ message: 'q is required' });
    }

    const video = await searchYouTubeVideo(query, 5);
    if (!video) {
      return res.status(404).json({ message: 'No video found' });
    }

    return res.status(200).json(video);
  } catch (error) {
    const statusCode = error?.statusCode || 500;
    const message = error?.message || 'YouTube search failed';
    console.error('YouTube search error:', error);
    return res.status(statusCode).json({ message });
  }
};

module.exports = {
  search,
};