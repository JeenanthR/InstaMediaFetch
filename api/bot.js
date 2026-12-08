// Vercel Bundler-க்கு axios மற்றும் cheerio தொகுப்புகளை அடையாளம் காட்ட இவை அவசியம்
require('axios');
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
          `👋 Hello ${username}!\n\nSend me any public Instagram **Photo, Carousel, or Reels** link to download.`
        );
        return res.status(200).end();
      }

      // Instagram URL சரிபார்ப்பு
      if (!text.startsWith('http') || !text.includes('instagram.com')) {
        await bot.sendMessage(chatId, '⚠️ Please send a valid Instagram Post or Reels URL.');
        return res.status(200).end();
      }

      await bot.sendChatAction(chatId, 'typing');
      await bot.sendMessage(chatId, '⏳ Fetching media...');

      try {
        // நேரடியாக snapsave மூலம் இணைப்பை எடுத்தல்
        const result = await snapsave(text);
        const mediaList = result?.data;

        if (!result?.status || !Array.isArray(mediaList) || mediaList.length === 0) {
          await bot.sendMessage(chatId, '❌ Could not retrieve media. Make sure the account is public.');
          return res.status(200).end();
        }

        // 1. ஒரே ஒரு Image அல்லது Video மட்டும் இருந்தால்
        if (mediaList.length === 1) {
          const mediaUrl = mediaList[0].url;
          const isVideo = mediaUrl.includes('.mp4');

          if (isVideo) {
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
        await bot.sendMessage(chatId, '⚠️ An error occurred while processing your request.');
      }
    }

    res.status(200).end();
  } catch (err) {
    console.error('Failed to process update:', err.message);
    res.status(500).end();
  }
};
