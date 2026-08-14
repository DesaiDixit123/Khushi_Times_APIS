const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');
const mongoose = require('mongoose');

exports.changestatus = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { id, status } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid E-Paper ID is required' }, res);
        }

        if (!status || !['PUBLISHED', 'UNPUBLISHED'].includes(status.toUpperCase())) {
            return responseManager.badrequest({ message: 'Valid status is required (PUBLISHED or UNPUBLISHED)' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);

        const updated = await EPaperModel.findByIdAndUpdate(id, {
            status: status.toUpperCase(),
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        if (!updated) return responseManager.badrequest({ message: 'E-Paper record not found' }, res);

        return responseManager.onSuccess(`E-Paper status updated to ${status.toUpperCase()} successfully`, updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
