const axios = require('axios');
require('cheerio');

const TelegramBot = require('node-telegram-bot-api');
const snapsave = require('./snapsave');
require('dotenv').config();

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token);

const REPO_URL = 'https://github.com/JeenanthR/InstaMediaFetch';

// Duplicate இணைப்புகளை நீக்கும் Function
function removeDuplicates(mediaList) {
  const seen = new Set();
  return mediaList.filter((item) => {
    if (!item || !item.url) return false;
    try {
      // URL-ன் அடிப்படைப் பெயரை (Filename / Path) வைத்து Duplicate-ஐக் கண்டறிதல்
      const parsedUrl = new URL(item.url);
      // சில CDN இணைப்புகளில் token/url parameter-க்குள் உண்மையான இணைப்பு இருக்கும்
      const innerUrl = parsedUrl.searchParams.get('url') || item.url;
      const cleanPath = innerUrl.split('?')[0].split('/').pop();
      const key = cleanPath || item.url.split('?')[0];

      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    } catch (e) {
      const clean = item.url.split('?')[0];
      if (seen.has(clean)) return false;
      seen.add(clean);
      return true;
    }
  });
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

      // வரவேற்புச் செய்தி
      if (text.startsWith('/start') || text.startsWith('Hi') || text.includes('Hello')) {
        await bot.sendMessage(
          chatId,
          `👋 Hello ${username}!\n\nSend me any public Instagram <b>Photo, Carousel, or Reels</b> link to download.`,
          { parse_mode: 'HTML' }
        );
        return res.status(200).end();
      }

      // Instagram URL சரிபார்ப்பு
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

        // Duplicate-களை நீக்குதல்
        const mediaList = removeDuplicates(rawMediaList);

        // 1. ஒரே ஒரு Image அல்லது Video மட்டும் இருந்தால்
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
        } 
        // 2. Carousel Post (உண்மையிலேயே ஒன்றுக்கு மேற்பட்ட Images/Videos) இருந்தால்
        else {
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

        // 3. GitHub Star Card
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
