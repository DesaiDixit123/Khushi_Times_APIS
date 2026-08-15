const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.getactive = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const publisherId = new mongoose.Types.ObjectId(req.token.publisherId);
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        let purchase = await PurchaseModel.findOne({
            publisherId: publisherId,
            paymentStatus: 'SUCCESS',
            packageStatus: 'ACTIVE'
        }).lean();

        if (!purchase) {
            // Find most recent purchase (e.g. EXPIRED or EXHAUSTED)
            const recent = await PurchaseModel.findOne({
                publisherId: publisherId,
                paymentStatus: 'SUCCESS'
            }).sort({ createdAtTimestamp: -1 }).lean();

            if (recent) {
                const totalNews = await NewsModel.countDocuments({ publisherId: publisherId });
                recent.usedNewsCount = totalNews;
                recent.remainingNewsCount = recent.isUnlimited ? 999999 : Math.max(0, (recent.newsPublishLimit || 0) - totalNews);
                return responseManager.onSuccess('No active package found', recent, res);
            }
            return responseManager.onSuccess('No package found', null, res);
        }

        const now = new Date();

        // 1. Check Date Expiry
        if (purchase.endDate && now > new Date(purchase.endDate)) {
            await PurchaseModel.findByIdAndUpdate(purchase._id, {
                packageStatus: 'EXPIRED',
                updatedAtTimestamp: Date.now()
            });
            purchase.packageStatus = 'EXPIRED';
            const totalNews = await NewsModel.countDocuments({ publisherId: publisherId });
            purchase.usedNewsCount = totalNews;
            purchase.remainingNewsCount = purchase.isUnlimited ? 999999 : Math.max(0, (purchase.newsPublishLimit || 0) - totalNews);
            return responseManager.onSuccess('Active package has expired', purchase, res);
        }

        // 2. Count Total News Published by this Publisher
        const actualNewsCount = await NewsModel.countDocuments({
            publisherId: publisherId
        });

        purchase.usedNewsCount = actualNewsCount;
        purchase.remainingNewsCount = purchase.isUnlimited ? 999999 : Math.max(0, (purchase.newsPublishLimit || 0) - actualNewsCount);

        // Update purchase record in DB
        await PurchaseModel.findByIdAndUpdate(purchase._id, {
            usedNewsCount: actualNewsCount,
            remainingNewsCount: purchase.remainingNewsCount,
            updatedAtTimestamp: Date.now()
        });

        // 3. Check Quota Limit
        if (!purchase.isUnlimited && purchase.usedNewsCount >= purchase.newsPublishLimit) {
            await PurchaseModel.findByIdAndUpdate(purchase._id, {
                packageStatus: 'EXHAUSTED',
                updatedAtTimestamp: Date.now()
            });
            purchase.packageStatus = 'EXHAUSTED';
            return responseManager.onSuccess('Active package publishing limit has been exhausted', purchase, res);
        }

        return responseManager.onSuccess('Active package details fetched successfully', purchase, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
