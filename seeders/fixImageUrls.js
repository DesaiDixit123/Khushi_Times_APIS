require('dotenv').config();
const mongoConnection = require('../utilities/connections');
const constants = require('../utilities/constants');
const newsModel = require('../models/news/news.model');
const mongoose = require('mongoose');

// picsum.photos: completely free, no hotlink restrictions, consistent by seed
const NEW_IMAGES = {
  article1: {
    cover: 'https://picsum.photos/seed/summit2026/1200/800',
    images: [
      'https://picsum.photos/seed/summit2026/1200/800',
      'https://picsum.photos/seed/businessmeet/1200/800',
    ],
  },
  article2: {
    cover: 'https://picsum.photos/seed/monsoon2026/1200/800',
    images: [
      'https://picsum.photos/seed/monsoon2026/1200/800',
      'https://picsum.photos/seed/floodcity/1200/800',
    ],
  },
};

async function run() {
  console.log('Connecting...');
  await new Promise(r => mongoConnection.readyState === 1 ? r() : mongoConnection.once('open', r));
  const db = mongoConnection.useDb(constants.DEFAULT_DB);
  const News = db.model(constants.MODELS.news, newsModel);

  const slugsMap = [
    { slugs: ['gujarat-industrial-summit-2026-pub1', 'gujarat-industrial-summit-2026-gandhinagar'], imgs: NEW_IMAGES.article1 },
    { slugs: ['monsoon-red-alert-saurashtra-pub1',   'monsoon-heavy-rainfall-alert-saurashtra-gujarat-2026'], imgs: NEW_IMAGES.article2 },
  ];

  for (const entry of slugsMap) {
    const articles = await News.find({ 'seo.slug': { $in: entry.slugs } });
    for (const article of articles) {
      // Update coverImage
      article.coverImage = entry.imgs.cover;

      // Update IMAGE blocks
      let imgIndex = 0;
      article.contentBlocks = (article.contentBlocks || []).map(block => {
        if (block.type === 'IMAGE') {
          const newUrl = entry.imgs.images[imgIndex] || entry.imgs.cover;
          imgIndex++;
          return { ...block, mediaUrl: newUrl };
        }
        return block;
      });

      article.updatedAtTimestamp = Date.now();
      await article.save();
      console.log(`✅ Updated: ${article.title.substring(0, 50)}...`);
    }
  }

  console.log('\n✅ All image URLs updated to picsum.photos');
  process.exit(0);
}

run().catch(e => { console.error('Error:', e); process.exit(1); });
