const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const newsModel = require('../../../../models/news/news.model');
const commentModel = require('../../../../models/news/news_comments.model');
const mongoose = require('mongoose');

exports.add = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { newsId, comment } = req.body;
        if (!newsId || !mongoose.Types.ObjectId.isValid(newsId)) {
            return responseManager.badrequest({ message: 'Valid newsId is required' }, res);
        }

        comment = comment ? comment.trim() : '';
        if (!comment || comment.length < 2 || comment.length > 1000) {
            return responseManager.badrequest({ message: 'Comment text is required (2 to 1000 characters)' }, res);
        }

        const userId = new mongoose.Types.ObjectId(req.token.userId);
        const newsObjId = new mongoose.Types.ObjectId(newsId);

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);
        const CommentModel = primary.model(constants.MODELS.news_comments, commentModel);

        const news = await NewsModel.findOne({ _id: newsObjId, status: 'PUBLISHED' }).select('_id').lean();
        if (!news) return responseManager.badrequest({ message: 'Published news article not found' }, res);

        const newComment = await CommentModel.create({
            userId,
            newsId: newsObjId,
            comment,
            status: true,
            createdAtTimestamp: Date.now(),
            updatedAtTimestamp: Date.now()
        });

        await NewsModel.findByIdAndUpdate(newsObjId, { $inc: { commentCount: 1 } });

        return responseManager.onSuccess('Comment added successfully!', newComment, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
