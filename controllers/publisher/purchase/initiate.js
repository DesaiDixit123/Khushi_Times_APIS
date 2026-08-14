const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const packageModel = require('../../../models/package/packages.model');
const purchaseModel = require('../../../models/package/package_purchases.model');
const mongoose = require('mongoose');
const Razorpay = require('razorpay');

function getRazorpayInstance() {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (key_id && key_secret) return new Razorpay({ key_id, key_secret });
    return null;
}

exports.initiate = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const publisherId = req.token.publisherId;
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);
        const PackageModel = primary.model(constants.MODELS.packages, packageModel);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const publisher = await PublisherModel.findById(publisherId).select('status').lean();
        if (!publisher || publisher.status !== 'APPROVED') {
            return responseManager.badrequest({ message: 'Access denied. Only APPROVED publishers can purchase packages.' }, res);
        }

        const { packageId } = req.body;
        if (!packageId || !mongoose.Types.ObjectId.isValid(packageId)) {
            return responseManager.badrequest({ message: 'Valid package ID is required' }, res);
        }

        // Enforce One Active Package Rule
        const now = new Date();
        const existingActive = await PurchaseModel.findOne({
            publisherId: new mongoose.Types.ObjectId(publisherId),
            packageStatus: 'ACTIVE',
            endDate: { $gt: now }
        }).lean();

        if (existingActive) {
            return responseManager.badrequest({ message: 'You already have an active package subscription. You cannot purchase another package until your current active package expires or is exhausted.' }, res);
        }

        const targetPackage = await PackageModel.findOne({ _id: packageId, status: 'ACTIVE' }).lean();
        if (!targetPackage) {
            return responseManager.badrequest({ message: 'Selected package is not active or does not exist' }, res);
        }

        let featuresSnapshot = [];
        if (targetPackage.features && targetPackage.features.length > 0) {
            const FeatureModel = primary.model(constants.MODELS.package_features, require('../../../models/masters/package_features.model'));
            featuresSnapshot = await FeatureModel.find({ _id: { $in: targetPackage.features } }).select('name description').lean();
        }

        const finalPrice = targetPackage.finalPrice;
        const amountInPaise = Math.round(finalPrice * 100);

        let razorpayOrderId = '';
        const rzp = getRazorpayInstance();

        if (rzp && amountInPaise > 0) {
            try {
                const rzpOrder = await rzp.orders.create({
                    amount: amountInPaise,
                    currency: 'INR',
                    receipt: `pkg_rcpt_${Date.now()}_${publisherId.substring(0, 6)}`,
                    notes: { publisherId: publisherId.toString(), packageId: packageId.toString(), packageName: targetPackage.packageName }
                });
                razorpayOrderId = rzpOrder.id;
            } catch (rzpErr) {
                return responseManager.badrequest({ message: `Razorpay order creation failed: ${rzpErr.message}` }, res);
            }
        } else {
            razorpayOrderId = `order_sim_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
        }

        const purchaseObj = {
            publisherId: new mongoose.Types.ObjectId(publisherId),
            packageId: new mongoose.Types.ObjectId(packageId),

            packageName: targetPackage.packageName,
            price: targetPackage.price,
            discount: targetPackage.discount,
            finalPrice: targetPackage.finalPrice,
            durationType: targetPackage.durationType,
            durationValue: targetPackage.durationValue,
            newsPublishLimit: targetPackage.newsPublishLimit,
            isUnlimited: targetPackage.isUnlimited,
            featuresSnapshot: featuresSnapshot,

            razorpayOrderId: razorpayOrderId,
            razorpayPaymentId: '',
            razorpaySignature: '',
            paymentStatus: 'PENDING',
            paymentAmount: finalPrice,

            packageStatus: 'PENDING',
            startDate: null,
            endDate: null,
            usedNewsCount: 0,
            remainingNewsCount: targetPackage.isUnlimited ? 999999 : targetPackage.newsPublishLimit,

            createdAtTimestamp: Date.now(),
            updatedAtTimestamp: Date.now()
        };

        const newPurchase = await PurchaseModel.create(purchaseObj);

        return responseManager.onSuccess('Package purchase initiated successfully', {
            purchaseId: newPurchase._id,
            razorpayOrderId: razorpayOrderId,
            amount: finalPrice,
            amountInPaise: amountInPaise,
            currency: 'INR',
            keyId: process.env.RAZORPAY_KEY_ID || 'simulated_key',
            packageName: targetPackage.packageName
        }, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
