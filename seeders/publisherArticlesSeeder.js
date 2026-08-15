require('dotenv').config();
const mongoose = require('mongoose');
const mongoConnection = require('../utilities/connections');
const constants = require('../utilities/constants');
const helper = require('../utilities/helper');

// Models
const publishersModel     = require('../models/publisher/publishers.model');
const publisherTypesModel = require('../models/masters/publisher_types.model');
const orgTypesModel       = require('../models/masters/organization_types.model');
const designationsModel   = require('../models/masters/designations.model');
const newsCategoriesModel = require('../models/masters/news_categories.model');
const languagesModel      = require('../models/masters/languages.model');
const newsModel           = require('../models/news/news.model');
const newsLikesModel      = require('../models/news/news_likes.model');
const usersModel          = require('../models/user/users.model');

// ── Real Unsplash image URLs (no API key needed) ─────────────────────────────
const ARTICLE_IMAGES = {
  // Article 1: Gujarat Business Summit
  article1: [
    'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=1200&q=80',  // business conference hall
    'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=1200&q=80', // people in meeting
  ],
  // Article 2: Gujarat Monsoon / Nature
  article2: [
    'https://images.unsplash.com/photo-1504608524841-42584120d238?w=1200&q=80', // monsoon rain
    'https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=1200&q=80', // flooded street / rain city
  ],
};

