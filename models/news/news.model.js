const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const contentBlockSchema = new mongoose.Schema({
    type: { type: String, enum: ['TEXT', 'IMAGE', 'VIDEO'], required: true },
    content: { type: String, default: '' },
    mediaUrl: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },
    caption: { type: String, default: '' },
    order: { type: Number, default: 0 }
}, { _id: false });

const schema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    shortDescription: { type: String, default: '', trim: true },
    contentBlocks: [contentBlockSchema],
    coverImage: { type: String, default: '' },

    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'news_categories', required: true },
    languageId: { type: mongoose.Schema.Types.ObjectId, ref: 'languages', required: true },
    publisherId: { type: mongoose.Schema.Types.ObjectId, ref: 'publishers', required: true },

    location: {
        country: { type: String, default: '' },
        state: { type: String, default: '' },
        district: { type: String, default: '' },
        city: { type: String, default: '' },
        area: { type: String, default: '' },
        address: { type: String, default: '' },
        latitude: { type: Number, default: null },
        longitude: { type: Number, default: null }
    },

    tags: [{ type: String, trim: true }],

    seo: {
        title: { type: String, default: '' },
        description: { type: String, default: '' },
        keywords: { type: String, default: '' },
        slug: { type: String, default: '', index: true }
    },

    publishType: { type: String, enum: ['PUBLISH_NOW', 'SCHEDULE'], default: 'PUBLISH_NOW' },
    scheduledAt: { type: Date, default: null },

    status: {
        type: String,
        enum: ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'SCHEDULED'],
        default: 'DRAFT'
    },

    rejectionReason: { type: String, default: '' },
    rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'admins', default: null },
    rejectedAt: { type: Date, default: null },

    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'admins', default: null },
    approvedAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },

    // Atomic Engagement Counters
    readCount: { type: Number, default: 0 },
    likeCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    shareCount: { type: Number, default: 0 },
    saveCount: { type: Number, default: 0 },

    createdAtTimestamp: { type: Number, default: Date.now },
    updatedAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

schema.plugin(mongoosePaginate);
module.exports = schema;
