const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const packageModel = require('../../../models/package/packages.model');
const mongoose = require('mongoose');

exports.listwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { search, paymentStatus, packageStatus } = req.body || {};
        const query = {};

        if (search && search.trim() !== '') {
            const regex = new RegExp(search.trim(), 'i');
            query.$or = [
                { packageName: regex },
                { razorpayOrderId: regex },
                { razorpayPaymentId: regex }
            ];
        }

        if (paymentStatus && ['PENDING', 'SUCCESS', 'FAILED'].includes(paymentStatus.toUpperCase())) {
            query.paymentStatus = paymentStatus.toUpperCase();
        }
        if (packageStatus && ['PENDING', 'ACTIVE', 'EXHAUSTED', 'EXPIRED'].includes(packageStatus.toUpperCase())) {
            query.packageStatus = packageStatus.toUpperCase();
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const list = await PurchaseModel.find(query)
            .sort({ createdAtTimestamp: -1 })
            .populate([
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'fullName email mobileNumber publicationName status' },
                { path: 'packageId', model: primary.model(constants.MODELS.packages, packageModel), select: 'packageName durationType price finalPrice' }
            ]).lean();

        return responseManager.onSuccess('Purchases list without pagination fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
