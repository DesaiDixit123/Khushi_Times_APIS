require('dotenv').config();
const mongoose = require('mongoose');
const mongoConnection = require('../utilities/connections');
const constants = require('../utilities/constants');

// Models
const publisherTypesModel = require('../models/masters/publisher_types.model');
const organizationTypesModel = require('../models/masters/organization_types.model');
const languagesModel = require('../models/masters/languages.model');
const newsCategoriesModel = require('../models/masters/news_categories.model');
const coverageTypesModel = require('../models/masters/coverage_types.model');
const designationsModel = require('../models/masters/designations.model');
const packageFeaturesModel = require('../models/masters/package_features.model');

const publisherTypesData = [
  { name: 'Daily Newspaper', code: 'DAILY_NEWS', description: 'Print daily newspaper and paper media edition', status: true },
  { name: 'Weekly Magazine', code: 'WEEKLY_MAG', description: 'Weekly or bi-weekly periodical print magazine', status: true },
  { name: 'Digital News Portal', code: 'DIGITAL_PORTAL', description: 'Online news website, portal, and digital app publication', status: true },
  { name: 'TV & Radio Broadcast', code: 'TV_RADIO', description: 'Satellite TV channel or radio broadcaster news wing', status: true },
  { name: 'Independent Press Agency', code: 'PRESS_AGENCY', description: 'Independent news wire agency or syndicated syndicate', status: true },
];

const organizationTypesData = [
  { name: 'Sole Proprietorship', code: 'SOLE_PROP', description: 'Single individual ownership news media business', status: true },
  { name: 'Partnership Firm', code: 'PARTNERSHIP', description: 'Partnership registered news agency business', status: true },
  { name: 'Private Limited (Pvt Ltd)', code: 'PVT_LTD', description: 'Incorporated Private Limited publication company', status: true },
  { name: 'Public Limited Company', code: 'PUB_LTD', description: 'Publicly traded or corporate news conglomerate', status: true },
  { name: 'LLP (Limited Liability Partnership)', code: 'LLP', description: 'Registered limited liability partner media organization', status: true },
  { name: 'Non-Profit / Media Trust', code: 'TRUST_NGO', description: 'Registered non-profit news foundation or journalistic trust', status: true },
];

const languagesData = [
  { name: 'Gujarati', nativeName: 'ગુજરાતી', code: 'GUJ', isDefault: true, status: true },
  { name: 'Hindi', nativeName: 'हिन्दी', code: 'HIN', isDefault: false, status: true },
  { name: 'English', nativeName: 'English', code: 'ENG', isDefault: false, status: true },
  { name: 'Marathi', nativeName: 'मराठी', code: 'MAR', isDefault: false, status: true },
  { name: 'Bengali', nativeName: 'বাংলা', code: 'BEN', isDefault: false, status: true },
  { name: 'Tamil', nativeName: 'தமிழ்', code: 'TAM', isDefault: false, status: true },
];

const newsCategoriesData = [
  { name: 'Breaking News', code: 'BREAKING', slug: 'breaking-news', status: true },
  { name: 'Politics & Governance', code: 'POLITICS', slug: 'politics', status: true },
  { name: 'Business & Economy', code: 'BUSINESS', slug: 'business', status: true },
  { name: 'Crime & Judicial', code: 'CRIME', slug: 'crime', status: true },
  { name: 'Sports & Athletics', code: 'SPORTS', slug: 'sports', status: true },
  { name: 'Technology & Innovation', code: 'TECH', slug: 'technology', status: true },
  { name: 'Health & Wellness', code: 'HEALTH', slug: 'health', status: true },
];

const coverageTypesData = [
  { name: 'Local / District', code: 'LOCAL', status: true },
  { name: 'State Level', code: 'STATE', status: true },
  { name: 'National Level', code: 'NATIONAL', status: true },
  { name: 'International / Global', code: 'INTERNATIONAL', status: true },
];

