const axios = require('axios');
require('cheerio');

const TelegramBot = require('node-telegram-bot-api');
const snapsave = require('./snapsave');
require('dotenv').config();

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token);

const REPO_URL = 'https://github.com/JeenanthR/InstaMediaFetch';

// Collection-ல் உள்ள எல்லா படங்களையும் வைத்துக்கொண்டு, திரும்ப வரும் நகல்களை (Duplicates) மட்டும் நீக்குதல்
function removeDuplicates(mediaList) {
  if (!Array.isArray(mediaList)) return [];

  const uniqueItems = [];
  const seenKeys = new Set();

  for (const item of mediaList) {
    if (!item || !item.url) continue;

    // URL-க்குள் token/url parameter இருந்தால் அதையும், இல்லையென்றால் முழு URL-ஐயும் சரிபார்த்தல்
    let key = item.url.trim();
    try {
      const parsed = new URL(key);
      const innerUrl = parsed.searchParams.get('url') || parsed.searchParams.get('token');
      if (innerUrl) {
        key = innerUrl.split('?')[0];
      }
    } catch (e) {
      // சாதாரண URL என்றால் அப்படியே வைத்துக்கொள்ளும்
    }

    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    uniqueItems.push(item);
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

        // Duplicate-களை மட்டும் நீக்கிவிட்டு, Collection-ன் அனைத்துப் படங்களையும் எடுத்தல்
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
        // 2. Carousel / Collection Post (பல Images/Videos) இருந்தால்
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
