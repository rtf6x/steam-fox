const router = require('express').Router();
const Market = require('./market');
const Inventory = require('./inventory');

router.use('/market', Market);
router.use('/inventory', Inventory);

module.exports = router;
