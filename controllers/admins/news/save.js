const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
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
            id, title, shortDescription, content, contentBlocks, coverImage,
            categoryId, languageId, country, state, district, city, area, address,
            tags, seoTitle, seoDescription, seoKeywords, status, isBreaking, isFeatured
        } = req.body;

        title = title ? title.trim() : '';
        if (!title || title.length < 5 || title.length > 300) {
            return responseManager.badrequest({ message: 'News Title is required (5 to 300 characters)' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const rawBlocks = parseArray(contentBlocks);
        let formattedBlocks = [];
        if (rawBlocks.length > 0) {
            for (let i = 0; i < rawBlocks.length; i++) {
                const block = rawBlocks[i];
                if (block && ['TEXT', 'IMAGE', 'VIDEO'].includes(block.type)) {
                    formattedBlocks.push({
                        type: block.type,
                        content: block.content ? block.content.trim() : '',
                        mediaUrl: block.mediaUrl ? block.mediaUrl.trim() : '',
                        thumbnailUrl: block.thumbnailUrl ? block.thumbnailUrl.trim() : '',
                        caption: block.caption ? block.caption.trim() : '',
                        order: parseInt(block.order) || (i + 1)
                    });
                }
            }
        } else if (content && content.trim()) {
            formattedBlocks.push({
                type: 'TEXT',
                content: content.trim(),
                order: 1
            });
        }

        const tagList = parseArray(tags);
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

        const updateData = {
            title,
            shortDescription: shortDescription ? shortDescription.trim() : '',
            contentBlocks: formattedBlocks,
            coverImage: coverImage || '',
            tags: tagList,
            seo: {
                title: seoTitle || title,
                description: seoDescription || shortDescription || title,
                keywords: parseArray(seoKeywords),
                slug
            },
            isBreaking: isBreaking === true || isBreaking === 'true',
            isFeatured: isFeatured === true || isFeatured === 'true',
            updatedAtTimestamp: Date.now()
        };

        if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
            updateData.categoryId = new mongoose.Types.ObjectId(categoryId);
        }
        if (languageId && mongoose.Types.ObjectId.isValid(languageId)) {
            updateData.languageId = new mongoose.Types.ObjectId(languageId);
        }
        if (country || state || district || city || area || address) {
            updateData.location = {
                country: country || 'India',
                state: state || 'Gujarat',
                district: district || '',
                city: city || '',
                area: area || '',
                address: address || ''
            };
        }
        if (status && ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'SCHEDULED'].includes(status.toUpperCase())) {
            updateData.status = status.toUpperCase();
        }

        if (id && mongoose.Types.ObjectId.isValid(id)) {
            const updated = await NewsModel.findByIdAndUpdate(id, updateData, { new: true }).lean();
            if (!updated) return responseManager.badrequest({ message: 'News record not found' }, res);
            return responseManager.onSuccess('News updated successfully by admin', updated, res);
        } else {
            updateData.createdAtTimestamp = Date.now();
            updateData.status = status ? status.toUpperCase() : 'PUBLISHED';
            updateData.readCount = 0;
            updateData.likeCount = 0;
            updateData.shareCount = 0;
            updateData.commentCount = 0;
            const created = await NewsModel.create(updateData);
            return responseManager.onSuccess('News created successfully by admin', created, res);
        }
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
