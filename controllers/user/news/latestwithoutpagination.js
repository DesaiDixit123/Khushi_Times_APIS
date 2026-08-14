const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.latestwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { categoryId, languageId } = req.body || {};
        const query = {
            status: 'PUBLISHED',
            publishedAt: { $lte: new Date() }
        };

        if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
            query.categoryId = new mongoose.Types.ObjectId(categoryId);
        }
        if (languageId && mongoose.Types.ObjectId.isValid(languageId)) {
            query.languageId = new mongoose.Types.ObjectId(languageId);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const list = await NewsModel.find(query)
            .sort({ publishedAt: -1 })
            .limit(20)
            .populate([
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'publicationName publisherLogo fullName' },
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' }
            ]).lean();

        return responseManager.onSuccess('Latest published news list without pagination fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
