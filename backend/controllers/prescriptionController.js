const Prescription = require('../models/Prescription');

// SEARCH - takes prescriptionId + patientId
exports.searchPrescription = async (req, res, next) => {
  try {
    const { prescriptionId, patientId } = req.body;

    // Server-side validation
    if (!prescriptionId || !patientId) {
      const err = new Error('Both Prescription ID and Patient ID are required.');
      err.statusCode = 400;
      throw err;
    }

    const record = await Prescription.findOne({ prescriptionId, patientId });

    if (!record) {
      const err = new Error('No prescription found with the given details.');
      err.statusCode = 404;
      throw err;
    }

    // Store in session
    req.session.prescriptionId = record._id;

    res.status(200).json({ success: true, data: record });

  } catch (err) {
    next(err); // passes to error handler middleware
  }
};

// UPDATE - only allowed fields, only when open
exports.updatePrescription = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { followUpDate, pharmacyPreference } = req.body;

    const record = await Prescription.findById(id);

    if (!record) {
      const err = new Error('Prescription record not found.');
      err.statusCode = 404;
      throw err;
    }

    // Business rule: only update when status is 'open'
    if (record.status !== 'open') {
      const err = new Error(
        `Update not permitted. Prescription status is "${record.status}". Only open prescriptions can be modified.`
      );
      err.statusCode = 403;
      throw err;
    }

    // Update only the permitted fields
    if (followUpDate)       record.followUpDate = followUpDate;
    if (pharmacyPreference) record.pharmacyPreference = pharmacyPreference;

    await record.save();

    res.status(200).json({ success: true, message: 'Prescription updated successfully.', data: record });

  } catch (err) {
    next(err);
  }
};