const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const purchaseModel = require('../../../models/package/package_purchases.model');
const mongoose = require('mongoose');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { page, limit } = req.body;
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.package_purchases, purchaseModel);

        const options = {
            page,
            limit,
            sort: { createdAtTimestamp: -1 },
            lean: true
        };

        const result = await PurchaseModel.paginate({ publisherId: new mongoose.Types.ObjectId(req.token.publisherId) }, options);
        return responseManager.onSuccess('Purchase history with pagination fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
