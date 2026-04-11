// ─────────────────────────────────────────────
//  UTILITY FUNCTIONS
// ─────────────────────────────────────────────

// Show or hide an element
function show(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'block';
}

function hide(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

// Mark an input as invalid and show its error message
function showError(inputId, msgId) {
  const input = document.getElementById(inputId);
  const msg   = document.getElementById(msgId);
  if (input) input.classList.add('invalid');
  if (msg)   msg.classList.add('show');
}

// Clear validation error from an input
function clearError(inputId, msgId) {
  const input = document.getElementById(inputId);
  const msg   = document.getElementById(msgId);
  if (input) input.classList.remove('invalid');
  if (msg)   msg.classList.remove('show');
}

// Clear all validation errors on the page
function clearAllErrors() {
  document.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
  document.querySelectorAll('.error-msg').forEach(el => el.classList.remove('show'));
}

// Save and retrieve prescription from sessionStorage
function savePrescription(data) {
  sessionStorage.setItem('prescription', JSON.stringify(data));
}

function getPrescription() {
  const raw = sessionStorage.getItem('prescription');
  return raw ? JSON.parse(raw) : null;
}

function saveError(msg) {
  sessionStorage.setItem('errorMessage', msg);
}

function getError() {
  return sessionStorage.getItem('errorMessage') || 'Something went wrong. Please try again.';
}

// Capitalize first letter of a word
function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ─────────────────────────────────────────────
//  SEARCH PAGE LOGIC
// ─────────────────────────────────────────────

function searchPrescription() {
  clearAllErrors();

  const prescriptionId = document.getElementById('prescriptionId').value.trim();
  const patientId      = document.getElementById('patientId').value.trim();

  let valid = true;

  // Client-side validation
  if (!prescriptionId) {
    showError('prescriptionId', 'errPrescriptionId');
    valid = false;
  }

  if (!patientId) {
    showError('patientId', 'errPatientId');
    valid = false;
  }

  if (!valid) return;

  // Show loading spinner, disable button
  const btn = document.getElementById('searchBtn');
  btn.disabled = true;
  btn.textContent = 'Searching...';
  show('searchSpinner');

  // Call backend API
  fetch('/api/prescription/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prescriptionId, patientId })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      savePrescription(data.data);
      window.location.href = 'details.html';
    } else {
      saveError(data.message);
      window.location.href = 'failure.html';
    }
  })
  .catch(() => {
    saveError('Unable to reach server. Please check if the server is running.');
    window.location.href = 'failure.html';
  })
  .finally(() => {
    btn.disabled = false;
    btn.textContent = 'Search';
    hide('searchSpinner');
  });
}

// Allow pressing Enter to trigger search
function setupEnterKey() {
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      const btn = document.getElementById('searchBtn');
      if (btn) searchPrescription();
    }
  });
}

// Clear error on input focus
function setupInputListeners() {
  const fields = [
    { input: 'prescriptionId', err: 'errPrescriptionId' },
    { input: 'patientId',      err: 'errPatientId'      }
  ];
  fields.forEach(({ input, err }) => {
    const el = document.getElementById(input);
    if (el) {
      el.addEventListener('input', () => clearError(input, err));
    }
  });
}

// ─────────────────────────────────────────────
//  DETAILS PAGE LOGIC
// ─────────────────────────────────────────────

function loadDetails() {
  const p = getPrescription();

  // If no data in session, send back to search
  if (!p) {
    window.location.href = 'search.html';
    return;
  }

  const isOpen = p.status === 'open';

  // Populate non-editable display fields
  setText('dispPrescriptionId', p.prescriptionId);
  setText('dispPatientId',      p.patientId);
  setText('dispPatientName',    p.patientName);
  setText('dispDoctorName',     p.doctorName);
  setText('dispDiagnosis',      p.diagnosis);
  setText('dispCreatedAt',      p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : 'N/A');

  // Status badge
  const badge = document.getElementById('dispStatus');
  if (badge) {
    badge.textContent = capitalize(p.status);
    badge.className = `badge badge-${p.status}`;
  }

  // Populate medicines table
  const tbody = document.getElementById('medicineBody');
  if (tbody && p.medications && p.medications.length > 0) {
    tbody.innerHTML = p.medications.map(m => `
      <tr>
        <td>${m.name}</td>
        <td>${m.dosage}</td>
        <td>${m.duration}</td>
      </tr>
    `).join('');
  }

  // Populate editable fields
  const followUpInput        = document.getElementById('followUpDate');
  const pharmacyInput        = document.getElementById('pharmacyPreference');
  const updateBtn            = document.getElementById('updateBtn');
  const editBlockAlert       = document.getElementById('editBlockAlert');

  if (followUpInput) {
    followUpInput.value    = p.followUpDate || '';
    followUpInput.disabled = !isOpen;
  }

  if (pharmacyInput) {
    pharmacyInput.value    = p.pharmacyPreference || '';
    pharmacyInput.disabled = !isOpen;
  }

  if (updateBtn) {
    updateBtn.disabled    = !isOpen;
    updateBtn.textContent = isOpen ? 'Update Prescription' : 'Update Not Permitted';
  }

  // Show warning if not open
  if (editBlockAlert) {
    editBlockAlert.style.display = isOpen ? 'none' : 'flex';
    const msgEl = document.getElementById('editBlockMsg');
    if (msgEl) {
      msgEl.textContent = `This prescription has status "${capitalize(p.status)}". Only open prescriptions can be edited.`;
    }
  }
}

// Helper to set inner text safely
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value || 'N/A';
}

function updatePrescription() {
  const p = getPrescription();
  if (!p) return;

  const followUpDate       = document.getElementById('followUpDate').value;
  const pharmacyPreference = document.getElementById('pharmacyPreference').value.trim();

  // Validate at least one field is filled
  if (!followUpDate && !pharmacyPreference) {
    alert('Please fill in at least one editable field before updating.');
    return;
  }

  const btn = document.getElementById('updateBtn');
  btn.disabled    = true;
  btn.textContent = 'Updating...';

  fetch(`/api/prescription/update/${p._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ followUpDate, pharmacyPreference })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      savePrescription(data.data);
      window.location.href = 'success.html';
    } else {
      saveError(data.message);
      window.location.href = 'failure.html';
    }
  })
  .catch(() => {
    saveError('Server error during update. Please try again.');
    window.location.href = 'failure.html';
  })
  .finally(() => {
    btn.disabled    = false;
    btn.textContent = 'Update Prescription';
  });
}

// ─────────────────────────────────────────────
//  SUCCESS PAGE LOGIC
// ─────────────────────────────────────────────

function loadSuccess() {
  const p = getPrescription();
  if (p) {
    const el = document.getElementById('successPrescriptionId');
    if (el) el.textContent = p.prescriptionId;
  }
}

// ─────────────────────────────────────────────
//  FAILURE PAGE LOGIC
// ─────────────────────────────────────────────

function loadFailure() {
  const msg = getError();
  const el  = document.getElementById('failureMsg');
  if (el) el.textContent = msg;
}

// ─────────────────────────────────────────────
//  AUTO-INIT based on current page
// ─────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function () {
  const page = window.location.pathname.split('/').pop();

  if (page === 'search.html' || page === '') {
    setupInputListeners();
    setupEnterKey();
  }

  if (page === 'details.html') {
    loadDetails();
  }

  if (page === 'success.html') {
    loadSuccess();
  }

  if (page === 'failure.html') {
    loadFailure();
  }
});