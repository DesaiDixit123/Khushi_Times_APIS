const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const packageModel = require('../../../models/package/packages.model');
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
            return responseManager.badrequest({ message: 'Valid package ID is required' }, res);
        }

        if (!status || !['ACTIVE', 'INACTIVE'].includes(status.toUpperCase())) {
            return responseManager.badrequest({ message: 'Status must be ACTIVE or INACTIVE' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PackageModel = primary.model(constants.MODELS.packages, packageModel);

        const updated = await PackageModel.findByIdAndUpdate(id, {
            status: status.toUpperCase(),
            updatedAtTimestamp: Date.now(),
            updatedBy: new mongoose.Types.ObjectId(req.token.adminId)
        }, { new: true }).lean();

        if (!updated) return responseManager.badrequest({ message: 'Package not found' }, res);

        return responseManager.onSuccess(`Package status updated to ${status.toUpperCase()} successfully`, updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
