const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const helper = require('../../../utilities/helper');
const userModel = require('../../../models/user/users.model');

exports.changepassword = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { oldPassword, newPassword } = req.body;
        if (!oldPassword || !newPassword || newPassword.length < 6) {
            return responseManager.badrequest({ message: 'Valid old password and new password (minimum 6 characters) are required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const UserModel = primary.model(constants.MODELS.users, userModel);

        const user = await UserModel.findById(req.token.userId).lean();
        if (!user) return responseManager.badrequest({ message: 'User not found' }, res);

        const currentPasswordDecrypted = await helper.passwordDecryptor(user.password);
        if (currentPasswordDecrypted !== oldPassword) {
            return responseManager.badrequest({ message: 'Incorrect old password' }, res);
        }

        const newEncryptedPassword = await helper.passwordEncryptor(newPassword);
        await UserModel.findByIdAndUpdate(req.token.userId, {
            password: newEncryptedPassword,
            updatedAtTimestamp: Date.now()
        });

        return responseManager.onSuccess('Password changed successfully', null, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
