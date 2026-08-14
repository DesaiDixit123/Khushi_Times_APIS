const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const mongoose = require('mongoose');

exports.getactive = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const purchase = await PurchaseModel.findOne({
            publisherId: new mongoose.Types.ObjectId(req.token.publisherId),
            paymentStatus: 'SUCCESS',
            packageStatus: 'ACTIVE'
        }).lean();

        if (!purchase) {
            return responseManager.onSuccess('No active package found', null, res);
        }

        const now = new Date();

        if (purchase.endDate && now > new Date(purchase.endDate)) {
            await PurchaseModel.findByIdAndUpdate(purchase._id, {
                packageStatus: 'EXPIRED',
                updatedAtTimestamp: Date.now()
            });
            return responseManager.onSuccess('Active package has expired', null, res);
        }

        if (!purchase.isUnlimited && purchase.usedNewsCount >= purchase.newsPublishLimit) {
            await PurchaseModel.findByIdAndUpdate(purchase._id, {
                packageStatus: 'EXHAUSTED',
                updatedAtTimestamp: Date.now()
            });
            return responseManager.onSuccess('Active package publishing limit has been exhausted', null, res);
        }

        return responseManager.onSuccess('Active package details fetched successfully', purchase, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
