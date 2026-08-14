const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const helper = require('../../../utilities/helper');
const publisherModel = require('../../../models/publisher/publishers.model');

exports.changepassword = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { oldPassword, newPassword } = req.body;
        if (!oldPassword || !newPassword || newPassword.length < 6) {
            return responseManager.badrequest({ message: 'Valid old password and new password (minimum 6 characters) are required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const publisher = await PublisherModel.findById(req.token.publisherId).lean();
        if (!publisher) return responseManager.badrequest({ message: 'Publisher not found' }, res);

        const currentPasswordDecrypted = await helper.passwordDecryptor(publisher.password);
        if (currentPasswordDecrypted !== oldPassword) {
            return responseManager.badrequest({ message: 'Incorrect old password' }, res);
        }

        const newEncryptedPassword = await helper.passwordEncryptor(newPassword);
        await PublisherModel.findByIdAndUpdate(req.token.publisherId, {
            password: newEncryptedPassword,
            updatedAtTimestamp: Date.now()
        });

        return responseManager.onSuccess('Password changed successfully', null, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
