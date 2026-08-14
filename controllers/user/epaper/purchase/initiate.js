const mongoConnection = require('../../../../utilities/connections');
const responseManager = require('../../../../utilities/response.manager');
const constants = require('../../../../utilities/constants');
const epapersModel = require('../../../../models/epaper/epapers.model');
const epaperPurchasesModel = require('../../../../models/epaper/epaper_purchases.model');
const userModel = require('../../../../models/user/users.model');
const mongoose = require('mongoose');
const Razorpay = require('razorpay');

function getRazorpayInstance() {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (key_id && key_secret) return new Razorpay({ key_id, key_secret });
    return null;
}

exports.initiate = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.userId) {
            return responseManager.unauthorisedRequest(res);
        }

        const userId = new mongoose.Types.ObjectId(req.token.userId);
        const { epaperId } = req.body;

        if (!epaperId || !mongoose.Types.ObjectId.isValid(epaperId)) {
            return responseManager.badrequest({ message: 'Valid epaperId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const UserModel = primary.model(constants.MODELS.users, userModel);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);
        const PurchaseModel = primary.model(constants.MODELS.epaper_purchases, epaperPurchasesModel);

        const user = await UserModel.findById(userId).select('status').lean();
        if (!user || user.status === false) return responseManager.unauthorisedRequest(res);

        const epaper = await EPaperModel.findOne({ _id: epaperId, status: 'PUBLISHED' }).lean();
        if (!epaper) return responseManager.badrequest({ message: 'E-Paper not found or unavailable' }, res);

        if (!epaper.isPaid || epaper.price <= 0) {
            return responseManager.badrequest({ message: 'This E-Paper is FREE. No purchase required!' }, res);
        }

        // Check if user already purchased
        const existingSuccess = await PurchaseModel.findOne({ userId, epaperId: epaper._id, paymentStatus: 'SUCCESS' }).lean();
        if (existingSuccess) {
            return responseManager.badrequest({ message: 'You have already purchased this E-Paper!' }, res);
        }

        const actualPrice = epaper.price;
        const amountInPaise = Math.round(actualPrice * 100);

        let razorpayOrderId = '';
        const rzp = getRazorpayInstance();

        if (rzp && amountInPaise > 0) {
            try {
                const rzpOrder = await rzp.orders.create({
                    amount: amountInPaise,
                    currency: 'INR',
                    receipt: `ep_rcpt_${Date.now()}_${userId.toString().substring(0, 6)}`,
                    notes: { userId: userId.toString(), epaperId: epaperId.toString(), title: epaper.title }
                });
                razorpayOrderId = rzpOrder.id;
            } catch (rzpErr) {
                return responseManager.badrequest({ message: `Razorpay order creation failed: ${rzpErr.message}` }, res);
            }
        } else {
            razorpayOrderId = `ep_sim_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
        }

        const purchaseObj = {
            userId,
            epaperId: epaper._id,
            amount: actualPrice,
            razorpayOrderId: razorpayOrderId,
            razorpayPaymentId: '',
            razorpaySignature: '',
            paymentStatus: 'PENDING',
            purchasedAt: new Date(),
            createdAtTimestamp: Date.now(),
            updatedAtTimestamp: Date.now()
        };

        const newPurchase = await PurchaseModel.create(purchaseObj);

        return responseManager.onSuccess('E-Paper purchase initiated successfully', {
            purchaseId: newPurchase._id,
            epaperId: epaper._id,
            razorpayOrderId: razorpayOrderId,
            amount: actualPrice,
            amountInPaise: amountInPaise,
            currency: 'INR',
            keyId: process.env.RAZORPAY_KEY_ID || 'simulated_key',
            title: epaper.title
        }, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
