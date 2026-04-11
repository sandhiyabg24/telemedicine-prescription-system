const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
  prescriptionId:       { type: String, required: true, unique: true },
  patientId:            { type: String, required: true },
  patientName:          { type: String },
  age:                  { type: Number },
  gender:               { type: String },
  contactNumber:        { type: String },
  email:                { type: String },
  doctorName:           { type: String },
  doctorSpecialization: { type: String },
  consultationDate:     { type: Date },
  diagnosis:            { type: String },
  medications:          [{ name: String, dosage: String, duration: String }],
  status:               { type: String, enum: ['open', 'closed', 'completed'], default: 'open' },

  // Editable fields — only when status is 'open'
  followUpDate:         { type: String },
  pharmacyPreference:   { type: String },
  notes:                { type: String }
}, { strict: false });

module.exports = mongoose.model('Prescription', prescriptionSchema, 'patient');