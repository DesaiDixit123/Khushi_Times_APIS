const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const packageModel = require('../../../models/package/packages.model');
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

exports.save = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let {
            id, packageName, shortDescription, description,
            durationType, durationValue, price, discount,
            newsPublishLimit, isUnlimited,
            epaperPublishLimit, isUnlimitedEpapers,
            features, status,
            isRecommended, isPopular, displayOrder
        } = req.body;

        packageName = packageName ? packageName.trim() : '';
        if (!packageName || packageName.length < 2 || packageName.length > 100) {
            return responseManager.badrequest({ message: 'Package Name is required (2 to 100 characters)' }, res);
        }

        if (!durationType || !['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(durationType.toUpperCase())) {
            return responseManager.badrequest({ message: 'Valid durationType (DAILY, WEEKLY, MONTHLY, YEARLY) is required' }, res);
        }

        const durVal = parseInt(durationValue);
        if (isNaN(durVal) || durVal < 1) {
            return responseManager.badrequest({ message: 'durationValue must be a positive integer greater than 0' }, res);
        }

        const numPrice = parseFloat(price);
        if (isNaN(numPrice) || numPrice < 0) {
            return responseManager.badrequest({ message: 'price must be a non-negative number' }, res);
        }

        let numDiscount = parseFloat(discount) || 0;
        if (isNaN(numDiscount) || numDiscount < 0 || numDiscount > 100) {
            return responseManager.badrequest({ message: 'discount must be between 0 and 100' }, res);
        }

        const calculatedFinalPrice = Math.max(0, numPrice - (numPrice * numDiscount / 100));

        const unlimited = isUnlimited === true || isUnlimited === 'true';
        let limitVal = parseInt(newsPublishLimit) || 0;

        const unlimitedEp = isUnlimitedEpapers === true || isUnlimitedEpapers === 'true';
        let epaperVal = parseInt(epaperPublishLimit) || 0;

        const featureIds = parseArray(features).filter(fId => mongoose.Types.ObjectId.isValid(fId)).map(fId => new mongoose.Types.ObjectId(fId));

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PackageModel = primary.model(constants.MODELS.packages, packageModel);

        const dupQuery = {
            packageName: { $regex: new RegExp(`^${packageName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        };
        if (id && mongoose.Types.ObjectId.isValid(id)) {
            dupQuery._id = { $ne: new mongoose.Types.ObjectId(id) };
        }
        const existing = await PackageModel.findOne(dupQuery).lean();
        if (existing) {
            return responseManager.badrequest({ message: `Package with name '${packageName}' already exists!` }, res);
        }

        const adminId = new mongoose.Types.ObjectId(req.token.adminId);

        if (id && mongoose.Types.ObjectId.isValid(id)) {
            const existingPkg = await PackageModel.findById(id).lean();
            if (!existingPkg) return responseManager.badrequest({ message: 'Package record not found' }, res);

            const updateObj = {
                packageName,
                shortDescription: shortDescription ? shortDescription.trim() : '',
                description: description ? description.trim() : '',
                durationType: durationType.toUpperCase(),
                durationValue: durVal,
                price: numPrice,
                discount: numDiscount,
                finalPrice: calculatedFinalPrice,
                newsPublishLimit: unlimited ? 0 : limitVal,
                isUnlimited: unlimited,
                epaperPublishLimit: unlimitedEp ? 0 : epaperVal,
                isUnlimitedEpapers: unlimitedEp,
                features: featureIds,
                status: status && ['ACTIVE', 'INACTIVE'].includes(status.toUpperCase()) ? status.toUpperCase() : existingPkg.status,
                isRecommended: isRecommended === true || isRecommended === 'true',
                isPopular: isPopular === true || isPopular === 'true',
                displayOrder: parseInt(displayOrder) || 0,
                updatedAtTimestamp: Date.now(),
                updatedBy: adminId
            };

            const updated = await PackageModel.findByIdAndUpdate(id, updateObj, { new: true }).lean();
            return responseManager.onSuccess('Package updated successfully', updated, res);
        } else {
            const createObj = {
                packageName,
                shortDescription: shortDescription ? shortDescription.trim() : '',
                description: description ? description.trim() : '',
                durationType: durationType.toUpperCase(),
                durationValue: durVal,
                price: numPrice,
                discount: numDiscount,
                finalPrice: calculatedFinalPrice,
                newsPublishLimit: unlimited ? 0 : limitVal,
                isUnlimited: unlimited,
                epaperPublishLimit: unlimitedEp ? 0 : epaperVal,
                isUnlimitedEpapers: unlimitedEp,
                features: featureIds,
                status: status && ['ACTIVE', 'INACTIVE'].includes(status.toUpperCase()) ? status.toUpperCase() : 'ACTIVE',
                isRecommended: isRecommended === true || isRecommended === 'true',
                isPopular: isPopular === true || isPopular === 'true',
                displayOrder: parseInt(displayOrder) || 0,
                createdAtTimestamp: Date.now(),
                updatedAtTimestamp: Date.now(),
                createdBy: adminId,
                updatedBy: adminId
            };

            const created = await PackageModel.create(createObj);
            return responseManager.onSuccess('Package created successfully', created, res);
        }
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
