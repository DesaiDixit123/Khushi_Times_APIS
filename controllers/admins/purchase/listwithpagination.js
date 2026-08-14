const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const packageModel = require('../../../models/package/packages.model');
const mongoose = require('mongoose');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { page, limit, search, publisherId, packageId, paymentStatus, packageStatus, dateFrom, dateTo } = req.body;
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = {};

        if (search && search.trim() !== '') {
            const regex = new RegExp(search.trim(), 'i');
            query.$or = [
                { packageName: regex },
                { razorpayOrderId: regex },
                { razorpayPaymentId: regex }
            ];
        }

        if (publisherId && mongoose.Types.ObjectId.isValid(publisherId)) {
            query.publisherId = new mongoose.Types.ObjectId(publisherId);
        }
        if (packageId && mongoose.Types.ObjectId.isValid(packageId)) {
            query.packageId = new mongoose.Types.ObjectId(packageId);
        }

        if (paymentStatus && ['PENDING', 'SUCCESS', 'FAILED'].includes(paymentStatus.toUpperCase())) {
            query.paymentStatus = paymentStatus.toUpperCase();
        }
        if (packageStatus && ['PENDING', 'ACTIVE', 'EXHAUSTED', 'EXPIRED'].includes(packageStatus.toUpperCase())) {
            query.packageStatus = packageStatus.toUpperCase();
        }

        if (dateFrom || dateTo) {
            query.createdAtTimestamp = {};
            if (dateFrom) query.createdAtTimestamp.$gte = new Date(dateFrom).getTime();
            if (dateTo) query.createdAtTimestamp.$lte = new Date(dateTo).getTime();
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const options = {
            page,
            limit,
            sort: { createdAtTimestamp: -1 },
            populate: [
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'fullName email mobileNumber publicationName status' },
                { path: 'packageId', model: primary.model(constants.MODELS.packages, packageModel), select: 'packageName durationType price finalPrice' }
            ],
            lean: true
        };

        const result = await PurchaseModel.paginate(query, options);
        return responseManager.onSuccess('Purchases list with pagination fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
