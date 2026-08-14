const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const newsModel = require('../../../../models/news/news.model');
const saveModel = require('../../../../models/news/news_saves.model');
const mongoose = require('mongoose');

exports.unsave = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { newsId } = req.body;
        if (!newsId || !mongoose.Types.ObjectId.isValid(newsId)) {
            return responseManager.badrequest({ message: 'Valid newsId is required' }, res);
        }

        const userId = new mongoose.Types.ObjectId(req.token.userId);
        const newsObjId = new mongoose.Types.ObjectId(newsId);

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);
        const SaveModel = primary.model(constants.MODELS.news_saves, saveModel);

        const deleted = await SaveModel.findOneAndDelete({ userId, newsId: newsObjId });
        if (!deleted) {
            return responseManager.badrequest({ message: 'You have not saved this news article' }, res);
        }

        await NewsModel.updateOne(
            { _id: newsObjId, saveCount: { $gt: 0 } },
            { $inc: { saveCount: -1 } }
        );

        return responseManager.onSuccess('News article removed from saved list', null, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
