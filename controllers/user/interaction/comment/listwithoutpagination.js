const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const commentModel = require('../../../../models/news/news_comments.model');
const userModel = require('../../../../models/user/users.model');
const mongoose = require('mongoose');

exports.listwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { newsId } = req.body || {};
        if (!newsId || !mongoose.Types.ObjectId.isValid(newsId)) {
            return responseManager.badrequest({ message: 'Valid newsId is required' }, res);
        }

        const query = {
            newsId: new mongoose.Types.ObjectId(newsId),
            status: true
        };

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const CommentModel = primary.model(constants.MODELS.news_comments, commentModel);

        const list = await CommentModel.find(query)
            .sort({ createdAtTimestamp: -1 })
            .limit(50)
            .populate([
                { path: 'userId', model: primary.model(constants.MODELS.users, userModel), select: 'fullName profilePic' }
            ]).lean();

        return responseManager.onSuccess('Comments list without pagination fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
