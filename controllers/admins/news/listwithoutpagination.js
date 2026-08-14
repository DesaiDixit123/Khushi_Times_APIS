const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.listwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { search, status, publisherId } = req.body || {};
        const query = {};

        if (search && search.trim() !== '') {
            query.title = { $regex: search.trim(), $options: 'i' };
        }

        if (status && status !== 'all' && ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'SCHEDULED'].includes(status.toUpperCase())) {
            query.status = status.toUpperCase();
        }

        if (publisherId && mongoose.Types.ObjectId.isValid(publisherId)) {
            query.publisherId = new mongoose.Types.ObjectId(publisherId);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const list = await NewsModel.find(query)
            .sort({ createdAtTimestamp: -1 })
            .populate([
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'fullName email publicationName status' },
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' }
            ]).lean();

        return responseManager.onSuccess('Admin news list without pagination fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
