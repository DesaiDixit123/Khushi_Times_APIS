const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const saveModel = require('../../../../models/news/news_saves.model');
const newsModel = require('../../../../models/news/news.model');
const publisherModel = require('../../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { page, limit } = req.body || {};
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const userId = new mongoose.Types.ObjectId(req.token.userId);
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const SaveModel = primary.model(constants.MODELS.news_saves, saveModel);

        const options = {
            page,
            limit,
            sort: { createdAtTimestamp: -1 },
            populate: [
                {
                    path: 'newsId',
                    model: primary.model(constants.MODELS.news, newsModel),
                    populate: [
                        { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'publicationName publisherLogo fullName' },
                        { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../../models/masters/news_categories.model')), select: 'name' }
                    ]
                }
            ],
            lean: true
        };

        const result = await SaveModel.paginate({ userId }, options);
        return responseManager.onSuccess('User saved news list fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