const designationsData = [
  { name: 'Editor-in-Chief', code: 'EDITOR_IN_CHIEF', level: 'Executive Leadership', status: true },
  { name: 'Bureau Chief', code: 'BUREAU_CHIEF', level: 'Regional Leadership', status: true },
  { name: 'Senior Managing Editor', code: 'SR_MANAGING_EDITOR', level: 'Editorial Board', status: true },
  { name: 'Publisher & Proprietor', code: 'PROPRIETOR', level: 'Executive Leadership', status: true },
  { name: 'Authorized Press Representative', code: 'AUTHORIZED_REP', level: 'Authorized Agent', status: true },
  { name: 'Senior Journalist / Reporter', code: 'SR_REPORTER', level: 'Editorial Team', status: true },
  { name: 'Digital Media Manager', code: 'DIGITAL_MEDIA_MGR', level: 'Operations', status: true },
];

const packageFeaturesData = [
  { name: 'Daily E-Paper Edition Upload', code: 'EPAPER_UPLOAD', status: true },
  { name: 'Unlimited Article Publishing', code: 'UNLIMITED_ARTICLES', status: true },
  { name: 'Verified Blue Tick Badge', code: 'BLUE_TICK', status: true },
  { name: 'Priority Support 24x7', code: 'PRIORITY_SUPPORT', status: true },
  { name: 'Custom Domain Branding', code: 'CUSTOM_DOMAIN', status: true },
];

async function seedMasterData() {
  try {
    console.log('⏳ Connecting to MongoDB...');
    await new Promise((resolve) => {
      if (mongoConnection.readyState === 1) {
        resolve();
      } else {
        mongoConnection.once('open', resolve);
      }
    });

    const db = mongoConnection.useDb(constants.DEFAULT_DB);

    const PublisherTypes = db.model(constants.MODELS.publisher_types, publisherTypesModel);
    const OrganizationTypes = db.model(constants.MODELS.organization_types, organizationTypesModel);
    const Languages = db.model(constants.MODELS.languages, languagesModel);
    const NewsCategories = db.model(constants.MODELS.news_categories, newsCategoriesModel);
    const CoverageTypes = db.model(constants.MODELS.coverage_types, coverageTypesModel);
    const Designations = db.model(constants.MODELS.designations, designationsModel);
    const PackageFeatures = db.model(constants.MODELS.package_features, packageFeaturesModel);

    const timestamp = Date.now();

    async function seedCollection(Model, items, nameField = 'name') {
      let inserted = 0;
      for (const item of items) {
        const query = { [nameField]: item[nameField] };
        const exists = await Model.findOne(query);
        if (!exists) {
          await Model.create({
            ...item,
            createdAtTimestamp: timestamp,
            updatedAtTimestamp: timestamp,
          });
          inserted++;
        }
      }
      return inserted;
    }

    console.log('📦 Seeding Master Data...');

    const pubCount = await seedCollection(PublisherTypes, publisherTypesData);
    console.log(`✅ Publisher Types: ${pubCount} new items inserted.`);

    const orgCount = await seedCollection(OrganizationTypes, organizationTypesData);
    console.log(`✅ Organization Types: ${orgCount} new items inserted.`);

    const langCount = await seedCollection(Languages, languagesData);
    console.log(`✅ Languages: ${langCount} new items inserted.`);

    const catCount = await seedCollection(NewsCategories, newsCategoriesData);
    console.log(`✅ News Categories: ${catCount} new items inserted.`);

    const covCount = await seedCollection(CoverageTypes, coverageTypesData);
    console.log(`✅ Coverage Types: ${covCount} new items inserted.`);

    const desigCount = await seedCollection(Designations, designationsData);
    console.log(`✅ Designations: ${desigCount} new items inserted.`);

    const pkgFeatCount = await seedCollection(PackageFeatures, packageFeaturesData);
    console.log(`✅ Package Features: ${pkgFeatCount} new items inserted.`);

    console.log('🎉 All Master Data seeded successfully in MongoDB database!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Master Seeding Error:', err);
    process.exit(1);
  }
}

seedMasterData();
