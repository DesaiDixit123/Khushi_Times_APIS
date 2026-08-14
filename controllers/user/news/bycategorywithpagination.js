const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.bycategorywithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { page, limit, categoryId } = req.body || {};
        if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
            return responseManager.badrequest({ message: 'Valid categoryId is required' }, res);
        }

        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = {
            status: 'PUBLISHED',
            publishedAt: { $lte: new Date() },
            categoryId: new mongoose.Types.ObjectId(categoryId)
        };

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const options = {
            page,
            limit,
            sort: { publishedAt: -1 },
            populate: [
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'publicationName publisherLogo fullName' },
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' }
            ],
            lean: true
        };

        const result = await NewsModel.paginate(query, options);
        return responseManager.onSuccess('Category published news feed fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
