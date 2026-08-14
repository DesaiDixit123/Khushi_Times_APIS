const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const mongoose = require('mongoose');

exports.delete = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { purchaseId } = req.body;
        if (!purchaseId || !mongoose.Types.ObjectId.isValid(purchaseId)) {
            return responseManager.badrequest({ message: 'Valid purchaseId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const deleted = await PurchaseModel.findByIdAndDelete(purchaseId);
        if (!deleted) {
            return responseManager.badrequest({ message: 'Purchase record not found or already deleted' }, res);
        }

        return responseManager.onSuccess('Subscription purchase record deleted successfully!', {}, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
