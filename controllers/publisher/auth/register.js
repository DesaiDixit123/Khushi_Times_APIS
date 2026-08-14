const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const helper = require('../../../utilities/helper');
const publisherModel = require('../../../models/publisher/publishers.model');
const LocalUploader = require('../../../utilities/localUploader');
const allowedContentTypes = require('../../../utilities/content-types');
const mongoose = require('mongoose');

function isValidEmail(email) {
    return /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(email);
}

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

exports.register = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let {
            fullName, email, mobileNumber, password, confirmPassword,
            publisherType, organizationName, publicationName, organizationType,
            aboutPublisher, websiteUrl, establishedYear,
            officialEmail, officialMobile, whatsappNumber, alternativeContactNumber,
            country, state, district, city, area, address, pincode,
            languages, newsCategories, coverageTypes,
            authorizedPersonName, designation, authorizedMobile, authorizedEmail,
            termsAccepted, privacyPolicyAccepted, informationConfirmed
        } = req.body;

        fullName = fullName ? fullName.trim() : '';
        email = email ? email.trim().toLowerCase() : '';
        mobileNumber = mobileNumber ? mobileNumber.trim().replace(/\s+/g, '') : '';
        password = password ? password.trim() : '';
        confirmPassword = confirmPassword ? confirmPassword.trim() : '';

        if (!fullName || fullName.length < 2) {
            return responseManager.badrequest({ message: 'Full Name is required (minimum 2 characters)' }, res);
        }
        if (!email || !isValidEmail(email)) {
            return responseManager.badrequest({ message: 'Valid email address is required' }, res);
        }
        if (!mobileNumber || mobileNumber.length < 7 || mobileNumber.length > 15) {
            return responseManager.badrequest({ message: 'Valid mobile number is required' }, res);
        }
        if (!password || password.length < 6) {
            return responseManager.badrequest({ message: 'Password is required (minimum 6 characters)' }, res);
        }
        if (password !== confirmPassword) {
            return responseManager.badrequest({ message: 'Password and Confirm Password do not match' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const existingPublisher = await PublisherModel.findOne({
            $or: [{ email: email }, { mobileNumber: mobileNumber }]
        }).lean();

        if (existingPublisher) {
            return responseManager.badrequest({ message: 'Publisher with this email or mobile number already registered' }, res);
        }

        if (!publisherType || !mongoose.Types.ObjectId.isValid(publisherType)) {
            return responseManager.badrequest({ message: 'Valid Publisher Type selection is required' }, res);
        }
        const pubTypeMasterModel = primary.model(constants.MODELS.publisher_types, require('../../../models/masters/publisher_types.model'));
        const pubTypeObj = await pubTypeMasterModel.findOne({ _id: publisherType, status: true }).lean();
        if (!pubTypeObj) {
            return responseManager.badrequest({ message: 'Selected Publisher Type does not exist or is inactive' }, res);
        }

        publicationName = publicationName ? publicationName.trim() : '';
        if (!publicationName || publicationName.length < 2) {
            return responseManager.badrequest({ message: 'Publication Name is required' }, res);
        }
        if (!organizationType || !mongoose.Types.ObjectId.isValid(organizationType)) {
            return responseManager.badrequest({ message: 'Valid Organization Type selection is required' }, res);
        }
        const orgTypeMasterModel = primary.model(constants.MODELS.organization_types, require('../../../models/masters/organization_types.model'));
        const orgTypeObj = await orgTypeMasterModel.findOne({ _id: organizationType, status: true }).lean();
        if (!orgTypeObj) {
            return responseManager.badrequest({ message: 'Selected Organization Type does not exist or is inactive' }, res);
        }

        let logoKey = '';
        if (req.file) {
            if (!req.file.mimetype || !allowedContentTypes.imagearray.includes(req.file.mimetype)) {
                return responseManager.badrequest({ message: 'Invalid logo file type. Only images are allowed.' }, res);
            }
            const uploadResult = await LocalUploader.saveFile(req.file, req.file.mimetype, 'publisher_logo');
            logoKey = uploadResult.data.Key;
        }

        address = address ? address.trim() : '';
        pincode = pincode ? pincode.trim() : '';
        if (!address) return responseManager.badrequest({ message: 'Address is required' }, res);
        if (!pincode) return responseManager.badrequest({ message: 'Pincode is required' }, res);

        const langIds = parseArray(languages).filter(id => mongoose.Types.ObjectId.isValid(id));
        const catIds = parseArray(newsCategories).filter(id => mongoose.Types.ObjectId.isValid(id));
        const covIds = parseArray(coverageTypes).filter(id => mongoose.Types.ObjectId.isValid(id));

        if (langIds.length === 0) return responseManager.badrequest({ message: 'At least one Language is required' }, res);
        if (catIds.length === 0) return responseManager.badrequest({ message: 'At least one News Category is required' }, res);
        if (covIds.length === 0) return responseManager.badrequest({ message: 'At least one Coverage Type is required' }, res);

        authorizedPersonName = authorizedPersonName ? authorizedPersonName.trim() : '';
        authorizedMobile = authorizedMobile ? authorizedMobile.trim() : '';
        authorizedEmail = authorizedEmail ? authorizedEmail.trim().toLowerCase() : '';

        if (!authorizedPersonName) return responseManager.badrequest({ message: 'Authorized Person Name is required' }, res);
        if (!designation || !mongoose.Types.ObjectId.isValid(designation)) return responseManager.badrequest({ message: 'Valid Designation selection is required' }, res);
        if (!authorizedMobile) return responseManager.badrequest({ message: 'Authorized Person Mobile is required' }, res);
        if (!authorizedEmail || !isValidEmail(authorizedEmail)) return responseManager.badrequest({ message: 'Valid Authorized Person Email is required' }, res);

        const isTermsAccepted = termsAccepted === true || termsAccepted === 'true';
        const isPrivacyAccepted = privacyPolicyAccepted === true || privacyPolicyAccepted === 'true';
        const isInfoConfirmed = informationConfirmed === true || informationConfirmed === 'true';

        if (!isTermsAccepted || !isPrivacyAccepted || !isInfoConfirmed) {
            return responseManager.badrequest({ message: 'You must accept the Terms, Privacy Policy, and confirm information to register' }, res);
        }

        const encryptedPassword = await helper.passwordEncryptor(password);

        const publisherObj = {
            fullName,
            email,
            mobileNumber,
            password: encryptedPassword,

            publisherType: new mongoose.Types.ObjectId(publisherType),
            organizationName: organizationName ? organizationName.trim() : '',
            publicationName,
            organizationType: new mongoose.Types.ObjectId(organizationType),
            publisherLogo: logoKey,
            aboutPublisher: aboutPublisher ? aboutPublisher.trim() : '',
            websiteUrl: websiteUrl ? websiteUrl.trim() : '',
            establishedYear: establishedYear ? parseInt(establishedYear) : null,

            officialEmail: officialEmail ? officialEmail.trim().toLowerCase() : '',
            officialMobile: officialMobile ? officialMobile.trim() : '',
            whatsappNumber: whatsappNumber ? whatsappNumber.trim() : '',
            alternativeContactNumber: alternativeContactNumber ? alternativeContactNumber.trim() : '',

            country: country ? country.trim() : '',
            state: state ? state.trim() : '',
            district: district ? district.trim() : '',
            city: city ? city.trim() : '',
            area: area ? area.trim() : '',
            address,
            pincode,

            languages: langIds.map(id => new mongoose.Types.ObjectId(id)),
            newsCategories: catIds.map(id => new mongoose.Types.ObjectId(id)),
            coverageTypes: covIds.map(id => new mongoose.Types.ObjectId(id)),

            authorizedPersonName,
            designation: new mongoose.Types.ObjectId(designation),
            authorizedMobile,
            authorizedEmail,

            termsAccepted: true,
            privacyPolicyAccepted: true,
            informationConfirmed: true,

            // Self-registration is FORCED to PENDING by backend
            status: 'PENDING',
            rejectionReason: '',
            approvedBy: null,
            approvedAt: null,
            rejectedBy: null,
            rejectedAt: null,

            createdAtTimestamp: Date.now(),
            updatedAtTimestamp: Date.now()
        };

        const newPublisher = await PublisherModel.create(publisherObj);
        const result = newPublisher.toObject();
        delete result.password;

        return responseManager.onSuccess('Publisher self-registration submitted successfully! Application status is PENDING admin review.', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
