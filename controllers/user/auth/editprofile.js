const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const userModel = require('../../../models/user/users.model');
const LocalUploader = require('../../../utilities/localUploader');
const allowedContentTypes = require('../../../utilities/content-types');

exports.editprofile = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { fullName } = req.body;
        const updateObj = { updatedAtTimestamp: Date.now() };

        if (fullName) updateObj.fullName = fullName.trim();

        if (req.file && allowedContentTypes.imagearray.includes(req.file.mimetype)) {
            const uploadResult = await LocalUploader.saveFile(req.file, req.file.mimetype, 'user_profile');
            updateObj.profilePic = uploadResult.data.Key;
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const UserModel = primary.model(constants.MODELS.users, userModel);

        const updated = await UserModel.findByIdAndUpdate(req.token.userId, updateObj, { new: true }).select('-password').lean();
        if (!updated) return responseManager.badrequest({ message: 'User not found' }, res);

        return responseManager.onSuccess('User profile updated successfully', updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
