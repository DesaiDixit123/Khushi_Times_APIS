require('dotenv').config();
const mongoConnection = require('../utilities/connections');
const constants = require('../utilities/constants');

const publishersModel     = require('../models/publisher/publishers.model');
const newsCategoriesModel = require('../models/masters/news_categories.model');
const languagesModel      = require('../models/masters/languages.model');
const newsModel           = require('../models/news/news.model');
const newsLikesModel      = require('../models/news/news_likes.model');
const usersModel          = require('../models/user/users.model');

const IMAGES = {
  a1: [
    'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=1200&q=80',
    'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=1200&q=80',
  ],
  a2: [
    'https://images.unsplash.com/photo-1504608524841-42584120d238?w=1200&q=80',
    'https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=1200&q=80',
  ],
};

async function run() {
  console.log('⏳ Connecting...');
  await new Promise(r => mongoConnection.readyState === 1 ? r() : mongoConnection.once('open', r));
  const db = mongoConnection.useDb(constants.DEFAULT_DB);

  const Publishers     = db.model(constants.MODELS.publishers,      publishersModel);
  const NewsCategories = db.model(constants.MODELS.news_categories,  newsCategoriesModel);
  const Languages      = db.model(constants.MODELS.languages,        languagesModel);
  const News           = db.model(constants.MODELS.news,             newsModel);
  const NewsLikes      = db.model(constants.MODELS.news_likes,       newsLikesModel);
  const Users          = db.model(constants.MODELS.users,            usersModel);

  // ── Find publisher@khushitimes.com ────────────────────────────────────────
  const publisher = await Publishers.findOne({ email: 'publisher@khushitimes.com' });
  if (!publisher) { console.error('❌ publisher@khushitimes.com not found!'); process.exit(1); }
  console.log('✅ Publisher found:', publisher._id.toString());

  // Use findOne by name since code is not stored for master-seeded categories
  const catBusiness = await NewsCategories.findOne({ name: 'Business & Economy' });
  const catWeather  = await NewsCategories.findOne({ name: 'Weather' });
  const langEng     = await Languages.findOne({ code: 'ENG' });
  const langGuj     = await Languages.findOne({ code: 'GUJ' });
  const ts = Date.now();

  if (!catBusiness || !catWeather || !langEng || !langGuj) {
    console.error('❌ Missing master data:', { catBusiness: !!catBusiness, catWeather: !!catWeather, langEng: !!langEng, langGuj: !!langGuj });
    process.exit(1);
  }
  console.log('✅ Master refs found — Business:', catBusiness._id, '| Weather:', catWeather._id);

  // ── Article 1 ─────────────────────────────────────────────────────────────
  const s1 = 'gujarat-industrial-summit-2026-pub1';
  let a1 = await News.findOne({ 'seo.slug': s1 });
  if (!a1) {
    a1 = await News.create({
      title:            'Gujarat Industrial Summit 2026 Announced in Gandhinagar',
      shortDescription: 'Chief Minister inaugurates the 3-day mega industrial summit attracting Rs.2 lakh crore in investment pledges from global companies.',
      coverImage:        IMAGES.a1[0],
      contentBlocks: [
        { type: 'IMAGE', mediaUrl: IMAGES.a1[0], caption: 'Inaugural ceremony at Mahatma Mandir, Gandhinagar', order: 1 },
        { type: 'TEXT',  content: '<p>The Chief Minister of Gujarat inaugurated the <strong>Gujarat Industrial Summit 2026</strong> at Mahatma Mandir Convention Centre in Gandhinagar. The three-day event attracted 5,000+ industry leaders from 40+ countries.</p><p>Investment pledges totalled over <strong>Rs.2 lakh crore</strong>, marking a historic milestone.</p><h2>Key Highlights</h2><ul><li>Over 1,200 MoUs signed in two days</li><li>Rs.45,000 crore committed in semiconductors</li><li>New industrial zones in Dholera, Vadodara, Surat</li></ul>', order: 2 },
        { type: 'IMAGE', mediaUrl: IMAGES.a1[1], caption: 'Industry leaders in B2B networking session', order: 3 },
        { type: 'TEXT',  content: '<p>FICCI president stated, <em>"Gujarat continues to lead India\'s growth story."</em> The summit concludes Sunday with a valedictory ceremony.</p>', order: 4 },
      ],
      categoryId:  catBusiness._id,
      languageId:  langEng._id,
      publisherId: publisher._id,
      tags: ['Gujarat', 'Business', 'Summit', 'Investment', 'Gandhinagar', '2026'],
      seo: { title: 'Gujarat Industrial Summit 2026', description: 'CM inaugurates summit, Rs.2 lakh crore MoUs signed.', keywords: 'Gujarat Industrial Summit 2026', slug: s1 },
      publishType: 'PUBLISH_NOW', status: 'PUBLISHED',
      publishedAt: new Date(ts - 2 * 86400000),
      readCount: 342, likeCount: 0, commentCount: 18, shareCount: 54, saveCount: 23,
      createdAtTimestamp: ts - 2 * 86400000, updatedAtTimestamp: ts,
    });
    console.log('✅ Article 1 created');
  } else {
    console.log('ℹ️  Article 1 already exists');
  }

  // ── Article 2 ─────────────────────────────────────────────────────────────
  const s2 = 'monsoon-red-alert-saurashtra-pub1';
  let a2 = await News.findOne({ 'seo.slug': s2 });
  if (!a2) {
    a2 = await News.create({
      title:            'IMD Issues Red Alert: Heavy Rainfall Expected Across Saurashtra & South Gujarat',
      shortDescription: 'IMD issues red alert for Saurashtra, Kutch, and South Gujarat districts as monsoon intensifies with 100-200mm rainfall expected in 24 hours.',
      coverImage:        IMAGES.a2[0],
      contentBlocks: [
        { type: 'IMAGE', mediaUrl: IMAGES.a2[0], caption: 'Heavy monsoon rains lash Saurashtra coast', order: 1 },
        { type: 'TEXT',  content: '<p>The <strong>India Meteorological Department (IMD)</strong> issued a <strong>Red Alert</strong> for 14 districts across Saurashtra, Kutch, and South Gujarat forecasting extremely heavy rainfall over 24-48 hours.</p><h2>Advisory</h2><ul><li>Schools shut in 9 districts</li><li>Fishing banned</li><li>Low-lying areas to be evacuated</li><li>Helpline: 1800-233-0700</li></ul>', order: 2 },
        { type: 'IMAGE', mediaUrl: IMAGES.a2[1], caption: 'Flooded streets in Rajkot after 180mm overnight downpour', order: 3 },
        { type: 'TEXT',  content: '<p>Rajkot reported <strong>180mm of rainfall overnight</strong>, causing waterlogging in 30+ localities. <em>"We are fully prepared,"</em> the CM stated.</p>', order: 4 },
      ],
      categoryId:  catWeather._id,
      languageId:  langGuj._id,
      publisherId: publisher._id,
      tags: ['Monsoon', 'Gujarat', 'Red Alert', 'IMD', 'Saurashtra', 'Rainfall', 'NDRF'],
      seo: { title: 'IMD Red Alert: Heavy Rainfall Saurashtra', description: 'IMD red alert for 14 Gujarat districts.', keywords: 'Gujarat Monsoon 2026 Red Alert', slug: s2 },
      publishType: 'PUBLISH_NOW', status: 'PUBLISHED',
      publishedAt: new Date(ts - 86400000),
      readCount: 891, likeCount: 0, commentCount: 47, shareCount: 203, saveCount: 61,
      createdAtTimestamp: ts - 86400000, updatedAtTimestamp: ts,
    });
    console.log('✅ Article 2 created');
  } else {
    console.log('ℹ️  Article 2 already exists');
  }

  // ── Likes from dummy users ─────────────────────────────────────────────────
  const dummyUsers = await Users.find({ email: /demo\.com$/ }).limit(8);
  console.log(`Found ${dummyUsers.length} dummy users for likes`);

  for (const u of dummyUsers.slice(0, 5)) {
    const ex = await NewsLikes.findOne({ userId: u._id, newsId: a1._id });
    if (!ex) await NewsLikes.create({ userId: u._id, newsId: a1._id, createdAtTimestamp: ts });
  }
  for (const u of dummyUsers) {
    const ex = await NewsLikes.findOne({ userId: u._id, newsId: a2._id });
    if (!ex) await NewsLikes.create({ userId: u._id, newsId: a2._id, createdAtTimestamp: ts });
  }

  const total1 = await NewsLikes.countDocuments({ newsId: a1._id });
  const total2 = await NewsLikes.countDocuments({ newsId: a2._id });
  await News.findByIdAndUpdate(a1._id, { likeCount: total1 });
  await News.findByIdAndUpdate(a2._id, { likeCount: total2 });

  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║         ARTICLES ADDED SUCCESSFULLY      ║');
  console.log('╠══════════════════════════════════════════╣');
  console.log('║  Publisher: publisher@khushitimes.com    ║');
  console.log(`║  Article 1: Gujarat Summit — ${total1} likes       ║`);
  console.log(`║  Article 2: IMD Red Alert  — ${total2} likes       ║`);
  console.log('╚══════════════════════════════════════════╝');
  process.exit(0);
}

run().catch(e => { console.error('❌ Error:', e); process.exit(1); });
