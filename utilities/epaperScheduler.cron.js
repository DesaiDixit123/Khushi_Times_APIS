const CronJob = require('cron').CronJob;
const moment = require('moment');
const epaperGenerator = require('./epaperGenerator.util');

async function processDailyEPaperGeneration() {
    try {
        const todayStr = moment().format('YYYY-MM-DD');
        console.log(`⏰ [EPaper Scheduler] Starting daily automatic E-Paper generation for ${todayStr}...`);
        const result = await epaperGenerator.generateEPaperForDate(todayStr, 'Main', false);
        console.log(`✅ [EPaper Scheduler] ${result.message}`);
    } catch (err) {
        console.error('❌ [EPaper Scheduler Error]:', err);
    }
}

// Runs every day at 01:00 AM
const job = new CronJob('0 1 * * *', processDailyEPaperGeneration);

module.exports = {
    job,
    processDailyEPaperGeneration
};
