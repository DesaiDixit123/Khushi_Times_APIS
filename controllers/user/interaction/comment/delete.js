const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const newsModel = require('../../../../models/news/news.model');
const commentModel = require('../../../../models/news/news_comments.model');
const mongoose = require('mongoose');

exports.delete = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || (!req.token.userId && !req.token.adminId)) {
            return responseManager.unauthorisedRequest(res);
        }

        const { commentId } = req.body;
        if (!commentId || !mongoose.Types.ObjectId.isValid(commentId)) {
            return responseManager.badrequest({ message: 'Valid commentId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);
        const CommentModel = primary.model(constants.MODELS.news_comments, commentModel);

        const commentObj = await CommentModel.findById(commentId).lean();
        if (!commentObj) return responseManager.badrequest({ message: 'Comment not found' }, res);

        if (req.token.userId && commentObj.userId.toString() !== req.token.userId.toString()) {
            return responseManager.badrequest({ message: 'Access denied. You can only delete your own comments.' }, res);
        }

        await CommentModel.findByIdAndDelete(commentId);
        await NewsModel.updateOne(
            { _id: commentObj.newsId, commentCount: { $gt: 0 } },
            { $inc: { commentCount: -1 } }
        );

        return responseManager.onSuccess('Comment deleted successfully', null, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
