const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.listwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { search, status } = req.body || {};
        const query = { publisherId: new mongoose.Types.ObjectId(req.token.publisherId) };

        if (search && search.trim() !== '') {
            query.title = { $regex: search.trim(), $options: 'i' };
        }

        if (status && status !== 'all' && ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'SCHEDULED'].includes(status.toUpperCase())) {
            query.status = status.toUpperCase();
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const list = await NewsModel.find(query)
            .sort({ createdAtTimestamp: -1 })
            .populate([
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' },
                { path: 'languageId', model: primary.model(constants.MODELS.languages, require('../../../models/masters/languages.model')), select: 'name' }
            ]).lean();

        return responseManager.onSuccess('Publisher news list without pagination fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
