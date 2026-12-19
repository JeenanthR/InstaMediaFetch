const axios = require('axios');
require('cheerio');

const TelegramBot = require('node-telegram-bot-api');
const snapsave = require('./snapsave');
require('dotenv').config();

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token);

const REPO_URL = 'https://github.com/JeenanthR/InstaMediaFetch';

function cleanMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let url = rawUrl.trim();

  // Fix malformed snapsave URLs like "https://snapsave.app&dl=1"
  if (url.startsWith('https://snapsave.app&')) {
    return null; // Not a valid direct media URL, skip it
  }

  // Ensure URL is valid
  try {
    new URL(url);
    return url;
  } catch (e) {
    return null;
  }
}

function removeDuplicates(mediaList) {
  if (!Array.isArray(mediaList)) return [];

  const uniqueItems = [];
  const seenKeys = new Set();

  for (const item of mediaList) {
    if (!item || !item.url) continue;

    const fixedUrl = cleanMediaUrl(item.url);
    if (!fixedUrl) continue;

    let key = fixedUrl;
    try {
      const parsed = new URL(key);
      const innerUrl = parsed.searchParams.get('url') || parsed.searchParams.get('token');
      if (innerUrl) {
        key = innerUrl.split('?')[0];
      }
    } catch (e) {
    }

    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    uniqueItems.push({ ...item, url: fixedUrl });
  }

  return uniqueItems;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).send('InstaMediaFetch Bot is Active!');
  }

  const update = req.body;

  try {
    if (update.message && update.message.text) {
      const chatId = update.message.chat.id;
      const text = update.message.text.trim();
      const user = update.message.from;
      const username = user.username ? `@${user.username}` : user.first_name;

      if (text.startsWith('/start') || text.startsWith('Hi') || text.includes('Hello')) {
        await bot.sendMessage(
          chatId,
          `👋 Hello ${username}!\n\nSend me any public Instagram <b>Photo, Carousel, or Reels</b> link to download.`,
          { parse_mode: 'HTML' }
        );
        return res.status(200).end();
      }

      if (!text.startsWith('http') || !text.includes('instagram.com')) {
        await bot.sendMessage(chatId, '⚠️ Please send a valid Instagram Post or Reels URL.');
        return res.status(200).end();
      }

      const cleanUrl = text.split('?')[0];

      await bot.sendChatAction(chatId, 'typing');
      await bot.sendMessage(chatId, '⏳ Fetching media...');

      try {
        const result = await snapsave(cleanUrl);
        const rawMediaList = result?.data;

        if (!result?.status || !Array.isArray(rawMediaList) || rawMediaList.length === 0) {
          const reason = result?.msg ? `\n(${result.msg})` : '';
          await bot.sendMessage(chatId, `❌ Could not retrieve media. Make sure the account is public.${reason}`);
          return res.status(200).end();
        }

        const mediaList = removeDuplicates(rawMediaList);

        if (mediaList.length === 0) {
          await bot.sendMessage(chatId, '❌ Could not extract a valid download link. SnapSave may have changed its format or blocked this post.');
          return res.status(200).end();
        }

        if (mediaList.length === 1) {
          const mediaUrl = mediaList[0].url;
          const isReelOrVideo = cleanUrl.includes('/reel/') || cleanUrl.includes('/tv/') || mediaUrl.includes('.mp4');

          try {
            if (isReelOrVideo) {
              await bot.sendChatAction(chatId, 'upload_video');
              await bot.sendVideo(chatId, mediaUrl);
            } else {
              await bot.sendChatAction(chatId, 'upload_photo');
              await bot.sendPhoto(chatId, mediaUrl);
            }
          } catch (telegramSendErr) {
            const fileRes = await axios.get(mediaUrl, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(fileRes.data);
            const contentType = fileRes.headers['content-type'] || '';

            if (contentType.includes('video') || isReelOrVideo) {
              await bot.sendVideo(chatId, buffer, {}, { filename: 'video.mp4', contentType: 'video/mp4' });
            } else {
              await bot.sendPhoto(chatId, buffer, {}, { filename: 'image.jpg', contentType: 'image/jpeg' });
            }
          }
        } else {
          const itemsToSend = mediaList.slice(0, 10);
          await bot.sendChatAction(chatId, 'upload_photo');

          try {
            const mediaGroup = itemsToSend.map((item) => ({
              type: item.url.includes('.mp4') ? 'video' : 'photo',
              media: item.url
            }));
            await bot.sendMediaGroup(chatId, mediaGroup);
          } catch (groupErr) {
            const bufferMediaGroup = await Promise.all(
              itemsToSend.map(async (item) => {
                const fileRes = await axios.get(item.url, { responseType: 'arraybuffer' });
                const contentType = fileRes.headers['content-type'] || '';
                const isVideo = contentType.includes('video') || item.url.includes('.mp4');
                return {
                  type: isVideo ? 'video' : 'photo',
                  media: Buffer.from(fileRes.data)
                };
              })
            );
            await bot.sendMediaGroup(chatId, bufferMediaGroup);
          }
        }

        await bot.sendMessage(
          chatId,
          `🌟 Give me a star on GitHub:\n${REPO_URL}`
        );

      } catch (err) {
        console.error('Error during download:', err.message);
        await bot.sendMessage(chatId, `⚠️ Error: ${err.message}`);
      }
    }

    res.status(200).end();
  } catch (err) {
    console.error('Failed to process update:', err.message);
    res.status(500).end();
  }
};
