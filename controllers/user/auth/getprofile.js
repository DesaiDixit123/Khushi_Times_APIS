const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const userModel = require('../../../models/user/users.model');

exports.getprofile = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const UserModel = primary.model(constants.MODELS.users, userModel);

        const user = await UserModel.findById(req.token.userId).select('-password').lean();
        if (!user) return responseManager.badrequest({ message: 'User profile not found' }, res);

        return responseManager.onSuccess('User profile fetched successfully', user, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
