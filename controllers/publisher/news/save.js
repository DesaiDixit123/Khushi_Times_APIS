const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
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
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const publisherId = new mongoose.Types.ObjectId(req.token.publisherId);
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const pub = await PublisherModel.findById(publisherId).select('status').lean();
        if (!pub || pub.status !== 'APPROVED') {
            return responseManager.badrequest({ message: 'Access denied. Only APPROVED publishers can create or edit news.' }, res);
        }

        let {
            id, title, shortDescription, contentBlocks, coverImage,
            categoryId, languageId, country, state, district, city, area, address, latitude, longitude,
            tags, seoTitle, seoDescription, seoKeywords, publishType, scheduledAt, submitForReview
        } = req.body;

        title = title ? title.trim() : '';
        if (!title || title.length < 5 || title.length > 300) {
            return responseManager.badrequest({ message: 'News Title is required (5 to 300 characters)' }, res);
        }

        if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
            return responseManager.badrequest({ message: 'Valid News Category selection is required' }, res);
        }
        if (!languageId || !mongoose.Types.ObjectId.isValid(languageId)) {
            return responseManager.badrequest({ message: 'Valid Language selection is required' }, res);
        }

        const CategoryModel = primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model'));
        const LanguageModel = primary.model(constants.MODELS.languages, require('../../../models/masters/languages.model'));

        const categoryObj = await CategoryModel.findOne({ _id: categoryId, status: true }).lean();
        if (!categoryObj) return responseManager.badrequest({ message: 'Selected Category does not exist or is inactive' }, res);

        const languageObj = await LanguageModel.findOne({ _id: languageId, status: true }).lean();
        if (!languageObj) return responseManager.badrequest({ message: 'Selected Language does not exist or is inactive' }, res);

        const rawBlocks = parseArray(contentBlocks);
        const formattedBlocks = [];
        for (let i = 0; i < rawBlocks.length; i++) {
            const block = rawBlocks[i];
            if (!block || !['TEXT', 'IMAGE', 'VIDEO'].includes(block.type)) {
                return responseManager.badrequest({ message: `Content block #${i + 1} has an invalid type` }, res);
            }
            formattedBlocks.push({
                type: block.type,
                content: block.content ? block.content.trim() : '',
                mediaUrl: block.mediaUrl ? block.mediaUrl.trim() : '',
                thumbnailUrl: block.thumbnailUrl ? block.thumbnailUrl.trim() : '',
                caption: block.caption ? block.caption.trim() : '',
                order: parseInt(block.order) || (i + 1)
            });
        }

        const pType = publishType && ['PUBLISH_NOW', 'SCHEDULE'].includes(publishType.toUpperCase()) ? publishType.toUpperCase() : 'PUBLISH_NOW';
        let schedDate = null;
        if (pType === 'SCHEDULE') {
            if (!scheduledAt) return responseManager.badrequest({ message: 'scheduledAt date is required when publishType is SCHEDULE' }, res);
            schedDate = new Date(scheduledAt);
            if (isNaN(schedDate.getTime()) || schedDate < new Date()) {
                return responseManager.badrequest({ message: 'scheduledAt must be a valid future date/time' }, res);
            }
        }

        const isSubmit = submitForReview === true || submitForReview === 'true';
        const targetStatus = isSubmit ? 'PENDING_REVIEW' : 'DRAFT';

        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        if (id && mongoose.Types.ObjectId.isValid(id)) {
            const existingNews = await NewsModel.findOne({ _id: id, publisherId }).lean();
            if (!existingNews) {
                return responseManager.badrequest({ message: 'News record not found or access denied' }, res);
            }

            if (!['DRAFT', 'REJECTED'].includes(existingNews.status)) {
                return responseManager.badrequest({ message: `Cannot edit news with status '${existingNews.status}'. Only DRAFT or REJECTED news can be edited.` }, res);
            }

            const updateObj = {
                title,
                shortDescription: shortDescription ? shortDescription.trim() : '',
                contentBlocks: formattedBlocks,
                coverImage: coverImage ? coverImage.trim() : existingNews.coverImage,
                categoryId: new mongoose.Types.ObjectId(categoryId),
                languageId: new mongoose.Types.ObjectId(languageId),
                location: {
                    country: country ? country.trim() : '',
                    state: state ? state.trim() : '',
                    district: district ? district.trim() : '',
                    city: city ? city.trim() : '',
                    area: area ? area.trim() : '',
                    address: address ? address.trim() : '',
                    latitude: latitude ? parseFloat(latitude) : null,
                    longitude: longitude ? parseFloat(longitude) : null
                },
                tags: parseArray(tags).map(t => String(t).trim()).filter(Boolean),
                seo: {
                    title: seoTitle ? seoTitle.trim() : title,
                    description: seoDescription ? seoDescription.trim() : (shortDescription ? shortDescription.trim() : ''),
                    keywords: seoKeywords ? seoKeywords.trim() : '',
                    slug: slug
                },
                publishType: pType,
                scheduledAt: schedDate,
                status: targetStatus,
                updatedAtTimestamp: Date.now()
            };

            if (isSubmit && existingNews.status === 'REJECTED') {
                updateObj.rejectionReason = '';
            }

            const updated = await NewsModel.findByIdAndUpdate(id, updateObj, { new: true }).lean();
            return responseManager.onSuccess(isSubmit ? 'News submitted successfully for Admin review!' : 'News draft saved successfully', updated, res);
        } else {
            // Check Active Subscription and Quota Limit
            const PurchaseModel = primary.model(constants.MODELS.package_purchases, require('../../../models/package/package_purchases.model'));
            const activePurchase = await PurchaseModel.findOne({
                publisherId: publisherId,
                paymentStatus: 'SUCCESS',
                packageStatus: 'ACTIVE'
            }).lean();

            if (!activePurchase) {
                return responseManager.badrequest({ message: 'No active subscription package found. Please purchase or renew a package to publish articles.' }, res);
            }

            if (activePurchase.endDate && new Date() > new Date(activePurchase.endDate)) {
                await PurchaseModel.findByIdAndUpdate(activePurchase._id, { packageStatus: 'EXPIRED', updatedAtTimestamp: Date.now() });
                return responseManager.badrequest({ message: 'Your subscription package has expired. Please renew your package to publish more articles.' }, res);
            }

            const startTimestamp = activePurchase.createdAtTimestamp || (activePurchase.startDate ? new Date(activePurchase.startDate).getTime() : 0);
            const currentNewsCount = await NewsModel.countDocuments({
                publisherId: publisherId,
                createdAtTimestamp: { $gte: startTimestamp }
            });

            if (!activePurchase.isUnlimited && currentNewsCount >= (activePurchase.newsPublishLimit || 0)) {
                await PurchaseModel.findByIdAndUpdate(activePurchase._id, { packageStatus: 'EXHAUSTED', updatedAtTimestamp: Date.now() });
                return responseManager.badrequest({ message: 'You have exhausted your article publishing limit for this package. Please upgrade your package to publish more articles.' }, res);
            }

            const createObj = {
                title,
                shortDescription: shortDescription ? shortDescription.trim() : '',
                contentBlocks: formattedBlocks,
                coverImage: coverImage ? coverImage.trim() : '',
                categoryId: new mongoose.Types.ObjectId(categoryId),
                languageId: new mongoose.Types.ObjectId(languageId),
                publisherId: publisherId,
                location: {
                    country: country ? country.trim() : '',
                    state: state ? state.trim() : '',
                    district: district ? district.trim() : '',
                    city: city ? city.trim() : '',
                    area: area ? area.trim() : '',
                    address: address ? address.trim() : '',
                    latitude: latitude ? parseFloat(latitude) : null,
                    longitude: longitude ? parseFloat(longitude) : null
                },
                tags: parseArray(tags).map(t => String(t).trim()).filter(Boolean),
                seo: {
                    title: seoTitle ? seoTitle.trim() : title,
                    description: seoDescription ? seoDescription.trim() : (shortDescription ? shortDescription.trim() : ''),
                    keywords: seoKeywords ? seoKeywords.trim() : '',
                    slug: slug
                },
                publishType: pType,
                scheduledAt: schedDate,
                status: targetStatus,

                readCount: 0,
                likeCount: 0,
                commentCount: 0,
                shareCount: 0,
                saveCount: 0,

                createdAtTimestamp: Date.now(),
                updatedAtTimestamp: Date.now()
            };

            const created = await NewsModel.create(createObj);
            return responseManager.onSuccess(isSubmit ? 'News submitted successfully for Admin review!' : 'News draft created successfully', created, res);
        }
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
