const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const mongoose = require('mongoose');

exports.deactivate = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { purchaseId } = req.body;
        if (!purchaseId || !mongoose.Types.ObjectId.isValid(purchaseId)) {
            return responseManager.badrequest({ message: 'Valid purchaseId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const purchase = await PurchaseModel.findOne({
            _id: new mongoose.Types.ObjectId(purchaseId),
            publisherId: new mongoose.Types.ObjectId(req.token.publisherId)
        });

        if (!purchase) {
            return responseManager.badrequest({ message: 'Subscription purchase record not found' }, res);
        }

        purchase.packageStatus = 'EXPIRED';
        purchase.updatedAtTimestamp = Date.now();
        await purchase.save();

        return responseManager.onSuccess('Subscription plan deactivated successfully!', purchase, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
