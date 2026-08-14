const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const schema = new mongoose.Schema({
    publisherId: {
        type: mongoose.Types.ObjectId,
        required: true,
        ref: 'publishers'
    },
    packageId: {
        type: mongoose.Types.ObjectId,
        required: true,
        ref: 'packages'
    },

    // Snapshot of Package Details at the time of purchase
    packageName: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    discount: {
        type: Number,
        default: 0
    },
    finalPrice: {
        type: Number,
        required: true
    },
    durationType: {
        type: String,
        enum: ['WEEKLY', 'MONTHLY', 'YEARLY'],
        required: true
    },
    durationValue: {
        type: Number,
        required: true
    },
    newsPublishLimit: {
        type: Number,
        default: 0
    },
    isUnlimited: {
        type: Boolean,
        default: false
    },
    featuresSnapshot: [{
        type: Object
    }],

    // Payment Gateway (Razorpay) Details
    razorpayOrderId: {
        type: String,
        required: true
    },
    razorpayPaymentId: {
        type: String,
        default: ""
    },
    razorpaySignature: {
        type: String,
        default: ""
    },
    paymentStatus: {
        type: String,
        enum: ['PENDING', 'SUCCESS', 'FAILED'],
        default: 'PENDING'
    },
    paymentAmount: {
        type: Number,
        required: true
    },

    // Package Activation & Usage State
    packageStatus: {
        type: String,
        enum: ['PENDING', 'ACTIVE', 'EXHAUSTED', 'EXPIRED'],
        default: 'PENDING'
    },
    startDate: {
        type: Date,
        default: null
    },
    endDate: {
        type: Date,
        default: null
    },
    usedNewsCount: {
        type: Number,
        default: 0
    },
    remainingNewsCount: {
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
    }
}, { timestamps: true, strict: true, autoIndex: true });

schema.plugin(mongoosePaginate);
module.exports = schema;
