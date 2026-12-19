const axios = require('axios');

// RapidAPI: Instagram Downloader - Scraper - Reels IGTV Posts Stories
const RAPIDAPI_HOST = 'instagram-downloader-scraper-reels-igtv-posts-stories.p.rapidapi.com';

async function fetchInstagramMedia(url) {
  const rapidApiKey = process.env.RAPIDAPI_KEY;
  if (!rapidApiKey) {
    return { status: false, msg: 'RAPIDAPI_KEY is missing in Vercel Environment Variables.' };
  }

  try {
    const res = await axios.get(`https://${RAPIDAPI_HOST}/scraper`, {
      params: { url },
      headers: {
        'x-rapidapi-key': rapidApiKey,
        'x-rapidapi-host': RAPIDAPI_HOST
      },
      timeout: 25000
    });

    const items = res.data?.data;
    if (!Array.isArray(items) || items.length === 0) {
      return { status: false, msg: 'No media found for this link.' };
    }

    const mediaList = items
      .filter((item) => item && item.media)
      .map((item) => ({
        url: item.media,
        thumbnail: item.thumb || null,
        isVideo: Boolean(item.isVideo)
      }));

    if (mediaList.length === 0) {
      return { status: false, msg: 'Could not extract media URLs.' };
    }

    return { status: true, data: mediaList };
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    return { status: false, msg };
  }
}

module.exports = fetchInstagramMedia;
