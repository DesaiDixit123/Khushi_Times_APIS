const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const packageLimitHelper = require('../../../utilities/packageLimit.helper');
const mongoose = require('mongoose');

exports.approve = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { id } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid news ID is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const news = await NewsModel.findById(id).lean();
        if (!news) return responseManager.badrequest({ message: 'News record not found' }, res);

        if (news.status !== 'PENDING_REVIEW') {
            return responseManager.badrequest({ message: `Cannot approve news with status '${news.status}'. Only PENDING_REVIEW news can be approved.` }, res);
        }

        const publisher = await PublisherModel.findById(news.publisherId).select('status').lean();
        if (!publisher || publisher.status !== 'APPROVED') {
            return responseManager.badrequest({ message: 'Cannot approve news. Publisher is not APPROVED.' }, res);
        }

        // Fresh Eligibility Check for Active Package & Publishing Limit
        const eligibility = await packageLimitHelper.checkPublisherPublishingEligibility(news.publisherId);
        if (!eligibility.eligible) {
            return responseManager.badrequest({ message: `Cannot approve news: ${eligibility.message}` }, res);
        }

        const adminId = new mongoose.Types.ObjectId(req.token.adminId);
        const now = new Date();

        if (news.publishType === 'SCHEDULE' && news.scheduledAt && new Date(news.scheduledAt) > now) {
            const updated = await NewsModel.findByIdAndUpdate(id, {
                status: 'SCHEDULED',
                approvedBy: adminId,
                approvedAt: now,
                rejectionReason: '',
                updatedAtTimestamp: Date.now()
            }, { new: true }).lean();

            return responseManager.onSuccess('News article APPROVED and SCHEDULED for publication at ' + news.scheduledAt, updated, res);
        } else {
            // Atomic slot consumption ONLY on actual PUBLISHED
            const limitConsumed = await packageLimitHelper.consumePublishingLimit(news.publisherId);
            if (!limitConsumed) {
                return responseManager.badrequest({ message: 'Publishing limit exhausted or package expired at the moment of publication.' }, res);
            }

            const updated = await NewsModel.findByIdAndUpdate(id, {
                status: 'PUBLISHED',
                approvedBy: adminId,
                approvedAt: now,
                publishedAt: now,
                rejectionReason: '',
                updatedAtTimestamp: Date.now()
            }, { new: true }).lean();

            return responseManager.onSuccess('News article APPROVED and PUBLISHED successfully! Package publish limit consumed (+1).', updated, res);
        }
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
