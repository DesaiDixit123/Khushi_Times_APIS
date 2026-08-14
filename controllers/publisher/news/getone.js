const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.getone = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { id } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid news ID is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const item = await NewsModel.findOne({
            _id: new mongoose.Types.ObjectId(id),
            publisherId: new mongoose.Types.ObjectId(req.token.publisherId)
        })
            .populate([
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' },
                { path: 'languageId', model: primary.model(constants.MODELS.languages, require('../../../models/masters/languages.model')), select: 'name' }
            ]).lean();

        if (!item) return responseManager.badrequest({ message: 'News article not found or access denied' }, res);

        return responseManager.onSuccess('News details fetched successfully', item, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
