const mongoConnection = require('./connections');
const constants = require('./constants');
const LocalUploader = require('./localUploader');
const newsModel = require('../models/news/news.model');
const epapersModel = require('../models/epaper/epapers.model');
const publisherModel = require('../models/publisher/publishers.model');
const puppeteer = require('puppeteer');
const moment = require('moment');

function buildEPaperHtml(targetDateStr, edition, newsList) {
    const formattedDate = moment(targetDateStr).format('DD MMMM YYYY, dddd');

    let articlesHtml = '';
    newsList.forEach((news, idx) => {
        const categoryName = news.categoryId && news.categoryId.name ? news.categoryId.name : 'General';
        const publisherName = news.publisherId && news.publisherId.publicationName ? news.publisherId.publicationName : (news.publisherId ? news.publisherId.fullName : 'Khushi Times');
        const pubTime = news.publishedAt ? moment(news.publishedAt).format('hh:mm A') : '';

        let blocksHtml = '';
        if (news.contentBlocks && news.contentBlocks.length > 0) {
            news.contentBlocks.sort((a, b) => (a.order || 0) - (b.order || 0)).forEach(block => {
                if (block.type === 'TEXT' && block.content) {
                    blocksHtml += `<p class="article-text">${block.content.replace(/\n/g, '<br/>')}</p>`;
                } else if (block.type === 'IMAGE' && block.mediaUrl) {
                    blocksHtml += `<div class="article-img-container"><img class="article-img" src="${block.mediaUrl}" /><div class="caption">${block.caption || ''}</div></div>`;
                } else if (block.type === 'VIDEO') {
                    blocksHtml += `<div class="video-placeholder">🎥 Video Content: ${block.caption || 'Watch on Khushi Times App'}</div>`;
                }
            });
        } else if (news.shortDescription) {
            blocksHtml += `<p class="article-text">${news.shortDescription}</p>`;
        }

        articlesHtml += `
        <div class="article-card">
            <div class="article-header">
                <span class="category-badge">${categoryName}</span>
                <span class="pub-meta">Published by <strong>${publisherName}</strong> at ${pubTime}</span>
            </div>
            <h2 class="article-title">${idx + 1}. ${news.title}</h2>
            ${news.coverImage ? `<img class="cover-img" src="${news.coverImage}" />` : ''}
            <div class="article-body">
                ${blocksHtml}
            </div>
        </div>
        `;
    });

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8" />
        <title>Khushi Times E-Paper - ${formattedDate}</title>
        <style>
            @page { size: A4; margin: 15mm; }
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1a1a1a; margin: 0; padding: 0; background: #fff; }
            .header-banner { border-bottom: 3px double #111827; padding-bottom: 12px; margin-bottom: 20px; text-align: center; }
            .paper-title { font-size: 32px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; color: #1e3a8a; margin: 0; }
            .paper-subtitle { font-size: 13px; color: #6b7280; margin-top: 4px; font-weight: 600; text-transform: uppercase; }
            .header-meta { display: flex; justify-content: space-between; border-top: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb; padding: 6px 10px; font-size: 12px; font-weight: 700; color: #374151; margin-top: 10px; }
            .article-card { page-break-inside: avoid; border-bottom: 1px solid #e5e7eb; padding-bottom: 16px; margin-bottom: 20px; }
            .article-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
            .category-badge { background-color: #1d4ed8; color: #ffffff; font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; }
            .pub-meta { font-size: 11px; color: #6b7280; }
            .article-title { font-size: 20px; font-weight: 800; color: #111827; margin: 6px 0 10px 0; line-height: 1.3; }
            .cover-img { width: 100%; max-height: 280px; object-fit: cover; border-radius: 6px; margin-bottom: 10px; }
            .article-text { font-size: 13px; line-height: 1.6; color: #374151; text-align: justify; margin-bottom: 8px; }
            .article-img-container { text-align: center; margin: 10px 0; }
            .article-img { max-width: 90%; max-height: 220px; border-radius: 4px; }
            .caption { font-size: 10px; color: #6b7280; font-style: italic; margin-top: 4px; }
            .video-placeholder { background: #f3f4f6; border: 1px dashed #9ca3af; padding: 8px; border-radius: 4px; font-size: 11px; font-weight: 600; color: #4b5563; text-align: center; margin: 8px 0; }
            .footer-banner { text-align: center; border-top: 1px solid #e5e7eb; padding-top: 10px; font-size: 10px; color: #9ca3af; }
        </style>
    </head>
    <body>
        <div class="header-banner">
            <h1 class="paper-title">KHUSHI TIMES E-PAPER</h1>
            <div class="paper-subtitle">The Voice of Truth & Digital Excellence</div>
            <div class="header-meta">
                <span>DATE: ${formattedDate}</span>
                <span>EDITION: ${edition.toUpperCase()}</span>
                <span>TOTAL NEWS: ${newsList.length}</span>
            </div>
        </div>

        ${articlesHtml}

        <div class="footer-banner">
            © ${new Date().getFullYear()} Khushi Times Digital Network. All Rights Reserved. Generated automatically.
        </div>
    </body>
    </html>
    `;
}

exports.generateEPaperForDate = async (targetDateStr, edition = 'Main', forceRegenerate = false) => {
    try {
        if (!targetDateStr) {
            targetDateStr = moment().format('YYYY-MM-DD');
        }

        const startOfDay = moment(targetDateStr, 'YYYY-MM-DD').startOf('day').toDate();
        const endOfDay = moment(targetDateStr, 'YYYY-MM-DD').endOf('day').toDate();

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);

        const existingEPaper = await EPaperModel.findOne({ publicationDateStr: targetDateStr, edition: edition }).lean();

        if (existingEPaper && existingEPaper.status === 'PUBLISHED' && !forceRegenerate) {
            return {
                success: true,
                message: `E-Paper for date ${targetDateStr} already exists.`,
                data: existingEPaper
            };
        }

        // Query eligible published news for the date
        const newsList = await NewsModel.find({
            status: 'PUBLISHED',
            publishedAt: { $gte: startOfDay, $lte: endOfDay }
        })
            .sort({ publishedAt: 1 })
            .populate([
                { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'publicationName fullName' },
                { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../models/masters/news_categories.model')), select: 'name' }
            ])
            .lean();

        if (!newsList || newsList.length === 0) {
            return {
                success: false,
                message: `No published news found for date ${targetDateStr}. E-Paper creation skipped.`
            };
        }

        const htmlContent = buildEPaperHtml(targetDateStr, edition, newsList);

        // Generate PDF using Puppeteer
        const browser = await puppeteer.launch({
            headless: 'new',
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
        });
        const page = await browser.newPage();
        await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '15mm', bottom: '15mm', left: '15mm', right: '15mm' }
        });
        await browser.close();

        const filename = `epaper_${targetDateStr}_${edition.toLowerCase()}.pdf`;
        const fileObj = { buffer: pdfBuffer, originalname: filename };

        const uploadResult = await LocalUploader.saveFile(fileObj, 'application/pdf', 'epaper');

        const newsIds = newsList.map(n => n._id);

        const updateObj = {
            publicationDate: startOfDay,
            publicationDateStr: targetDateStr,
            title: `Khushi Times E-Paper - ${moment(targetDateStr).format('DD MMMM YYYY')}`,
            edition: edition,
            coverImage: newsList[0].coverImage || '',
            pdfKey: uploadResult.data.Key,
            pdfUrl: uploadResult.data.Location,
            newsIds: newsIds,
            totalNews: newsList.length,
            status: 'PUBLISHED',
            generatedAt: new Date(),
            updatedAtTimestamp: Date.now()
        };

        if (existingEPaper) {
            const updated = await EPaperModel.findByIdAndUpdate(existingEPaper._id, updateObj, { new: true }).lean();
            return {
                success: true,
                message: `E-Paper for date ${targetDateStr} regenerated successfully!`,
                data: updated
            };
        } else {
            updateObj.price = 0;
            updateObj.isPaid = false;
            updateObj.purchaseCount = 0;
            updateObj.downloadCount = 0;
            updateObj.createdAtTimestamp = Date.now();

            const created = await EPaperModel.create(updateObj);
            return {
                success: true,
                message: `E-Paper for date ${targetDateStr} generated successfully!`,
                data: created
            };
        }
    } catch (error) {
        console.error('❌ [EPaperGenerator Error]:', error);
        return {
            success: false,
            message: `E-Paper generation failed: ${error.message}`
        };
    }
};
