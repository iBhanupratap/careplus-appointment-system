// Grab display elements once so polling updates are fast and clean.
const tokenEl = document.getElementById("current-token");
const nameEl = document.getElementById("current-name");
const statusEl = document.getElementById("current-status");
const lastUpdatedEl = document.getElementById("last-updated");
const soundBtn = document.getElementById("sound-btn");

const POLL_INTERVAL_MS = 1500; // Poll server every 1.5 seconds.

// Track the last seen call (pk + calledAt) so we only beep on a NEW call.
let lastCallKey = null;
let isFirstLoad = true;
let audioCtx = null;

// Lazily create or resume the Web Audio API context (browsers require a user click first).
const ensureAudioReady = async () => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    await audioCtx.resume();
  }
  soundBtn.textContent = "Sound Enabled (Test)";
  return audioCtx;
};

// Play a simple two-tone chime using the built-in Web Audio API (no MP3 needed).
const playNotificationSound = async () => {
  try {
    const ctx = await ensureAudioReady();
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const notes = [880, 1174.66]; // A5 followed by D6

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + index * 0.16;

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.3);
    });
  } catch {
    // Ignore autoplay blocks until the user clicks "Enable Sound".
  }
};

// Let the user unlock/test sound with a click.
soundBtn.addEventListener("click", async () => {
  await ensureAudioReady();
  await playNotificationSound();
});

// Pick the right badge CSS class for the current appointment status.
const getStatusClass = (status) => {
  if (status === "Called") return "display-status badge-called";
  if (status === "Completed") return "display-status badge-completed";
  return "display-status badge-waiting";
};

// Render the current appointment (or a fallback message when none is called yet).
const renderCurrent = (current) => {
  if (!current) {
    tokenEl.textContent = "---";
    nameEl.textContent = "Waiting for next patient";
    statusEl.textContent = "No patient called yet";
    statusEl.className = "display-status badge-waiting";
    return;
  }

  tokenEl.textContent = current.appointmentNo;
  nameEl.textContent = current.name;
  statusEl.textContent = current.status;
  statusEl.className = getStatusClass(current.status);
};

// Fetch the latest called appointment from the server (also recovers state on refresh).
const fetchCurrent = async () => {
  try {
    const response = await fetch("/api/current");
    if (!response.ok) throw new Error("Failed to fetch current patient");

    const current = await response.json();
    const callKey = current ? `${current.pk}:${current.calledAt}` : null;

    renderCurrent(current);

    // Beep only when a NEW call arrives after the page is already open.
    if (!isFirstLoad && current && current.status === "Called" && callKey !== lastCallKey) {
      await playNotificationSound();
    }

    lastCallKey = callKey;
    isFirstLoad = false;
    lastUpdatedEl.textContent = `Live • Updated at ${new Date().toLocaleTimeString()}`;
  } catch (err) {
    lastUpdatedEl.textContent = `Connection issue: ${err.message}`;
  }
};

// Load immediately on open (recovers server state after refresh), then poll every 1.5s.
fetchCurrent();
setInterval(fetchCurrent, POLL_INTERVAL_MS);
