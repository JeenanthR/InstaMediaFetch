const axios = require('axios');
require('cheerio');

const TelegramBot = require('node-telegram-bot-api');
const snapsave = require('./snapsave');
require('dotenv').config();

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token);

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
          `👋 Hello ${username}!\n\nSend me any public Instagram Photo, Carousel, or Reels link to download.`
        );
        return res.status(200).end();
      }

      // Instagram URL சரிபார்ப்பு
      if (!text.startsWith('http') || !text.includes('instagram.com')) {
        await bot.sendMessage(chatId, '⚠️ Please send a valid Instagram Post or Reels URL.');
        return res.status(200).end();
      }

      // URL-ல் உள்ள ?igsh=... அல்லது ?bqrl=... போன்ற தேவையற்ற பகுதிகளை நீக்குதல்
      const cleanUrl = text.split('?')[0];

      await bot.sendChatAction(chatId, 'typing');
      await bot.sendMessage(chatId, '⏳ Fetching media...');

      try {
        const result = await snapsave(cleanUrl);
        const mediaList = result?.data;

        if (!result?.status || !Array.isArray(mediaList) || mediaList.length === 0) {
          const reason = result?.msg ? `\n(${result.msg})` : '';
          await bot.sendMessage(chatId, `❌ Could not retrieve media. Make sure the account is public.${reason}`);
          return res.status(200).end();
        }

        // 1. ஒரே ஒரு Image அல்லது Video மட்டும் இருந்தால்
        if (mediaList.length === 1) {
          const mediaUrl = mediaList[0].url;
          const isReelOrVideo = cleanUrl.includes('/reel/') || cleanUrl.includes('/tv/') || mediaUrl.includes('.mp4');

          try {
            if (isReelOrVideo) {
              await bot.sendChatAction(chatId, 'upload_video');
              await bot.sendVideo(chatId, mediaUrl, {
                caption: '✅ Downloaded via InstaMediaFetch'
              });
            } else {
              await bot.sendChatAction(chatId, 'upload_photo');
              await bot.sendPhoto(chatId, mediaUrl, {
                caption: '✅ Downloaded via InstaMediaFetch'
              });
            }
          } catch (telegramSendErr) {
            // Telegram-ஆல் நேரடி URL-ஐ எடுக்க முடியாவிட்டால், சர்வர் வழியாக Buffer-ஆக அனுப்புதல்
            const fileRes = await axios.get(mediaUrl, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(fileRes.data);
            const contentType = fileRes.headers['content-type'] || '';

            if (contentType.includes('video') || isReelOrVideo) {
              await bot.sendVideo(chatId, buffer, { caption: '✅ Downloaded via InstaMediaFetch' }, { filename: 'video.mp4', contentType: 'video/mp4' });
            } else {
              await bot.sendPhoto(chatId, buffer, { caption: '✅ Downloaded via InstaMediaFetch' }, { filename: 'image.jpg', contentType: 'image/jpeg' });
            }
          }
        } 
        // 2. Carousel Post (ஒன்றுக்கு மேற்பட்ட Images/Videos) இருந்தால்
        else {
          const mediaGroup = mediaList.slice(0, 10).map((item, index) => {
            const isVideo = item.url.includes('.mp4');
            return {
              type: isVideo ? 'video' : 'photo',
              media: item.url,
              caption: index === 0 ? '✅ Downloaded via InstaMediaFetch' : ''
            };
          });

          await bot.sendMediaGroup(chatId, mediaGroup);
        }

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
