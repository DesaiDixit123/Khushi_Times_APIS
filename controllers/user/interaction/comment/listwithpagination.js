const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const commentModel = require('../../../../models/news/news_comments.model');
const userModel = require('../../../../models/user/users.model');
const mongoose = require('mongoose');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { page, limit, newsId } = req.body || {};
        if (!newsId || !mongoose.Types.ObjectId.isValid(newsId)) {
            return responseManager.badrequest({ message: 'Valid newsId is required' }, res);
        }

        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = {
            newsId: new mongoose.Types.ObjectId(newsId),
            status: true
        };

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const CommentModel = primary.model(constants.MODELS.news_comments, commentModel);

        const options = {
            page,
            limit,
            sort: { createdAtTimestamp: -1 },
            populate: [
                { path: 'userId', model: primary.model(constants.MODELS.users, userModel), select: 'fullName profilePic' }
            ],
            lean: true
        };

        const result = await CommentModel.paginate(query, options);
        return responseManager.onSuccess('Comments list with pagination fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
