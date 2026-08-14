const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.latestwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { page, limit, search, categoryId, languageId, state, city } = req.body || {};
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = {
            status: 'PUBLISHED',
            publishedAt: { $lte: new Date() }
        };

        if (search && search.trim() !== '') {
            query.title = { $regex: search.trim(), $options: 'i' };
        }
        if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
            query.categoryId = new mongoose.Types.ObjectId(categoryId);
        }
        if (languageId && mongoose.Types.ObjectId.isValid(languageId)) {
            query.languageId = new mongoose.Types.ObjectId(languageId);
        }
        if (state && state.trim() !== '') {
            query['location.state'] = { $regex: state.trim(), $options: 'i' };
        }
        if (city && city.trim() !== '') {
            query['location.city'] = { $regex: city.trim(), $options: 'i' };
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const options = {
            page,
            limit,
            sort: { publishedAt: -1 },
            populate: [
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'publicationName publisherLogo fullName' },
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' },
                { path: 'languageId', model: primary.model(constants.MODELS.languages, require('../../../models/masters/languages.model')), select: 'name' }
            ],
            lean: true
        };

        const result = await NewsModel.paginate(query, options);
        return responseManager.onSuccess('Latest published news feed fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
