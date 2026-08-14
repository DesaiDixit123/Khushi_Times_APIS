const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const adminsModel = require('../../../models/admin/admins.model');
const mongoose = require('mongoose');

exports.getone = async (req, res) => {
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

        const item = await NewsModel.findById(id)
            .populate([
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'fullName email mobileNumber publicationName publisherLogo status' },
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' },
                { path: 'languageId', model: primary.model(constants.MODELS.languages, require('../../../models/masters/languages.model')), select: 'name' },
                { path: 'approvedBy', model: primary.model(constants.MODELS.admins, adminsModel), select: 'name email' },
                { path: 'rejectedBy', model: primary.model(constants.MODELS.admins, adminsModel), select: 'name email' }
            ]).lean();

        if (!item) return responseManager.badrequest({ message: 'News record not found' }, res);

        return responseManager.onSuccess('News details fetched successfully for Admin review', item, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
