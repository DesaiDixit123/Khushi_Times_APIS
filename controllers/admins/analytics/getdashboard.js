const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const newsModel = require('../../../models/news/news.model');

exports.getdashboard = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const publisherStats = await PublisherModel.aggregate([
            {
                $group: {
                    _id: null,
                    totalPublishers: { $sum: 1 },
                    approvedPublishers: { $sum: { $cond: [{ $eq: ["$status", "APPROVED"] }, 1, 0] } },
                    pendingPublishers: { $sum: { $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0] } },
                    rejectedPublishers: { $sum: { $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0] } }
                }
            }
        ]);

        const newsStats = await NewsModel.aggregate([
            {
                $group: {
                    _id: null,
                    totalNews: { $sum: 1 },
                    pendingReviewNews: { $sum: { $cond: [{ $eq: ["$status", "PENDING_REVIEW"] }, 1, 0] } },
                    publishedNews: { $sum: { $cond: [{ $eq: ["$status", "PUBLISHED"] }, 1, 0] } },
                    rejectedNews: { $sum: { $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0] } },
                    scheduledNews: { $sum: { $cond: [{ $eq: ["$status", "SCHEDULED"] }, 1, 0] } },
                    draftNews: { $sum: { $cond: [{ $eq: ["$status", "DRAFT"] }, 1, 0] } },
                    totalReads: { $sum: "$readCount" },
                    totalLikes: { $sum: "$likeCount" },
                    totalComments: { $sum: "$commentCount" },
                    totalShares: { $sum: "$shareCount" },
                    totalSaves: { $sum: "$saveCount" }
                }
            }
        ]);

        const topPublishers = await NewsModel.aggregate([
            { $match: { status: 'PUBLISHED' } },
            {
                $group: {
                    _id: '$publisherId',
                    publishedNewsCount: { $sum: 1 },
                    totalReads: { $sum: '$readCount' },
                    totalLikes: { $sum: '$likeCount' }
                }
            },
            { $sort: { publishedNewsCount: -1, totalReads: -1 } },
            { $limit: 5 },
            {
                $lookup: {
                    from: constants.MODELS.publishers,
                    localField: '_id',
                    foreignField: '_id',
                    as: 'publisher'
                }
            },
            { $unwind: '$publisher' },
            {
                $project: {
                    publisherId: '$_id',
                    publicationName: '$publisher.publicationName',
                    fullName: '$publisher.fullName',
                    email: '$publisher.email',
                    publishedNewsCount: 1,
                    totalReads: 1,
                    totalLikes: 1
                }
            }
        ]);

        const topNews = await NewsModel.find({ status: 'PUBLISHED' })
            .sort({ readCount: -1, likeCount: -1 })
            .limit(5)
            .select('title readCount likeCount commentCount shareCount saveCount publishedAt')
            .lean();

        const pubSummary = publisherStats.length > 0 ? publisherStats[0] : { totalPublishers: 0, approvedPublishers: 0, pendingPublishers: 0, rejectedPublishers: 0 };
        delete pubSummary._id;

        const newsSummary = newsStats.length > 0 ? newsStats[0] : { totalNews: 0, pendingReviewNews: 0, publishedNews: 0, rejectedNews: 0, scheduledNews: 0, draftNews: 0, totalReads: 0, totalLikes: 0, totalComments: 0, totalShares: 0, totalSaves: 0 };
        delete newsSummary._id;

        return responseManager.onSuccess('Platform admin analytics dashboard fetched successfully', {
            publishers: pubSummary,
            news: newsSummary,
            topPublishers: topPublishers,
            topNews: topNews
        }, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
