const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');
const epaperPurchasesModel = require('../../../models/epaper/epaper_purchases.model');
const epaperDownloadsModel = require('../../../models/epaper/epaper_downloads.model');
const LocalUploader = require('../../../utilities/localUploader');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

exports.download = async (req, res) => {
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
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);
        const PurchaseModel = primary.model(constants.MODELS.epaper_purchases, epaperPurchasesModel);
        const DownloadModel = primary.model(constants.MODELS.epaper_downloads, epaperDownloadsModel);

        const epaper = await EPaperModel.findOne({ _id: epaperId, status: 'PUBLISHED' }).lean();
        if (!epaper) return responseManager.badrequest({ message: 'Published E-Paper not found' }, res);

        // Security Check: If paid E-Paper, enforce server-side verified purchase check
        if (epaper.isPaid && epaper.price > 0) {
            const purchase = await PurchaseModel.findOne({ userId, epaperId: epaper._id, paymentStatus: 'SUCCESS' }).lean();
            if (!purchase) {
                return responseManager.badrequest({ message: 'Payment Required. You have not purchased this E-Paper.' }, res);
            }
        }

        // Record Download Audit Event
        try {
            await DownloadModel.create({
                userId: userId,
                epaperId: epaper._id,
                ipAddress: req.ip || '',
                userAgent: req.headers['user-agent'] || '',
                downloadedAt: new Date(),
                createdAtTimestamp: Date.now()
            });
        } catch (e) {
            // Ignore audit log error
        }

        // Atomically increment download count by 1
        await EPaperModel.findByIdAndUpdate(epaper._id, { $inc: { downloadCount: 1 } });

        // Resolve absolute PDF path
        const uploadDir = LocalUploader.getResolvedDir();
        const absolutePdfPath = path.join(uploadDir, epaper.pdfKey || path.basename(epaper.pdfUrl));

        if (fs.existsSync(absolutePdfPath)) {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${path.basename(absolutePdfPath)}"`);
            return res.sendFile(absolutePdfPath);
        } else {
            // Return secure signed/download URL payload if file piping is consumed via frontend API handler
            return responseManager.onSuccess('E-Paper download authorization granted', {
                epaperId: epaper._id,
                title: epaper.title,
                downloadUrl: epaper.pdfUrl,
                publicationDateStr: epaper.publicationDateStr
            }, res);
        }
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
