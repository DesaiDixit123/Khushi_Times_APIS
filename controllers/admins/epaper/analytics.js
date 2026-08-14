const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');
const epaperPurchasesModel = require('../../../models/epaper/epaper_purchases.model');

exports.analytics = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);
        const PurchaseModel = primary.model(constants.MODELS.epaper_purchases, epaperPurchasesModel);

        const epaperStats = await EPaperModel.aggregate([
            {
                $group: {
                    _id: null,
                    totalEPapers: { $sum: 1 },
                    publishedEPapers: { $sum: { $cond: [{ $eq: ["$status", "PUBLISHED"] }, 1, 0] } },
                    paidEPapers: { $sum: { $cond: ["$isPaid", 1, 0] } },
                    freeEPapers: { $sum: { $cond: ["$isPaid", 0, 1] } },
                    totalDownloads: { $sum: "$downloadCount" },
                    totalPurchasesRecorded: { $sum: "$purchaseCount" }
                }
            }
        ]);

        const revenueStats = await PurchaseModel.aggregate([
            { $match: { paymentStatus: 'SUCCESS' } },
            {
                $group: {
                    _id: null,
                    totalVerifiedPurchases: { $sum: 1 },
                    totalRevenue: { $sum: "$amount" }
                }
            }
        ]);

        const topPurchasedEPapers = await EPaperModel.find({ status: 'PUBLISHED' })
            .sort({ purchaseCount: -1, downloadCount: -1 })
            .limit(5)
            .select('title publicationDateStr price isPaid purchaseCount downloadCount')
            .lean();

        const summary = epaperStats.length > 0 ? epaperStats[0] : { totalEPapers: 0, publishedEPapers: 0, paidEPapers: 0, freeEPapers: 0, totalDownloads: 0, totalPurchasesRecorded: 0 };
        delete summary._id;

        const rev = revenueStats.length > 0 ? revenueStats[0] : { totalVerifiedPurchases: 0, totalRevenue: 0 };
        delete rev._id;

        return responseManager.onSuccess('Platform E-Paper analytics dashboard fetched successfully', {
            overview: summary,
            revenue: rev,
            topEPapers: topPurchasedEPapers
        }, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
