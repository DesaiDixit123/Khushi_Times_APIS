const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');
const locationCtrl = require('../../controllers/Location/location.js');

router.all('/countries', locationCtrl.getCountries);
router.all('/states', locationCtrl.getStates);
router.all('/cities', locationCtrl.getCities);

module.exports = router;
