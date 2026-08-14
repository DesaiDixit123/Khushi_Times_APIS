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

// Admin Creates Publisher -> Status automatically APPROVED
exports.save = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let {
            publisherId, fullName, email, mobileNumber, password,
            publisherType, organizationName, publicationName, organizationType,
            aboutPublisher, websiteUrl, establishedYear,
            officialEmail, officialMobile, whatsappNumber, alternativeContactNumber,
            country, state, district, city, area, address, pincode,
            languages, newsCategories, coverageTypes,
            authorizedPersonName, designation, authorizedMobile, authorizedEmail
        } = req.body;

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const adminId = new mongoose.Types.ObjectId(req.token.adminId);

        if (publisherId && mongoose.Types.ObjectId.isValid(publisherId)) {
            // Update Existing Publisher
            const existing = await PublisherModel.findById(publisherId).lean();
            if (!existing) {
                return responseManager.badrequest({ message: 'Publisher record not found' }, res);
            }

            const updateObj = { updatedAtTimestamp: Date.now() };

            if (fullName) updateObj.fullName = fullName.trim();
            if (publicationName) updateObj.publicationName = publicationName.trim();
            if (organizationName !== undefined) updateObj.organizationName = organizationName.trim();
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

            const updated = await PublisherModel.findByIdAndUpdate(publisherId, updateObj, { new: true }).lean();
            delete updated.password;
            return responseManager.onSuccess('Publisher record updated successfully by Admin', updated, res);
        } else {
            // Create New Publisher directly APPROVED by Admin
            fullName = fullName ? fullName.trim() : '';
            email = email ? email.trim().toLowerCase() : '';
            mobileNumber = mobileNumber ? mobileNumber.trim().replace(/\s+/g, '') : '';
            password = password ? password.trim() : 'Publisher@123';

            if (!fullName || fullName.length < 2) return responseManager.badrequest({ message: 'Full Name is required' }, res);
            if (!email || !isValidEmail(email)) return responseManager.badrequest({ message: 'Valid Email is required' }, res);
            if (!mobileNumber || mobileNumber.length < 7) return responseManager.badrequest({ message: 'Valid Mobile Number is required' }, res);

            const dup = await PublisherModel.findOne({ $or: [{ email }, { mobileNumber }] }).lean();
            if (dup) return responseManager.badrequest({ message: 'Publisher with this email or mobile already exists' }, res);

            publicationName = publicationName ? publicationName.trim() : '';
            if (!publicationName) return responseManager.badrequest({ message: 'Publication Name is required' }, res);
            if (!publisherType || !mongoose.Types.ObjectId.isValid(publisherType)) return responseManager.badrequest({ message: 'Valid Publisher Type selection is required' }, res);
            if (!organizationType || !mongoose.Types.ObjectId.isValid(organizationType)) return responseManager.badrequest({ message: 'Valid Organization Type selection is required' }, res);
            if (!address) return responseManager.badrequest({ message: 'Address is required' }, res);
            if (!pincode) return responseManager.badrequest({ message: 'Pincode is required' }, res);
            if (!authorizedPersonName) return responseManager.badrequest({ message: 'Authorized Person Name is required' }, res);
            if (!designation || !mongoose.Types.ObjectId.isValid(designation)) return responseManager.badrequest({ message: 'Valid Designation selection is required' }, res);
            if (!authorizedMobile) return responseManager.badrequest({ message: 'Authorized Person Mobile is required' }, res);
            if (!authorizedEmail || !isValidEmail(authorizedEmail)) return responseManager.badrequest({ message: 'Valid Authorized Person Email is required' }, res);

            const langIds = parseArray(languages).filter(id => mongoose.Types.ObjectId.isValid(id));
            const catIds = parseArray(newsCategories).filter(id => mongoose.Types.ObjectId.isValid(id));
            const covIds = parseArray(coverageTypes).filter(id => mongoose.Types.ObjectId.isValid(id));

            let logoKey = '';
            if (req.file && allowedContentTypes.imagearray.includes(req.file.mimetype)) {
                const uploadResult = await LocalUploader.saveFile(req.file, req.file.mimetype, 'publisher_logo');
                logoKey = uploadResult.data.Key;
            }

            const encryptedPassword = await helper.passwordEncryptor(password);

            const createObj = {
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

                // Admin created publisher is automatically APPROVED by backend
                status: 'APPROVED',
                rejectionReason: '',
                approvedBy: adminId,
                approvedAt: new Date(),
                rejectedBy: null,
                rejectedAt: null,

                createdAtTimestamp: Date.now(),
                updatedAtTimestamp: Date.now()
            };

            const created = await PublisherModel.create(createObj);
            const result = created.toObject();
            delete result.password;

            return responseManager.onSuccess('Publisher created and APPROVED directly by Admin successfully!', result, res);
        }
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