async function seedPublisherWithArticles() {
  try {
    console.log('\n⏳ Connecting to MongoDB Atlas...');
    await new Promise((resolve) => {
      if (mongoConnection.readyState === 1) resolve();
      else mongoConnection.once('open', resolve);
    });

    const db = mongoConnection.useDb(constants.DEFAULT_DB);

    const Publishers     = db.model(constants.MODELS.publishers,      publishersModel);
    const PublisherTypes = db.model(constants.MODELS.publisher_types,  publisherTypesModel);
    const OrgTypes       = db.model(constants.MODELS.organization_types, orgTypesModel);
    const Designations   = db.model(constants.MODELS.designations,     designationsModel);
    const NewsCategories = db.model(constants.MODELS.news_categories,  newsCategoriesModel);
    const Languages      = db.model(constants.MODELS.languages,        languagesModel);
    const News           = db.model(constants.MODELS.news,             newsModel);
    const NewsLikes      = db.model(constants.MODELS.news_likes,       newsLikesModel);
    const Users          = db.model(constants.MODELS.users,            usersModel);

    const ts = Date.now();

    // ── STEP 1: Ensure master data exists ───────────────────────────────────
    console.log('\n📦 Ensuring master data...');

    let pubType = await PublisherTypes.findOne({ code: 'DIGITAL_PORTAL' });
    if (!pubType) pubType = await PublisherTypes.create({ name: 'Digital News Portal', code: 'DIGITAL_PORTAL', description: 'Online news portal', status: true, createdAtTimestamp: ts, updatedAtTimestamp: ts });

    let orgType = await OrgTypes.findOne({ code: 'SOLE_PROP' });
    if (!orgType) orgType = await OrgTypes.create({ name: 'Sole Proprietorship', code: 'SOLE_PROP', description: 'Single individual', status: true, createdAtTimestamp: ts, updatedAtTimestamp: ts });

    let desig = await Designations.findOne({ code: 'PROPRIETOR' });
    if (!desig) desig = await Designations.create({ name: 'Publisher & Proprietor', code: 'PROPRIETOR', level: 'Executive Leadership', status: true, createdAtTimestamp: ts, updatedAtTimestamp: ts });

    let catBusiness = await NewsCategories.findOne({ code: 'BUSINESS' });
    if (!catBusiness) catBusiness = await NewsCategories.create({ name: 'Business & Economy', code: 'BUSINESS', slug: 'business', status: true, createdAtTimestamp: ts, updatedAtTimestamp: ts });

    let catWeather = await NewsCategories.findOne({ code: 'WEATHER' });
    if (!catWeather) catWeather = await NewsCategories.create({ name: 'Weather', code: 'WEATHER', slug: 'weather', status: true, createdAtTimestamp: ts, updatedAtTimestamp: ts });

    let langGujarati = await Languages.findOne({ code: 'GUJ' });
    if (!langGujarati) langGujarati = await Languages.create({ name: 'Gujarati', nativeName: 'ગુજરાતી', code: 'GUJ', isDefault: true, status: true, createdAtTimestamp: ts, updatedAtTimestamp: ts });

    let langEnglish = await Languages.findOne({ code: 'ENG' });
    if (!langEnglish) langEnglish = await Languages.create({ name: 'English', nativeName: 'English', code: 'ENG', isDefault: false, status: true, createdAtTimestamp: ts, updatedAtTimestamp: ts });

    console.log('✅ Master data ready');

    // ── STEP 2: Create / Reset Publisher ────────────────────────────────────
    console.log('\n👤 Creating publisher: publisherkhushitimes@gmail.com ...');

    const pubEmail    = 'publisherkhushitimes@gmail.com';
    const pubPassword = 'publisher123';
    const encPass     = await helper.passwordEncryptor(pubPassword);

    let publisher = await Publishers.findOne({ email: pubEmail });
    if (!publisher) {
      publisher = await Publishers.create({
        fullName:              'Khushi Times Official',
        email:                 pubEmail,
        mobileNumber:          '9800000001',
        password:              encPass,
        publisherType:         pubType._id,
        organizationName:      'Khushi Times Media Pvt Ltd',
        publicationName:       'Khushi Times',
        organizationType:      orgType._id,
        publisherLogo:         '',
        aboutPublisher:        'Leading Gujarati news portal covering business, politics, and lifestyle.',
        websiteUrl:            'https://khushitimes.com',
        establishedYear:       2020,
        officialEmail:         pubEmail,
        officialMobile:        '9800000001',
        whatsappNumber:        '9800000001',
        address:               '101, Navrangpura, Ahmedabad, Gujarat',
        pincode:               '380009',
        country:               'India',
        state:                 'Gujarat',
        district:              'Ahmedabad',
        city:                  'Ahmedabad',
        authorizedPersonName:  'Khushi Times Admin',
        designation:           desig._id,
        authorizedMobile:      '9800000001',
        authorizedEmail:       pubEmail,
        termsAccepted:         true,
        privacyPolicyAccepted: true,
        informationConfirmed:  true,
        status:                'APPROVED',
        createdAtTimestamp:    ts,
        updatedAtTimestamp:    ts,
      });
      console.log('✅ Publisher created:', pubEmail);
    } else {
      publisher.password           = encPass;
      publisher.status             = 'APPROVED';
      publisher.updatedAtTimestamp = ts;
      await publisher.save();
      console.log('✅ Publisher reset:', pubEmail);
    }

    // ── STEP 3: Create dummy users for likes ────────────────────────────────
    console.log('\n👥 Creating dummy users for likes...');

    const dummyUsers = [];
    const dummyUserData = [
      { fullName: 'Raj Patel',   email: 'raj.patel@demo.com',   mobile: '9111111101' },
      { fullName: 'Priya Shah',  email: 'priya.shah@demo.com',  mobile: '9111111102' },
      { fullName: 'Amit Joshi',  email: 'amit.joshi@demo.com',  mobile: '9111111103' },
      { fullName: 'Neha Desai',  email: 'neha.desai@demo.com',  mobile: '9111111104' },
      { fullName: 'Kiran Modi',  email: 'kiran.modi@demo.com',  mobile: '9111111105' },
      { fullName: 'Sonal Mehta', email: 'sonal.mehta@demo.com', mobile: '9111111106' },
      { fullName: 'Vishal Dave', email: 'vishal.dave@demo.com', mobile: '9111111107' },
      { fullName: 'Rina Trivedi',email: 'rina.trivedi@demo.com',mobile: '9111111108' },
    ];
    const dummyPass = await helper.passwordEncryptor('demo1234');

    for (const u of dummyUserData) {
      let user = await Users.findOne({ email: u.email });
      if (!user) {
        user = await Users.create({
          fullName:           u.fullName,
          email:              u.email,
          mobileNumber:       u.mobile,
          password:           dummyPass,
          status:             true,
          createdAtTimestamp: ts,
          updatedAtTimestamp: ts,
        });
      }
      dummyUsers.push(user);
    }
    console.log(`✅ ${dummyUsers.length} dummy users ready`);

    // ── STEP 4: Create Article 1 ─────────────────────────────────────────────
    console.log('\n📰 Creating Article 1: Gujarat Business Summit 2026...');

    const slug1 = 'gujarat-industrial-summit-2026-gandhinagar';
    let article1 = await News.findOne({ 'seo.slug': slug1, publisherId: publisher._id });

    if (!article1) {
      article1 = await News.create({
        title:            'Gujarat Industrial Summit 2026 Announced in Gandhinagar',
        shortDescription: 'Chief Minister inaugurates the 3-day mega industrial summit attracting ₹2 lakh crore in investment pledges from global companies.',
        coverImage:        ARTICLE_IMAGES.article1[0],
        contentBlocks: [
          {
            type:    'IMAGE',
            mediaUrl: ARTICLE_IMAGES.article1[0],
            caption: 'Inaugural ceremony of Gujarat Industrial Summit 2026 at Mahatma Mandir, Gandhinagar',
            order:   1,
          },
          {
            type:    'TEXT',
            content: `<p>The Chief Minister of Gujarat inaugurated the <strong>Gujarat Industrial Summit 2026</strong> at Mahatma Mandir Convention Centre in Gandhinagar on Friday. The three-day mega event has attracted participation from over 5,000 industry leaders, investors, and policy makers from 40+ countries.</p>
<p>With investment pledges totalling over <strong>₹2 lakh crore</strong>, the summit marks a historic milestone for the state's industrial policy. Major sectors including semiconductors, green hydrogen, renewable energy, and pharmaceutical manufacturing have dominated the investment landscape.</p>
<h2>Key Highlights</h2>
<ul>
  <li>Over 1,200 MoUs signed in the first two days</li>
  <li>₹45,000 crore committed in the semiconductor sector alone</li>
  <li>New industrial zones announced in Dholera, Vadodara, and Surat</li>
  <li>Global CEOs from Apple, Tesla, and Reliance Industries present</li>
</ul>
<p>The government also unveiled the <strong>Gujarat Industrial Policy 2026-31</strong>, promising single-window clearance, 100-day project approvals, and dedicated MSME clusters across all 33 districts.</p>`,
            order:   2,
          },
          {
            type:    'IMAGE',
            mediaUrl: ARTICLE_IMAGES.article1[1],
            caption: 'Industry leaders in discussion at the summit\'s B2B networking session',
            order:   3,
          },
          {
            type:    'TEXT',
            content: `<p>Industry body FICCI president stated, <em>"Gujarat continues to lead India's growth story. This summit is proof that investor confidence in the state has never been higher."</em></p>
<p>The summit concludes on Sunday with a gala valedictory ceremony attended by Union Ministers and international dignitaries.</p>`,
            order:   4,
          },
        ],
        categoryId:  catBusiness._id,
        languageId:  langEnglish._id,
        publisherId: publisher._id,
        tags:        ['Gujarat', 'Business', 'Summit', 'Investment', 'Gandhinagar', '2026'],
        seo: {
          title:       'Gujarat Industrial Summit 2026 – ₹2 Lakh Crore Investment Pledged',
          description: 'Gujarat CM inaugurates the Industrial Summit 2026 at Mahatma Mandir, Gandhinagar. Over ₹2 lakh crore in MoUs signed.',
          keywords:    'Gujarat Industrial Summit 2026, Gandhinagar, Investment, MoU, FICCI',
          slug:        slug1,
        },
        publishType:      'PUBLISH_NOW',
        status:           'PUBLISHED',
        publishedAt:      new Date(ts - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        readCount:        342,
        likeCount:        0,
        commentCount:     18,
        shareCount:       54,
        saveCount:        23,
        createdAtTimestamp: ts - 2 * 24 * 60 * 60 * 1000,
        updatedAtTimestamp: ts,
      });
      console.log('✅ Article 1 created');
    } else {
      console.log('ℹ️  Article 1 already exists, skipping creation');
    }

    // ── STEP 5: Create Article 2 ─────────────────────────────────────────────
    console.log('\n📰 Creating Article 2: Monsoon Alert Saurashtra...');

    const slug2 = 'monsoon-heavy-rainfall-alert-saurashtra-gujarat-2026';
    let article2 = await News.findOne({ 'seo.slug': slug2, publisherId: publisher._id });

    if (!article2) {
      article2 = await News.create({
        title:            'IMD Issues Red Alert: Heavy Rainfall Expected Across Saurashtra & South Gujarat',
        shortDescription: 'India Meteorological Department issues red alert for Saurashtra, Kutch, and South Gujarat districts as monsoon intensifies with 100–200mm rainfall expected in 24 hours.',
        coverImage:        ARTICLE_IMAGES.article2[0],
        contentBlocks: [
          {
            type:    'IMAGE',
            mediaUrl: ARTICLE_IMAGES.article2[0],
            caption: 'Heavy monsoon rains lash Saurashtra coast — IMD Red Alert in force',
            order:   1,
          },
          {
            type:    'TEXT',
            content: `<p>The <strong>India Meteorological Department (IMD)</strong> has issued a <strong>Red Alert</strong> for 14 districts across Saurashtra, Kutch, and South Gujarat, forecasting extremely heavy to very heavy rainfall over the next 24–48 hours.</p>
<p>Districts including Rajkot, Jamnagar, Amreli, Bhavnagar, Gir-Somnath, Junagadh, Porbandar, and Devbhumi Dwarka are on high alert. Rescue teams from NDRF and SDRF have been pre-positioned in vulnerable areas.</p>
<h2>Advisory Issued</h2>
<ul>
  <li>Schools and colleges in 9 districts ordered shut for two days</li>
  <li>Fishing prohibited — fishermen warned not to venture into sea</li>
  <li>Low-lying areas to be evacuated as a precaution</li>
  <li>Helpline number 1800-233-0700 activated for emergency assistance</li>
</ul>`,
            order:   2,
          },
          {
            type:    'IMAGE',
            mediaUrl: ARTICLE_IMAGES.article2[1],
            caption: 'Flooded streets in Rajkot after overnight downpour of 180mm',
            order:   3,
          },
          {
            type:    'TEXT',
            content: `<p>The Rajkot Municipal Corporation reported <strong>180mm of rainfall in a single overnight period</strong>, causing waterlogging in over 30 low-lying localities. BMC pumps have been deployed round the clock.</p>
<p>Chief Minister reviewed the situation via video conference with district collectors and assured deployment of 22 NDRF teams across affected regions. <em>"We are fully prepared to handle any eventuality,"</em> the CM stated.</p>
<p>Citizens are advised to stay indoors and avoid travel unless absolutely necessary. Updates will be issued every 6 hours via the Gujarat Government's official portal.</p>`,
            order:   4,
          },
        ],
        categoryId:  catWeather._id,
        languageId:  langGujarati._id,
        publisherId: publisher._id,
        tags:        ['Monsoon', 'Gujarat', 'Red Alert', 'IMD', 'Saurashtra', 'Rainfall', 'NDRF'],
        seo: {
          title:       'IMD Red Alert: Heavy Rainfall in Saurashtra & South Gujarat — NDRF Deployed',
          description: 'IMD issues red alert for 14 Gujarat districts. Heavy rainfall of 100-200mm expected in 24 hours. Schools shut, fishing banned.',
          keywords:    'Gujarat Monsoon 2026, Red Alert, Saurashtra Rainfall, IMD, NDRF Gujarat',
          slug:        slug2,
        },
        publishType:      'PUBLISH_NOW',
        status:           'PUBLISHED',
        publishedAt:      new Date(ts - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        readCount:        891,
        likeCount:        0,
        commentCount:     47,
        shareCount:       203,
        saveCount:        61,
        createdAtTimestamp: ts - 1 * 24 * 60 * 60 * 1000,
        updatedAtTimestamp: ts,
      });
      console.log('✅ Article 2 created');
    } else {
      console.log('ℹ️  Article 2 already exists, skipping creation');
    }

    // ── STEP 6: Add Likes to Articles ────────────────────────────────────────
    console.log('\n❤️  Adding likes to articles...');

    // Likes for article 1: 5 users
    const likesArt1Users = dummyUsers.slice(0, 5);
    let likesAddedArt1   = 0;
    for (const user of likesArt1Users) {
      const exists = await NewsLikes.findOne({ userId: user._id, newsId: article1._id });
      if (!exists) {
        await NewsLikes.create({ userId: user._id, newsId: article1._id, createdAtTimestamp: ts });
        likesAddedArt1++;
      }
    }
    // Update likeCount on article 1
    const totalLikes1 = await NewsLikes.countDocuments({ newsId: article1._id });
    await News.findByIdAndUpdate(article1._id, { likeCount: totalLikes1, updatedAtTimestamp: ts });
    console.log(`✅ Article 1 likes: ${totalLikes1} total (${likesAddedArt1} new)`);

    // Likes for article 2: 8 users (all)
    let likesAddedArt2 = 0;
    for (const user of dummyUsers) {
      const exists = await NewsLikes.findOne({ userId: user._id, newsId: article2._id });
      if (!exists) {
        await NewsLikes.create({ userId: user._id, newsId: article2._id, createdAtTimestamp: ts });
        likesAddedArt2++;
      }
    }
    const totalLikes2 = await NewsLikes.countDocuments({ newsId: article2._id });
    await News.findByIdAndUpdate(article2._id, { likeCount: totalLikes2, updatedAtTimestamp: ts });
    console.log(`✅ Article 2 likes: ${totalLikes2} total (${likesAddedArt2} new)`);

    // ── SUMMARY ──────────────────────────────────────────────────────────────
    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║           SEEDER COMPLETED SUCCESSFULLY                 ║');
    console.log('╠══════════════════════════════════════════════════════════╣');
    console.log('║  PUBLISHER                                               ║');
    console.log(`║  Email    : publisherkhushitimes@gmail.com               ║`);
    console.log(`║  Password : publisher123                                 ║`);
    console.log(`║  Status   : APPROVED                                     ║`);
    console.log('╠══════════════════════════════════════════════════════════╣');
    console.log('║  ARTICLES                                                ║');
    console.log(`║  Article 1: Gujarat Industrial Summit 2026               ║`);
    console.log(`║             2 images • ${totalLikes1} likes • Status: PUBLISHED        ║`);
    console.log(`║  Article 2: IMD Red Alert Saurashtra                     ║`);
    console.log(`║             2 images • ${totalLikes2} likes • Status: PUBLISHED        ║`);
    console.log('╠══════════════════════════════════════════════════════════╣');
    console.log(`║  DUMMY USERS (for likes): ${dummyUsers.length} users created/verified      ║`);
    console.log('╚══════════════════════════════════════════════════════════╝');

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Seeder error:', err);
    process.exit(1);
  }
}

seedPublisherWithArticles();
