const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.delete = async (req, res) => {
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

        const deleted = await NewsModel.findByIdAndDelete(id);
        if (!deleted) return responseManager.badrequest({ message: 'News record not found' }, res);

        return responseManager.onSuccess('News article deleted successfully', deleted, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
