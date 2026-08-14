const mongoConnection = require('./connections');
const responseManager = require('./response.manager');
const constants = require('./constants');
const publisherModel = require('../models/publisher/publishers.model');
const purchaseModel = require('../models/package/package_purchases.model');
const mongoose = require('mongoose');

/**
 * Validates whether a publisher is approved and has an active, valid package with remaining limit.
 */
exports.checkPublisherPublishingEligibility = async (publisherId) => {
    try {
        if (!publisherId || !mongoose.Types.ObjectId.isValid(publisherId)) {
            return { eligible: false, code: 'INVALID_PUBLISHER_ID', message: 'Invalid Publisher ID' };
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        // 1. Check Publisher Approval
        const publisher = await PublisherModel.findById(publisherId).select('status').lean();
        if (!publisher || publisher.status !== 'APPROVED') {
            return {
                eligible: false,
                code: 'PUBLISHER_NOT_APPROVED',
                message: 'Publisher account is not approved by administrator'
            };
        }

        // 2. Find Active Package Purchase
        const activePurchase = await PurchaseModel.findOne({
            publisherId: new mongoose.Types.ObjectId(publisherId),
            paymentStatus: 'SUCCESS',
            packageStatus: 'ACTIVE'
        }).lean();

        if (!activePurchase) {
            return {
                eligible: false,
                code: 'NO_ACTIVE_PACKAGE',
                message: 'No active package package found. Please purchase a package to publish news.'
            };
        }

        const now = new Date();

        // 3. Check Expiry Date
        if (activePurchase.endDate && now > new Date(activePurchase.endDate)) {
            await PurchaseModel.findByIdAndUpdate(activePurchase._id, {
                packageStatus: 'EXPIRED',
                updatedAtTimestamp: Date.now()
            });
            return {
                eligible: false,
                code: 'PACKAGE_EXPIRED',
                message: 'Your active package has expired. Please purchase a new package to continue publishing.'
            };
        }

        // 4. Check Publishing Limit
        if (!activePurchase.isUnlimited && activePurchase.usedNewsCount >= activePurchase.newsPublishLimit) {
            await PurchaseModel.findByIdAndUpdate(activePurchase._id, {
                packageStatus: 'EXHAUSTED',
                updatedAtTimestamp: Date.now()
            });
            return {
                eligible: false,
                code: 'LIMIT_EXHAUSTED',
                message: 'Your news publishing limit has been exhausted. Please renew or purchase a new package.'
            };
        }

        const remaining = activePurchase.isUnlimited
            ? 'UNLIMITED'
            : (activePurchase.newsPublishLimit - activePurchase.usedNewsCount);

        return {
            eligible: true,
            purchase: activePurchase,
            remaining: remaining
        };
    } catch (error) {
        console.error('Error checking publisher eligibility:', error);
        return { eligible: false, code: 'SERVER_ERROR', message: error.message };
    }
};

/**
 * Atomically consumes 1 news publishing slot for the active package.
 * Thread-safe against race conditions/concurrent requests.
 */
exports.consumePublishingLimit = async (publisherId) => {
    try {
        if (!publisherId || !mongoose.Types.ObjectId.isValid(publisherId)) {
            return { success: false, message: 'Invalid Publisher ID' };
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);
        const now = new Date();

        // Atomic update matching active package, non-expired, and (unlimited OR used < limit)
        const result = await PurchaseModel.findOneAndUpdate(
            {
                publisherId: new mongoose.Types.ObjectId(publisherId),
                paymentStatus: 'SUCCESS',
                packageStatus: 'ACTIVE',
                endDate: { $gte: now },
                $or: [
                    { isUnlimited: true },
                    { $expr: { $lt: ["$usedNewsCount", "$newsPublishLimit"] } }
                ]
            },
            {
                $inc: { usedNewsCount: 1 },
                $set: { updatedAtTimestamp: Date.now() }
            },
            { new: true }
        ).lean();

        if (!result) {
            return {
                success: false,
                message: 'Failed to consume publish limit. Package may be expired, exhausted, or inactive.'
            };
        }

        let remaining = result.isUnlimited ? 999999 : (result.newsPublishLimit - result.usedNewsCount);
        if (remaining < 0) remaining = 0;

        // Auto-mark EXHAUSTED if limit reached
        if (!result.isUnlimited && result.usedNewsCount >= result.newsPublishLimit) {
            await PurchaseModel.findByIdAndUpdate(result._id, {
                packageStatus: 'EXHAUSTED',
                remainingNewsCount: 0,
                updatedAtTimestamp: Date.now()
            });
        } else {
            await PurchaseModel.findByIdAndUpdate(result._id, {
                remainingNewsCount: remaining
            });
        }

        return {
            success: true,
            usedNewsCount: result.usedNewsCount,
            remainingNewsCount: remaining,
            isUnlimited: result.isUnlimited
        };
    } catch (error) {
        console.error('Error consuming publish limit:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Express Middleware to protect news publishing endpoints
 */
exports.validatePublishingLimitMiddleware = async (req, res, next) => {
    try {
        const publisherId = req.publisher?._id || req.token?.publisherId;
        if (!publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const check = await exports.checkPublisherPublishingEligibility(publisherId);
        if (!check.eligible) {
            return responseManager.badrequest({ message: check.message, code: check.code }, res);
        }

        req.activePurchase = check.purchase;
        next();
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
