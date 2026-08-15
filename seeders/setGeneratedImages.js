require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoConnection = require('../utilities/connections');
const constants = require('../utilities/constants');
const newsModel = require('../models/news/news.model');

// Brain dir image paths
const brainDir = 'C:\\Users\\kyada\\.gemini\\antigravity\\brain\\9caa73c9-0f16-4266-a892-ab6289bda0a7';
const imagesSource = {
  summitMain: path.join(brainDir, 'gujarat_summit_hall_1786794965705.jpg'),
  summitMou: path.join(brainDir, 'summit_mou_signing_1786795020800.jpg'),
  monsoonRain: path.join(brainDir, 'monsoon_heavy_rainfall_1786795061962.jpg'),
  monsoonRescue: path.join(brainDir, 'monsoon_flood_rescue_1786795225114.jpg'),
};

// Target dirs
const apiPublicDir = path.join(__dirname, '../public/news-images');
const webPublicDir = path.join(__dirname, '../../Khushi_Times_Publisher_Web/public/news-images');

// Ensure dirs exist
fs.mkdirSync(apiPublicDir, { recursive: true });
fs.mkdirSync(webPublicDir, { recursive: true });

// Copy files
const fileMappings = [
  { src: imagesSource.summitMain, name: 'gujarat-summit-main.jpg' },
  { src: imagesSource.summitMou, name: 'gujarat-summit-mou.jpg' },
  { src: imagesSource.monsoonRain, name: 'monsoon-heavy-rain.jpg' },
  { src: imagesSource.monsoonRescue, name: 'monsoon-flood-rescue.jpg' },
];

for (const item of fileMappings) {
  if (fs.existsSync(item.src)) {
    fs.copyFileSync(item.src, path.join(apiPublicDir, item.name));
    fs.copyFileSync(item.src, path.join(webPublicDir, item.name));
    console.log(`✅ Copied ${item.name} to public folders`);
  } else {
    console.warn(`⚠️ Source not found: ${item.src}`);
  }
}

// Update DB articles
async function run() {
  console.log('Connecting to database...');
  await new Promise(r => mongoConnection.readyState === 1 ? r() : mongoConnection.once('open', r));
  const db = mongoConnection.useDb(constants.DEFAULT_DB);
  const News = db.model(constants.MODELS.news, newsModel);

  // Article 1 updates
  const summitCover = '/news-images/gujarat-summit-main.jpg';
  const summitMou = '/news-images/gujarat-summit-mou.jpg';

  const summitArticles = await News.find({
    'seo.slug': { $in: ['gujarat-industrial-summit-2026-pub1', 'gujarat-industrial-summit-2026-gandhinagar'] }
  });

  for (const article of summitArticles) {
    article.coverImage = summitCover;
    let imgCount = 0;
    article.contentBlocks = (article.contentBlocks || []).map(b => {
      if (b.type === 'IMAGE') {
        imgCount++;
        return {
          ...b,
          mediaUrl: imgCount === 1 ? summitCover : summitMou,
          caption: imgCount === 1 ? 'Grand Inauguration of Gujarat Industrial Summit 2026 at Mahatma Mandir' : 'Bilateral business agreement signing at the summit'
        };
      }
      return b;
    });
    article.updatedAtTimestamp = Date.now();
    await article.save();
    console.log(`✅ Updated Summit Article: ${article._id}`);
  }

  // Article 2 updates
  const monsoonCover = '/news-images/monsoon-heavy-rain.jpg';
  const monsoonRescue = '/news-images/monsoon-flood-rescue.jpg';

  const monsoonArticles = await News.find({
    'seo.slug': { $in: ['monsoon-red-alert-saurashtra-pub1', 'monsoon-heavy-rainfall-alert-saurashtra-gujarat-2026'] }
  });

  for (const article of monsoonArticles) {
    article.coverImage = monsoonCover;
    let imgCount = 0;
    article.contentBlocks = (article.contentBlocks || []).map(b => {
      if (b.type === 'IMAGE') {
        imgCount++;
        return {
          ...b,
          mediaUrl: imgCount === 1 ? monsoonCover : monsoonRescue,
          caption: imgCount === 1 ? 'Heavy monsoon downpour brings Saurashtra city streets to standstill' : 'Emergency rescue teams assisting citizens in waterlogged areas'
        };
      }
      return b;
    });
    article.updatedAtTimestamp = Date.now();
    await article.save();
    console.log(`✅ Updated Monsoon Article: ${article._id}`);
  }

  console.log('\n🎉 Successfully updated all articles with generated news images!');
  process.exit(0);
}

run().catch(e => { console.error('Error:', e); process.exit(1); });
