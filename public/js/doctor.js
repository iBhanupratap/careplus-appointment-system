// Grab page elements once so we can reuse them in functions below.
const registerForm = document.getElementById("register-form");
const nameInput = document.getElementById("patient-name");
const mobileInput = document.getElementById("patient-mobile");
const feedbackEl = document.getElementById("form-feedback");
const appointmentsBody = document.getElementById("appointments-body");

const STATUSES = ["Waiting", "Called", "Completed"];

// Show a success or error message below the registration form.
const showFeedback = (message, isError = false) => {
  feedbackEl.textContent = message;
  feedbackEl.className = isError ? "feedback error" : "feedback success";
};

// Pick the right badge CSS class for each status.
const getBadgeClass = (status) => {
  if (status === "Called") return "badge badge-called";
  if (status === "Completed") return "badge badge-completed";
  return "badge badge-waiting";
};

// Create a table cell with plain text (safe against HTML injection).
const createTextCell = (text) => {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
};

// Build one <tr> row for an appointment record.
const createAppointmentRow = (appointment) => {
  const tr = document.createElement("tr");

  const tokenCell = createTextCell(appointment.appointmentNo);
  tokenCell.style.fontWeight = "700";
  tr.appendChild(tokenCell);

  tr.appendChild(createTextCell(appointment.name));
  tr.appendChild(createTextCell(appointment.mobile));

  // Status badge cell
  const statusCell = document.createElement("td");
  const badge = document.createElement("span");
  badge.className = getBadgeClass(appointment.status);
  badge.textContent = appointment.status;
  statusCell.appendChild(badge);
  tr.appendChild(statusCell);

  // Actions cell: "Call" button + status dropdown
  const actionsCell = document.createElement("td");
  const actionsWrap = document.createElement("div");
  actionsWrap.className = "actions-cell";

  const callBtn = document.createElement("button");
  callBtn.type = "button";
  callBtn.className = "btn btn-primary btn-small";
  callBtn.textContent = "Call";
  callBtn.addEventListener("click", () => callPatient(appointment.pk));

  const statusSelect = document.createElement("select");
  statusSelect.setAttribute("aria-label", `Status for ${appointment.appointmentNo}`);
  STATUSES.forEach((statusOption) => {
    const option = document.createElement("option");
    option.value = statusOption;
    option.textContent = statusOption;
    option.selected = appointment.status === statusOption;
    statusSelect.appendChild(option);
  });
  statusSelect.addEventListener("change", (event) => {
    changeStatus(appointment.pk, event.target.value);
  });

  actionsWrap.appendChild(callBtn);
  actionsWrap.appendChild(statusSelect);
  actionsCell.appendChild(actionsWrap);
  tr.appendChild(actionsCell);

  // Delete cell: subtle red Delete button with confirmation
  const deleteCell = document.createElement("td");
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn-delete";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => deletePatient(appointment));
  deleteCell.appendChild(deleteBtn);
  tr.appendChild(deleteCell);

  return tr;
};

// Fetch all appointments from the backend and render the table.
const loadAppointments = async () => {
  try {
    const response = await fetch("/api/appointments");
    if (!response.ok) throw new Error("Could not load appointments");

    const appointments = await response.json();
    appointmentsBody.innerHTML = "";

    if (appointments.length === 0) {
      const emptyRow = document.createElement("tr");
      const emptyCell = document.createElement("td");
      emptyCell.colSpan = 6;
      emptyCell.className = "muted";
      emptyCell.textContent = "No patients registered yet.";
      emptyRow.appendChild(emptyCell);
      appointmentsBody.appendChild(emptyRow);
      return;
    }

    appointments.forEach((appointment) => {
      appointmentsBody.appendChild(createAppointmentRow(appointment));
    });
  } catch (err) {
    showFeedback(err.message, true);
  }
};

// Call a patient (sets status to "Called" and saves calledAt time on server).
const callPatient = async (pk) => {
  try {
    const response = await fetch(`/api/appointments/${pk}/call`, {
      method: "POST"
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to call patient");

    showFeedback(`Now calling ${data.appointmentNo} — ${data.name}`);
    await loadAppointments();
  } catch (err) {
    showFeedback(err.message, true);
  }
};

// Update an appointment's status to Waiting, Called, or Completed.
const changeStatus = async (pk, status) => {
  try {
    const response = await fetch(`/api/appointments/${pk}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to update status");

    showFeedback(`Updated ${data.appointmentNo} status to ${data.status}`);
    await loadAppointments();
  } catch (err) {
    showFeedback(err.message, true);
  }
};

// Confirm and delete an appointment record from the server.
const deletePatient = async (appt) => {
  if (!confirm("Delete appointment " + appt.appointmentNo + " (" + appt.name + ")?")) {
    return;
  }

  try {
    const response = await fetch(`/api/appointments/${appt.pk}`, {
      method: "DELETE"
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to delete appointment");

    showFeedback(`Deleted ${appt.appointmentNo} (${appt.name})`);
    await loadAppointments();
  } catch (err) {
    showFeedback(err.message, true);
  }
};

// Handle patient registration form submit.
registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const mobile = mobileInput.value.trim();

  if (!name) {
    showFeedback("Please enter the patient name.", true);
    return;
  }
  if (!/^\d{10}$/.test(mobile)) {
    showFeedback("Mobile number must be exactly 10 digits.", true);
    return;
  }

  try {
    const response = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, mobile })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Registration failed");

    showFeedback(`Registered ${data.name} as ${data.appointmentNo}`);
    registerForm.reset();
    nameInput.focus();
    await loadAppointments();
  } catch (err) {
    showFeedback(err.message, true);
  }
});

// Load the appointment list as soon as the page opens.
loadAppointments();
