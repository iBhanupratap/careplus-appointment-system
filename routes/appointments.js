import express from "express";
import {
  registerPatient,
  listAppointments,
  callAppointment,
  updateStatus,
  getCurrent,
  deleteAppointment
} from "../services/appointmentService.js";

const router = express.Router();

// Convert the URL :pk parameter from text to a positive whole number.
const parsePk = (rawPk) => {
  const pk = Number(rawPk);
  if (!Number.isInteger(pk) || pk <= 0) {
    const err = new Error("Invalid appointment id");
    err.statusCode = 400;
    throw err;
  }
  return pk;
};

// Map service errors to appropriate HTTP status codes for the client.
const sendError = (res, err) => {
  if (err.statusCode) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  if (err.message.includes("not found")) {
    return res.status(404).json({ error: err.message });
  }
  if (
    err.message.includes("required") ||
    err.message.includes("10 digits") ||
    err.message.includes("Status must be")
  ) {
    return res.status(400).json({ error: err.message });
  }
  return res.status(500).json({ error: err.message || "Internal server error" });
};

// GET /api/appointments -> return all registered appointments.
router.get("/appointments", async (req, res) => {
  try {
    const appointments = await listAppointments();
    res.json(appointments);
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/appointments -> register a new patient.
router.post("/appointments", async (req, res) => {
  try {
    const { name, mobile } = req.body ?? {};
    const created = await registerPatient({ name, mobile });
    res.status(201).json(created);
  } catch (err) {
    sendError(res, err);
  }
});

// POST /api/appointments/:pk/call -> call a patient and record calledAt time.
router.post("/appointments/:pk/call", async (req, res) => {
  try {
    const pk = parsePk(req.params.pk);
    const updated = await callAppointment(pk);
    res.json(updated);
  } catch (err) {
    sendError(res, err);
  }
});

// PATCH /api/appointments/:pk/status -> change status (Waiting / Called / Completed).
router.patch("/appointments/:pk/status", async (req, res) => {
  try {
    const pk = parsePk(req.params.pk);
    const { status } = req.body ?? {};
    const updated = await updateStatus(pk, status);
    res.json(updated);
  } catch (err) {
    sendError(res, err);
  }
});

// GET /api/current -> get the most recently called appointment (or null).
router.get("/current", async (req, res) => {
  try {
    const current = await getCurrent();
    res.json(current);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE /api/appointments/:id -> delete an appointment by pk.
router.delete("/appointments/:id", async (req, res) => {
  try {
    const pk = parsePk(req.params.id);
    await deleteAppointment(pk);
    res.json({ deleted: true, pk });
  } catch (err) {
    sendError(res, err);
  }
});

export default router;
