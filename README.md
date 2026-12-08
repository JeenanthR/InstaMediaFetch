# 📥 InstaMediaFetch Bot

A fast, lightweight, and serverless **Telegram Bot** built with Node.js that fetches and downloads public **Instagram Photos, Reels, and Carousel posts** directly inside Telegram chat—hosted 100% free on **Vercel**.

[![Deploy with Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://instamediafetch.vercel.app)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Telegram Bot API](https://img.shields.io/badge/Telegram-Bot%20API-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/api)

---

## ✨ Features

- **📸 Single Photos & Videos:** Instantly downloads high-resolution images and reels.
- **🎠 Carousel / Album Support:** Fetches multi-item posts (up to 10 items) and sends them cleanly as a Telegram media group.
- **🧹 Auto URL Cleaning:** Automatically strips Instagram tracking parameters (e.g., `?igsh=...`, `?bqrl=...`) before fetching.
- **🛡️ Smart Buffer Fallback:** Automatically downloads and streams media as a buffer if Telegram's direct CDN fetch encounters restrictions (`WEBPAGE_CURL_FAILED`).
- **⚡ 100% Serverless & Always-On:** Powered by Vercel Serverless Functions with Telegram Webhooks—zero sleep delays and zero hosting costs.

---

## 📂 Project Structure

```text
InstaMediaFetch/
├── api/
│   ├── bot.js          # Main Telegram Webhook handler & media sender
│   └── snapsave.js     # Media extraction module
├── .gitignore
├── package.json
├── vercel.json
└── README.md
