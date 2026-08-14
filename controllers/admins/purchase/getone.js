const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const packageModel = require('../../../models/package/packages.model');
const mongoose = require('mongoose');

exports.getone = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { purchaseId } = req.body;
        if (!purchaseId || !mongoose.Types.ObjectId.isValid(purchaseId)) {
            return responseManager.badrequest({ message: 'Valid purchase ID is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const purchase = await PurchaseModel.findById(purchaseId)
            .populate([
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'fullName email mobileNumber publicationName status' },
                { path: 'packageId', model: primary.model(constants.MODELS.packages, packageModel), select: 'packageName durationType price finalPrice' }
            ]).lean();

        if (!purchase) return responseManager.badrequest({ message: 'Purchase record not found' }, res);

        return responseManager.onSuccess('Purchase details fetched successfully', purchase, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
