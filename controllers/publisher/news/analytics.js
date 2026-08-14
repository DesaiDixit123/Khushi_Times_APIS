const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.analytics = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const publisherId = new mongoose.Types.ObjectId(req.token.publisherId);
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const stats = await NewsModel.aggregate([
            { $match: { publisherId: publisherId } },
            {
                $group: {
                    _id: null,
                    totalNews: { $sum: 1 },
                    draftCount: { $sum: { $cond: [{ $eq: ["$status", "DRAFT"] }, 1, 0] } },
                    pendingReviewCount: { $sum: { $cond: [{ $eq: ["$status", "PENDING_REVIEW"] }, 1, 0] } },
                    publishedCount: { $sum: { $cond: [{ $eq: ["$status", "PUBLISHED"] }, 1, 0] } },
                    rejectedCount: { $sum: { $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0] } },
                    totalReads: { $sum: "$readCount" },
                    totalLikes: { $sum: "$likeCount" },
                    totalComments: { $sum: "$commentCount" },
                    totalShares: { $sum: "$shareCount" },
                    totalSaves: { $sum: "$saveCount" }
                }
            }
        ]);

        const topNews = await NewsModel.find({ publisherId, status: 'PUBLISHED' })
            .sort({ readCount: -1, likeCount: -1 })
            .limit(5)
            .select('title readCount likeCount commentCount shareCount saveCount publishedAt')
            .lean();

        const result = {
            summary: stats.length > 0 ? stats[0] : {
                totalNews: 0, draftCount: 0, pendingReviewCount: 0, publishedCount: 0, rejectedCount: 0,
                totalReads: 0, totalLikes: 0, totalComments: 0, totalShares: 0, totalSaves: 0
            },
            topNews: topNews
        };
        delete result.summary._id;

        return responseManager.onSuccess('Publisher news analytics fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
