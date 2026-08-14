const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epaperPurchasesModel = require('../../../models/epaper/epaper_purchases.model');
const epapersModel = require('../../../models/epaper/epapers.model');
const mongoose = require('mongoose');

exports.mypurchases = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { page, limit } = req.body || {};
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const userId = new mongoose.Types.ObjectId(req.token.userId);
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PurchaseModel = primary.model(constants.MODELS.epaper_purchases, epaperPurchasesModel);

        const options = {
            page,
            limit,
            sort: { purchasedAt: -1 },
            populate: [
                {
                    path: 'epaperId',
                    model: primary.model(constants.MODELS.epapers, epapersModel),
                    select: 'title publicationDate publicationDateStr edition coverImage totalNews price isPaid'
                }
            ],
            lean: true
        };

        const result = await PurchaseModel.paginate({ userId, paymentStatus: 'SUCCESS' }, options);
        return responseManager.onSuccess('User purchased E-Papers list fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
