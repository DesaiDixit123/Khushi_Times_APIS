const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const LocalUploader = require('../../../utilities/localUploader');
const allowedContentTypes = require('../../../utilities/content-types');
const mongoose = require('mongoose');

function parseArray(input) {
    if (!input) return [];
    if (Array.isArray(input)) return input;
    if (typeof input === 'string') {
        try {
            const parsed = JSON.parse(input);
            return Array.isArray(parsed) ? parsed : [parsed];
        } catch (e) {
            return input.split(',').map(s => s.trim()).filter(Boolean);
        }
    }
    return [];
}

exports.editprofile = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const existingPublisher = await PublisherModel.findById(req.token.publisherId).lean();
        if (!existingPublisher) return responseManager.badrequest({ message: 'Publisher not found' }, res);

        const {
            fullName, organizationName, publicationName, publisherType, organizationType,
            aboutPublisher, websiteUrl, establishedYear, officialEmail, officialMobile,
            whatsappNumber, alternativeContactNumber, country, state, district, city, area, address, pincode,
            languages, newsCategories, coverageTypes, authorizedPersonName, designation, authorizedMobile, authorizedEmail
        } = req.body;

        const updateObj = { updatedAtTimestamp: Date.now() };

        if (fullName) updateObj.fullName = fullName.trim();
        if (organizationName !== undefined) updateObj.organizationName = organizationName.trim();
        if (publicationName) updateObj.publicationName = publicationName.trim();
        if (aboutPublisher !== undefined) updateObj.aboutPublisher = aboutPublisher.trim();
        if (websiteUrl !== undefined) updateObj.websiteUrl = websiteUrl.trim();
        if (establishedYear !== undefined) updateObj.establishedYear = parseInt(establishedYear) || null;

        if (officialEmail !== undefined) updateObj.officialEmail = officialEmail.trim().toLowerCase();
        if (officialMobile !== undefined) updateObj.officialMobile = officialMobile.trim();
        if (whatsappNumber !== undefined) updateObj.whatsappNumber = whatsappNumber.trim();
        if (alternativeContactNumber !== undefined) updateObj.alternativeContactNumber = alternativeContactNumber.trim();

        if (country !== undefined) updateObj.country = country.trim();
        if (state !== undefined) updateObj.state = state.trim();
        if (district !== undefined) updateObj.district = district.trim();
        if (city !== undefined) updateObj.city = city.trim();
        if (area !== undefined) updateObj.area = area.trim();
        if (address !== undefined) updateObj.address = address.trim();
        if (pincode !== undefined) updateObj.pincode = pincode.trim();

        if (publisherType && mongoose.Types.ObjectId.isValid(publisherType)) updateObj.publisherType = new mongoose.Types.ObjectId(publisherType);
        if (organizationType && mongoose.Types.ObjectId.isValid(organizationType)) updateObj.organizationType = new mongoose.Types.ObjectId(organizationType);
        if (designation && mongoose.Types.ObjectId.isValid(designation)) updateObj.designation = new mongoose.Types.ObjectId(designation);

        if (languages) updateObj.languages = parseArray(languages).filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => new mongoose.Types.ObjectId(id));
        if (newsCategories) updateObj.newsCategories = parseArray(newsCategories).filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => new mongoose.Types.ObjectId(id));
        if (coverageTypes) updateObj.coverageTypes = parseArray(coverageTypes).filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => new mongoose.Types.ObjectId(id));

        if (authorizedPersonName) updateObj.authorizedPersonName = authorizedPersonName.trim();
        if (authorizedMobile) updateObj.authorizedMobile = authorizedMobile.trim();
        if (authorizedEmail) updateObj.authorizedEmail = authorizedEmail.trim().toLowerCase();

        if (req.file && allowedContentTypes.imagearray.includes(req.file.mimetype)) {
            const uploadResult = await LocalUploader.saveFile(req.file, req.file.mimetype, 'publisher_logo');
            updateObj.publisherLogo = uploadResult.data.Key;
        }

        if (existingPublisher.status === 'REJECTED') {
            updateObj.status = 'PENDING';
            updateObj.rejectionReason = '';
        }

        const updated = await PublisherModel.findByIdAndUpdate(req.token.publisherId, updateObj, { new: true }).lean();
        delete updated.password;

        return responseManager.onSuccess(
            existingPublisher.status === 'REJECTED'
                ? 'Publisher application edited and resubmitted successfully for admin review'
                : 'Publisher profile updated successfully',
            updated,
            res
        );
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
