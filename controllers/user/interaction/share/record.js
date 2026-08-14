const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const newsModel = require('../../../../models/news/news.model');
const shareModel = require('../../../../models/news/news_shares.model');
const mongoose = require('mongoose');

exports.record = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        const { newsId, platform } = req.body;
        if (!newsId || !mongoose.Types.ObjectId.isValid(newsId)) {
            return responseManager.badrequest({ message: 'Valid newsId is required' }, res);
        }

        const newsObjId = new mongoose.Types.ObjectId(newsId);
        const userId = (req.token && req.token.userId && mongoose.Types.ObjectId.isValid(req.token.userId)) ? new mongoose.Types.ObjectId(req.token.userId) : null;

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);
        const ShareModel = primary.model(constants.MODELS.news_shares, shareModel);

        const news = await NewsModel.findOne({ _id: newsObjId, status: 'PUBLISHED' }).select('_id').lean();
        if (!news) return responseManager.badrequest({ message: 'Published news article not found' }, res);

        await ShareModel.create({
            userId,
            newsId: newsObjId,
            platform: platform ? platform.trim() : 'other',
            createdAtTimestamp: Date.now()
        });

        await NewsModel.findByIdAndUpdate(newsObjId, { $inc: { shareCount: 1 } });

        return responseManager.onSuccess('News share event recorded successfully', null, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
