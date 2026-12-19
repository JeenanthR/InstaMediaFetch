# 📥 InstaMediaFetch Bot

A fast, lightweight, and serverless **Telegram Bot** built with Node.js that fetches and downloads public **Instagram Photos, Reels, and Carousel posts** directly inside Telegram chat—powered by **RapidAPI** and hosted 100% free on **Vercel**.

[![Deploy with Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://instamediafetch.vercel.app)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Telegram Bot API](https://img.shields.io/badge/Telegram-Bot%20API-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/api)
[![RapidAPI](https://img.shields.io/badge/Powered%20by-RapidAPI-0055DA?style=for-the-badge&logo=rapidapi&logoColor=white)](https://rapidapi.com/)

---

## ✨ Features

- **📸 Single Photos & Videos:** Instantly downloads high-resolution images and reels.
- **🎠 Carousel / Album Support:** Fetches multi-item posts (up to 10 items) and sends them cleanly as a Telegram media group.
- **🧹 Auto URL Cleaning:** Automatically strips Instagram tracking parameters (e.g., `?igsh=...`, `?bqrl=...`) before fetching.
- **🔌 Reliable RapidAPI Backend:** Uses the `Instagram Downloader - Scraper` RapidAPI `/scraper` endpoint for stable media extraction without fragile HTML scrapers.
- **🛡️ Smart Buffer Fallback:** Automatically downloads and streams media as a buffer if Telegram's direct CDN fetch encounters restrictions (`WEBPAGE_CURL_FAILED`).
- **⚡ 100% Serverless & Always-On:** Powered by Vercel Serverless Functions with Telegram Webhooks—zero sleep delays and zero hosting costs.

---

## 📂 Project Structure

    InstaMediaFetch/
    ├── api/
    │   ├── bot.js          # Main Telegram Webhook handler & media sender
    │   └── instagram.js    # RapidAPI /scraper media extraction module
    ├── .gitignore
    ├── package.json
    ├── vercel.json
    └── README.md

---

## 🚀 Setup & Deployment Guide

### 1. Clone the Repository
    git clone https://github.com/JeenanthR/InstaMediaFetch.git
    cd InstaMediaFetch

### 2. Install Dependencies
    npm install

### 3. Configure Environment Variables
Create a `.env` file in the root directory (or add these directly in your Vercel Project Settings):
    BOT_TOKEN=your_telegram_bot_token_from_botfather
    RAPIDAPI_KEY=your_rapidapi_key

### 4. Deploy to Vercel
1. Push your code to GitHub.
2. Import the repository into [Vercel](https://vercel.com/).
3. Add `BOT_TOKEN` and `RAPIDAPI_KEY` under **Settings → Environment Variables**.
4. Deploy the project.

### 5. Set Telegram Webhook
Run the following URL in your browser once (replace `<BOT_TOKEN>` and `<YOUR_VERCEL_DOMAIN>`):
    https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://<YOUR_VERCEL_DOMAIN>/api/bot&drop_pending_updates=true

---

## 💬 Usage

1. Open the bot on Telegram and send `/start`.
2. Paste any public Instagram **Post**, **Reels**, or **Carousel** link.
3. Receive your media directly in the chat within seconds!

---

## ⚠️ Disclaimer

This project is intended for personal and educational use only. Please respect copyright laws and Instagram's Terms of Service. Only public posts are supported.

---

## 👨‍💻 Author

**JeenanthR**
- GitHub: [@JeenanthR](https://github.com/JeenanthR)

⭐ *If you find this project useful, please consider giving it a star on GitHub!*
