import { kschema } from "@keshavsoft/kschema";

// Tell the KeshavSoft library where the data and schema folders are.
kschema.loadConfig({ DataPath: "./data", SchemaPath: "./schemas" });

// Open the "appointments" table.
const table = kschema.table("appointments");

// Register a new patient and give them an appointment number.
export const registerPatient = async ({ name, mobile }) => {
  const cleanName = String(name ?? "").trim();
  const cleanMobile = String(mobile ?? "").trim();

  if (!cleanName) throw new Error("Name is required");
  if (!/^\d{10}$/.test(cleanMobile)) throw new Error("Mobile must be 10 digits");

  // Appointment number = how many patients exist + 1, like A-001, A-002.
  const all = await table.query.findAll();
  const number = String(all.length + 1).padStart(3, "0");

  return table.mutate.insertGenPk({
    appointmentNo: `A-${number}`,
    name: cleanName,
    mobile: cleanMobile,
    status: "Waiting",
    createdAt: new Date().toISOString(),
    calledAt: null
  });
};

// Get every registered appointment.
export const listAppointments = async () => {
  return table.query.findAll();
};

const VALID_STATUSES = ["Waiting", "Called", "Completed"];

// Find one appointment by its primary key (pk), or throw if missing.
const findAppointmentByPk = async (pk) => {
  const numPk = Number(pk);
  const all = await table.query.findAll();
  const found = all.find((a) => a.pk === numPk);

  if (!found) throw new Error(`Appointment ${pk} not found`);
  return found;
};

// Call a patient: mark status as "Called" and save the current time.
export const callAppointment = async (pk) => {
  const existing = await findAppointmentByPk(pk);

  return table.mutate.updateWithChecks(existing.pk, {
    status: "Called",
    calledAt: new Date().toISOString()
  });
};

// Update an appointment's status to Waiting, Called, or Completed.
export const updateStatus = async (pk, status) => {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error("Status must be Waiting, Called, or Completed");
  }

  const existing = await findAppointmentByPk(pk);
  const updates = status === "Called"
    ? { status, calledAt: new Date().toISOString() }
    : { status };

  return table.mutate.updateWithChecks(existing.pk, updates);
};

// Return the appointment with the latest calledAt timestamp, or null if none called yet.
export const getCurrent = async () => {
  const all = await table.query.findAll();
  const called = all.filter((a) => Boolean(a.calledAt));

  if (called.length === 0) return null;

  return called.reduce((latest, current) => {
    return new Date(current.calledAt) > new Date(latest.calledAt) ? current : latest;
  });
};

// Delete an appointment by pk using kschema's native deleteWithChecks, or throw 404 if missing.
export const deleteAppointment = async (pk) => {
  const numPk = Number(pk);
  if (!Number.isInteger(numPk) || numPk <= 0) {
    const err = new Error("Invalid appointment id");
    err.statusCode = 400;
    throw err;
  }

  try {
    return await table.mutate.deleteWithChecks(numPk);
  } catch (err) {
    if (err.message.includes("not found")) {
      const notFoundErr = new Error(`Appointment ${numPk} not found`);
      notFoundErr.statusCode = 404;
      throw notFoundErr;
    }
    throw err;
  }
};
