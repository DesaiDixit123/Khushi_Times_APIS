const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const schema = new mongoose.Schema({
    packageName: {
        type: String,
        required: true,
        trim: true
    },
    shortDescription: {
        type: String,
        default: "",
        trim: true
    },
    description: {
        type: String,
        default: "",
        trim: true
    },

    durationType: {
        type: String,
        enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'],
        required: true
    },
    durationValue: {
        type: Number,
        required: true,
        min: 1
    },

    price: {
        type: Number,
        required: true,
        min: 0
    },
    discount: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    finalPrice: {
        type: Number,
        required: true,
        min: 0
    },

    newsPublishLimit: {
        type: Number,
        default: 0
    },
    isUnlimited: {
        type: Boolean,
        default: false
    },

    epaperPublishLimit: {
        type: Number,
        default: 0
    },
    isUnlimitedEpapers: {
        type: Boolean,
        default: false
    },

    features: [{
        type: mongoose.Types.ObjectId
    }],

    status: {
        type: String,
        enum: ['ACTIVE', 'INACTIVE'],
        default: 'ACTIVE'
    },

    isRecommended: {
        type: Boolean,
        default: false
    },
    isPopular: {
        type: Boolean,
        default: false
    },
    displayOrder: {
        type: Number,
        default: 0
    },

    createdAtTimestamp: {
        type: Number,
        default: () => Date.now()
    },
    updatedAtTimestamp: {
        type: Number,
        default: () => Date.now()
    },
    createdBy: {
        type: mongoose.Types.ObjectId,
        default: null
    },
    updatedBy: {
        type: mongoose.Types.ObjectId,
        default: null
    }
}, { timestamps: true, strict: true, autoIndex: true });

schema.plugin(mongoosePaginate);
module.exports = schema;
