const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const epapersModel = require('../../../../models/epaper/epapers.model');
const epaperPurchasesModel = require('../../../../models/epaper/epaper_purchases.model');
const mongoose = require('mongoose');
const crypto = require('crypto');

exports.verify = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        const userId = new mongoose.Types.ObjectId(req.token.userId);
        const { purchaseId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

        if (!purchaseId || !mongoose.Types.ObjectId.isValid(purchaseId)) {
            return responseManager.badrequest({ message: 'Valid purchaseId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);
        const PurchaseModel = primary.model(constants.MODELS.epaper_purchases, epaperPurchasesModel);

        const purchase = await PurchaseModel.findOne({ _id: purchaseId, userId }).lean();
        if (!purchase) return responseManager.badrequest({ message: 'Purchase record not found' }, res);

        if (purchase.paymentStatus === 'SUCCESS') {
            return responseManager.onSuccess('Payment verified successfully. E-Paper access unlocked!', purchase, res);
        }

        let isSignatureValid = false;
        const key_secret = process.env.RAZORPAY_KEY_SECRET;

        if (key_secret && razorpayOrderId && razorpayPaymentId && razorpaySignature) {
            const body = razorpayOrderId + "|" + razorpayPaymentId;
            const expectedSignature = crypto.createHmac('sha256', key_secret).update(body.toString()).digest('hex');
            if (expectedSignature === razorpaySignature) isSignatureValid = true;
        } else {
            // Simulated development verification
            if (razorpayPaymentId && razorpayPaymentId.length > 3) isSignatureValid = true;
        }

        if (!isSignatureValid) {
            await PurchaseModel.findByIdAndUpdate(purchaseId, {
                paymentStatus: 'FAILED',
                updatedAtTimestamp: Date.now()
            });
            return responseManager.badrequest({ message: 'Razorpay payment signature verification failed!' }, res);
        }

        // Idempotent update: Set paymentStatus = SUCCESS and atomically increment epaper.purchaseCount by 1
        const updatedPurchase = await PurchaseModel.findByIdAndUpdate(purchaseId, {
            razorpayPaymentId: razorpayPaymentId || 'pay_sim_' + Date.now(),
            razorpaySignature: razorpaySignature || 'sig_sim_' + Date.now(),
            paymentStatus: 'SUCCESS',
            purchasedAt: new Date(),
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        await EPaperModel.findByIdAndUpdate(purchase.epaperId, { $inc: { purchaseCount: 1 } });

        return responseManager.onSuccess('Payment verified successfully. E-Paper access unlocked!', updatedPurchase, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
