const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');
const mongoose = require('mongoose');

exports.updateprice = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { id, price, isPaid } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid E-Paper ID is required' }, res);
        }

        const numPrice = parseFloat(price);
        if (isNaN(numPrice) || numPrice < 0) {
            return responseManager.badrequest({ message: 'Price must be a non-negative number' }, res);
        }

        const paidFlag = (isPaid === true || isPaid === 'true') && numPrice > 0;

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);

        const updated = await EPaperModel.findByIdAndUpdate(id, {
            price: numPrice,
            isPaid: paidFlag,
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        if (!updated) return responseManager.badrequest({ message: 'E-Paper record not found' }, res);

        return responseManager.onSuccess('E-Paper pricing updated successfully', updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
