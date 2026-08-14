const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');
const epaperPurchasesModel = require('../../../models/epaper/epaper_purchases.model');
const mongoose = require('mongoose');

exports.getone = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        const { epaperId } = req.body;
        if (!epaperId || !mongoose.Types.ObjectId.isValid(epaperId)) {
            return responseManager.badrequest({ message: 'Valid epaperId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);

        const epaper = await EPaperModel.findOne({ _id: epaperId, status: 'PUBLISHED' })
            .select('-pdfKey') // Hide private file key from public view
            .lean();

        if (!epaper) return responseManager.badrequest({ message: 'Published E-Paper not found' }, res);

        let isPurchased = false;
        if (epaper.isPaid === false || epaper.price === 0) {
            isPurchased = true;
        } else if (req.token && req.token.userId && mongoose.Types.ObjectId.isValid(req.token.userId)) {
            const userId = new mongoose.Types.ObjectId(req.token.userId);
            const PurchaseModel = primary.model(constants.MODELS.epaper_purchases, epaperPurchasesModel);
            const purchase = await PurchaseModel.findOne({ userId, epaperId: epaper._id, paymentStatus: 'SUCCESS' }).select('_id').lean();
            if (purchase) isPurchased = true;
        }

        const result = {
            ...epaper,
            isPurchased
        };

        return responseManager.onSuccess('Published E-Paper details fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
