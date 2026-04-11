const express = require('express');
const router = express.Router();
const { searchPrescription, updatePrescription } = require('../controllers/prescriptionController');

router.post('/search', searchPrescription);
router.put('/update/:id', updatePrescription);

module.exports = router;