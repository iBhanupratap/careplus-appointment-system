import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import appointmentsRouter from "./routes/appointments.js";

const app = express();
const PORT = 3000;

// In ES modules ("type": "module"), build __dirname from import.meta.url.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, "public");

// Parse incoming JSON request bodies (for POST and PATCH API calls).
app.use(express.json());

// Serve static files (CSS, JS, sounds) from the public folder.
app.use(express.static(publicDir));

// Mount all API endpoints under /api.
app.use("/api", appointmentsRouter);

// Send the main screen when someone visits the root URL.
app.get("/", (req, res) => {
  res.redirect("/display");
});

// Serve the two main app pages at their clean URLs.
app.get("/display", (req, res) => {
  res.sendFile(path.join(publicDir, "display.html"));
});

app.get("/doctor", (req, res) => {
  res.sendFile(path.join(publicDir, "doctor.html"));
});

app.listen(PORT, () => {
  console.log(`CarePlus server running at http://localhost:${PORT}`);
});
