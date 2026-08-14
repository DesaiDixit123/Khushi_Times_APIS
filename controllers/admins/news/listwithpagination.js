const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { page, limit, search, status, publisherId, categoryId, languageId, dateFrom, dateTo } = req.body;
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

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
        if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
            query.categoryId = new mongoose.Types.ObjectId(categoryId);
        }
        if (languageId && mongoose.Types.ObjectId.isValid(languageId)) {
            query.languageId = new mongoose.Types.ObjectId(languageId);
        }

        if (dateFrom || dateTo) {
            query.createdAtTimestamp = {};
            if (dateFrom) query.createdAtTimestamp.$gte = new Date(dateFrom).getTime();
            if (dateTo) query.createdAtTimestamp.$lte = new Date(dateTo).getTime();
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const options = {
            page,
            limit,
            sort: { createdAtTimestamp: -1 },
            populate: [
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'fullName email publicationName status' },
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' },
                { path: 'languageId', model: primary.model(constants.MODELS.languages, require('../../../models/masters/languages.model')), select: 'name' }
            ],
            lean: true
        };

        const result = await NewsModel.paginate(query, options);
        return responseManager.onSuccess('Admin news list with pagination fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
