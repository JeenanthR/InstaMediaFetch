const axios = require('axios');
require('cheerio');

const TelegramBot = require('node-telegram-bot-api');
const snapsave = require('./snapsave');
require('dotenv').config();

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token);

const GITHUB_URL = 'https://github.com/JeenanthR';
const DEPLOY_URL = 'https://instamediafetch.vercel.app';
const FOOTER_CAPTION = `✅ <b>Downloaded via InstaMediaFetch</b>\n👨‍💻 Dev: <a href="${GITHUB_URL}">GitHub</a> | 🌐 <a href="${DEPLOY_URL}">Project Link</a>`;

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
          `👋 Hello ${username}!\n\nSend me any public Instagram <b>Photo, Carousel, or Reels</b> link to download.\n\n━━━━━━━━━━━━━━━━━━\n👨‍💻 Developed by <a href="${GITHUB_URL}">JeenanthR</a>\n🌐 Live Server: <a href="${DEPLOY_URL}">instamediafetch.vercel.app</a>`,
          { parse_mode: 'HTML', disable_web_page_preview: true }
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
        const mediaList = result?.data;

        if (!result?.status || !Array.isArray(mediaList) || mediaList.length === 0) {
          const reason = result?.msg ? `\n(${result.msg})` : '';
          await bot.sendMessage(chatId, `❌ Could not retrieve media. Make sure the account is public.${reason}`);
          return res.status(200).end();
        }

        if (mediaList.length === 1) {
          const mediaUrl = mediaList[0].url;
          const isReelOrVideo = cleanUrl.includes('/reel/') || cleanUrl.includes('/tv/') || mediaUrl.includes('.mp4');

          try {
            if (isReelOrVideo) {
              await bot.sendChatAction(chatId, 'upload_video');
              await bot.sendVideo(chatId, mediaUrl, {
                caption: FOOTER_CAPTION,
                parse_mode: 'HTML'
              });
            } else {
              await bot.sendChatAction(chatId, 'upload_photo');
              await bot.sendPhoto(chatId, mediaUrl, {
                caption: FOOTER_CAPTION,
                parse_mode: 'HTML'
              });
            }
          } catch (telegramSendErr) {
            const fileRes = await axios.get(mediaUrl, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(fileRes.data);
            const contentType = fileRes.headers['content-type'] || '';

            if (contentType.includes('video') || isReelOrVideo) {
              await bot.sendVideo(
                chatId,
                buffer,
                { caption: FOOTER_CAPTION, parse_mode: 'HTML' },
                { filename: 'video.mp4', contentType: 'video/mp4' }
              );
            } else {
              await bot.sendPhoto(
                chatId,
                buffer,
                { caption: FOOTER_CAPTION, parse_mode: 'HTML' },
                { filename: 'image.jpg', contentType: 'image/jpeg' }
              );
            }
          }
        } 
         else {
          const mediaGroup = mediaList.slice(0, 10).map((item, index) => {
            const isVideo = item.url.includes('.mp4');
            return {
              type: isVideo ? 'video' : 'photo',
              media: item.url,
              caption: index === 0 ? FOOTER_CAPTION : '',
              parse_mode: index === 0 ? 'HTML' : undefined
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
