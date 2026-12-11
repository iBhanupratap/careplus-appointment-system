# Care plus — Appointment Registration and Notification System
A clinic queue web application built with Node.js, plain HTML/CSS/JavaScript, and JSON file storage powered by `@keshavsoft/kschema`.


Live_link-https://careplus-appointment-system.onrender.com



<img width="1875" height="871" alt="image" src="https://github.com/user-attachments/assets/3fd7074e-354f-42f4-b6d9-b26a43d9081e" />
<img width="1890" height="876" alt="image" src="https://github.com/user-attachments/assets/87d7b247-4042-45bf-ad9f-1aca8cf28a69" />
<img width="546" height="547" alt="image" src="https://github.com/user-attachments/assets/dd5ec5ec-2624-45d0-8521-2f4e4afa2543" />                              
<img width="340" height="222" alt="image" src="https://github.com/user-attachments/assets/c42c8728-3bd5-4505-9579-18d5f86468cb" />
                                         <img width="155" height="292" alt="image" src="https://github.com/user-attachments/assets/c69d2e42-3005-4a77-b922-35cd7c354905" />

<img width="592" height="82" alt="image" src="https://github.com/user-attachments/assets/e7702c50-eaf5-40aa-8c4c-6a6b6386ecab" />





## Prerequisites & Installation

1. Make sure **Node.js** (v18+ recommended) is installed.
2. Install dependencies from the project root:
   ```bash
   npm install
   ```

## How to Run

1. Start the server:
   ```bash
   npm start
   ```
2. Open the two pages in your browser:
   - **Main screen (Display):** http://localhost:3000/display
   - **Registration (Doctor):** http://localhost:3000/doctor
   - Visiting http://localhost:3000/ redirects to `/display`.

## Dependencies

- **`@keshavsoft/kschema`** (`^1.18.1`) — KeshavSoft JSON schema/storage library used for all appointment CRUD operations (`findAll`, `insertGenPk`, `updateWithChecks`).
- **`express`** (`^5.3.0`) — Extra dependency, **used to create the web server and API routes** (serving static files, HTML pages, and JSON REST endpoints).

## Architecture Overview

- **`server.js`** — Sets up Express on port `3000`, parses JSON bodies, serves static assets from `public/`, mounts `/api` routes, and serves `/display` and `/doctor`.
- **`routes/appointments.js`** — Express router defining the REST API:
  - `GET /api/appointments` — List all appointments
  - `POST /api/appointments` — Register a patient and generate an appointment number (`A-001`, `A-002`, ...)
  - `POST /api/appointments/:pk/call` — Mark an appointment as `Called` and record `calledAt`
  - `PATCH /api/appointments/:pk/status` — Update status (`Waiting`, `Called`, or `Completed`)
  - `DELETE /api/appointments/:id` — Delete an appointment by `pk` (returns `{ deleted: true, pk }` or `404` if not found)
  - `GET /api/current` — Return the appointment with the latest `calledAt` timestamp (or `null`)
- **`services/appointmentService.js`** — Business logic and `@keshavsoft/kschema` calls (`registerPatient`, `listAppointments`, `callAppointment`, `updateStatus`, `getCurrent`, `deleteAppointment`).
- **`schemas/appointments.json` & `data/appointments.json`** — Table column definitions (`pk` primary key) and persistent JSON storage.
- **`public/`** — Plain HTML/CSS/JS frontend:
  - `css/style.css` — Shared dark navy + teal theme, centered navbar, and large display typography.
  - `doctor.html` + `js/doctor.js` — Patient registration form, queue table, **Call** button, and status selector using `fetch()`.
  - `display.html` + `js/display.js` — Large-screen queue view that polls `GET /api/current` every 1.5 seconds, plays a Web Audio API chime when a new patient is called, and recovers state from the server on refresh.

## Note on `@keshavsoft/kschema` Documentation

The included `kschema-readme.txt` was outdated and did not match the installed `v18` package. Reading the library source under `node_modules/@keshavsoft/kschema/src/v18/` revealed the actual API used in this project:
- Config keys use capital **`DataPath`** and **`SchemaPath`** (not `dataPath`).
- The primary key field must be named **`pk`** (not `id`) because `updateBase` searches `r.pk === pk` using strict equality (so `:pk` route strings are converted with `Number(pk)`).
- Inserts with auto-generated IDs use **`table.mutate.insertGenPk(...)`** (there is no `table.insert`).
- Updates use **`table.mutate.updateWithChecks(pk, updates)`**.
