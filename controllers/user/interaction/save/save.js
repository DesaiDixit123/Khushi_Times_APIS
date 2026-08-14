const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const newsModel = require('../../../../models/news/news.model');
const saveModel = require('../../../../models/news/news_saves.model');
const mongoose = require('mongoose');

exports.save = async (req, res) => {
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

        const news = await NewsModel.findOne({ _id: newsObjId, status: 'PUBLISHED' }).select('_id').lean();
        if (!news) return responseManager.badrequest({ message: 'Published news article not found' }, res);

        const existingSave = await SaveModel.findOne({ userId, newsId: newsObjId }).lean();
        if (existingSave) {
            return responseManager.badrequest({ message: 'You have already saved this news article' }, res);
        }

        await SaveModel.create({
            userId,
            newsId: newsObjId,
            createdAtTimestamp: Date.now()
        });

        await NewsModel.findByIdAndUpdate(newsObjId, { $inc: { saveCount: 1 } });

        return responseManager.onSuccess('News article saved successfully for offline reading!', null, res);
    } catch (error) {
        if (error.code === 11000) {
            return responseManager.badrequest({ message: 'You have already saved this news article' }, res);
        }
        return responseManager.onError(error, res);
    }
};
