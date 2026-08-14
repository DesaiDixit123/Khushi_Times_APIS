const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const mongoose = require('mongoose');
const crypto = require('crypto');
const moment = require('moment');

exports.verify = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { purchaseId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

        if (!purchaseId && !razorpayOrderId) {
            return responseManager.badrequest({ message: 'purchaseId or razorpayOrderId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const query = { publisherId: new mongoose.Types.ObjectId(req.token.publisherId) };
        if (purchaseId && mongoose.Types.ObjectId.isValid(purchaseId)) {
            query._id = new mongoose.Types.ObjectId(purchaseId);
        } else if (razorpayOrderId) {
            query.razorpayOrderId = razorpayOrderId;
        }

        const purchase = await PurchaseModel.findOne(query).lean();
        if (!purchase) return responseManager.badrequest({ message: 'Purchase record not found' }, res);

        if (purchase.paymentStatus === 'SUCCESS' && purchase.packageStatus === 'ACTIVE') {
            return responseManager.onSuccess('Package payment verified and already active', purchase, res);
        }

        const key_secret = process.env.RAZORPAY_KEY_SECRET;
        if (key_secret && purchase.razorpayOrderId.startsWith('order_') && !purchase.razorpayOrderId.startsWith('order_sim_')) {
            if (!razorpayPaymentId || !razorpaySignature) {
                return responseManager.badrequest({ message: 'razorpayPaymentId and razorpaySignature are required' }, res);
            }

            const body = purchase.razorpayOrderId + '|' + razorpayPaymentId;
            const expectedSignature = crypto.createHmac('sha256', key_secret).update(body.toString()).digest('hex');

            if (expectedSignature !== razorpaySignature) {
                await PurchaseModel.findByIdAndUpdate(purchase._id, {
                    paymentStatus: 'FAILED',
                    packageStatus: 'PENDING',
                    updatedAtTimestamp: Date.now()
                });
                return responseManager.badrequest({ message: 'Payment verification failed due to invalid Razorpay signature' }, res);
            }
        }

        const startDate = new Date();
        let endDate = moment(startDate);

        const val = purchase.durationValue || 1;
        if (purchase.durationType === 'DAILY') endDate = endDate.add(val * 1, 'days');
        else if (purchase.durationType === 'WEEKLY') endDate = endDate.add(val * 7, 'days');
        else if (purchase.durationType === 'MONTHLY') endDate = endDate.add(val * 30, 'days');
        else if (purchase.durationType === 'YEARLY') endDate = endDate.add(val * 365, 'days');

        const activatedPurchase = await PurchaseModel.findByIdAndUpdate(purchase._id, {
            razorpayPaymentId: razorpayPaymentId || `pay_sim_${Date.now()}`,
            razorpaySignature: razorpaySignature || 'simulated_signature',
            paymentStatus: 'SUCCESS',
            packageStatus: 'ACTIVE',
            startDate: startDate,
            endDate: endDate.toDate(),
            usedNewsCount: 0,
            remainingNewsCount: purchase.isUnlimited ? 999999 : purchase.newsPublishLimit,
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        return responseManager.onSuccess('Package payment verified and activated successfully!', activatedPurchase, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
