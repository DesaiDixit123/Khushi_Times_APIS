const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const getdashboardCtrl = require('../../controllers/admins/analytics/getdashboard');

router.get('/dashboard', helper.authenticateToken, getdashboardCtrl.getdashboard);
router.post('/dashboard', helper.authenticateToken, getdashboardCtrl.getdashboard);

module.exports = router;
