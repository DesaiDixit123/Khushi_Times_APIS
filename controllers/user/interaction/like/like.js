const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const newsModel = require('../../../../models/news/news.model');
const likeModel = require('../../../../models/news/news_likes.model');
const mongoose = require('mongoose');

exports.like = async (req, res) => {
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
        const LikeModel = primary.model(constants.MODELS.news_likes, likeModel);

        const news = await NewsModel.findOne({ _id: newsObjId, status: 'PUBLISHED' }).select('_id').lean();
        if (!news) return responseManager.badrequest({ message: 'Published news article not found' }, res);

        const existingLike = await LikeModel.findOne({ userId, newsId: newsObjId }).lean();
        if (existingLike) {
            return responseManager.badrequest({ message: 'You have already liked this news article' }, res);
        }

        await LikeModel.create({
            userId,
            newsId: newsObjId,
            createdAtTimestamp: Date.now()
        });

        await NewsModel.findByIdAndUpdate(newsObjId, { $inc: { likeCount: 1 } });

        return responseManager.onSuccess('News article liked successfully!', null, res);
    } catch (error) {
        if (error.code === 11000) {
            return responseManager.badrequest({ message: 'You have already liked this news article' }, res);
        }
        return responseManager.onError(error, res);
    }
};
