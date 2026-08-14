const mongoConnection = require('./connections');
const constants = require('./constants');
const newsModel = require('../models/news/news.model');
const publisherModel = require('../models/publisher/publishers.model');
const packageLimitHelper = require('./packageLimit.helper');
const CronJob = require('cron').CronJob;

async function processScheduledNews() {
    try {
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const now = new Date();
        const scheduledList = await NewsModel.find({
            status: 'SCHEDULED',
            scheduledAt: { $lte: now }
        }).lean();

        if (!scheduledList || scheduledList.length === 0) return;

        for (const news of scheduledList) {
            const pub = await PublisherModel.findById(news.publisherId).select('status').lean();
            if (!pub || pub.status !== 'APPROVED') {
                console.log(`[Scheduler] Skipped news #${news._id}: Publisher not approved.`);
                continue;
            }

            const eligibility = await packageLimitHelper.checkPublisherPublishingEligibility(news.publisherId);
            if (!eligibility.eligible) {
                console.log(`[Scheduler] Skipped news #${news._id}: ${eligibility.message}`);
                continue;
            }

            const limitConsumed = await packageLimitHelper.consumePublishingLimit(news.publisherId);
            if (!limitConsumed) {
                console.log(`[Scheduler] Skipped news #${news._id}: Failed to consume publishing limit.`);
                continue;
            }

            await NewsModel.findByIdAndUpdate(news._id, {
                status: 'PUBLISHED',
                publishedAt: now,
                updatedAtTimestamp: Date.now()
            });

            console.log(`[Scheduler] Successfully published scheduled news #${news._id}: "${news.title}"`);
        }
    } catch (err) {
        console.error('[Scheduler Error]:', err);
    }
}

// Job runs every 1 minute
const job = new CronJob('*/1 * * * *', processScheduledNews);

module.exports = {
    job,
    processScheduledNews
};
