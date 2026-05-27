const landingScreen = document.getElementById("landingScreen");
const mapScreen = document.getElementById("mapScreen");
const startBtn = document.getElementById("startBtn");
const audioToggle = document.getElementById("audioToggle");
const modal = document.getElementById("giftModal");
const modalTitle = document.getElementById("modalTitle");
const modalMessage = document.getElementById("modalMessage");
const closeModal = document.getElementById("closeModal");
const modalAction = document.getElementById("modalAction");
const starfield = document.getElementById("starfield");
const confettiLayer = document.getElementById("confettiLayer");
const nodes = Array.from(document.querySelectorAll(".node"));
const mapStage = document.querySelector(".map-stage");
const progressPath = document.querySelector(".path-progress");

let audioContext = null;
let audioTimer = null;
let audioEnabled = false;
let activeNodeButton = null;
let confettiTimer = null;
let currentUnlockedIndex = 0;
let pathLength = 0;

const giftDefaults = {
  title: "",
  message: ""
};

function createStars() {
  const totalStars = 42;
  for (let index = 0; index < totalStars; index += 1) {
    const star = document.createElement("span");
    star.className = "star";
    const size = 2 + Math.random() * 2.5;
    const left = Math.random() * 100;
    const top = Math.random() * 100;
    const duration = 14 + Math.random() * 16;
    const delay = Math.random() * 12;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.left = `${left}%`;
    star.style.top = `${top}%`;
    star.style.animationDuration = `${duration}s, ${4 + Math.random() * 4}s`;
    star.style.animationDelay = `${delay}s, ${Math.random() * 2}s`;
    starfield.appendChild(star);
  }
}

function showMap() {
  landingScreen.classList.remove("is-active");
  landingScreen.setAttribute("aria-hidden", "true");
  mapScreen.classList.add("is-active");
  mapScreen.setAttribute("aria-hidden", "false");
  window.setTimeout(() => {
    const firstNodeButton = mapScreen.querySelector(".node-btn");
    if (firstNodeButton) {
      firstNodeButton.focus();
    }
  }, 700);
}

function initializeProgressPath() {
  if (!progressPath) {
    return;
  }

  pathLength = progressPath.getTotalLength();
  progressPath.style.strokeDasharray = `${pathLength}`;
  progressPath.style.strokeDashoffset = `${pathLength}`;
}

function updatePathProgress() {
  if (!progressPath || !pathLength) {
    return;
  }

  const completed = Math.min(currentUnlockedIndex, nodes.length);
  const progress = completed / nodes.length;
  const offset = pathLength * (1 - progress);
  progressPath.style.strokeDashoffset = `${offset}`;
  mapStage.classList.toggle("is-progress-locked", completed < nodes.length);
}

function applyNodeStates() {
  nodes.forEach((node, index) => {
    const button = node.querySelector(".node-btn");
    const isOpened = index < currentUnlockedIndex;
    const isCurrent = index === currentUnlockedIndex;
    node.classList.toggle("is-opened", isOpened);
    node.classList.toggle("is-locked", !isOpened && !isCurrent);
    node.classList.toggle("is-current", isCurrent);
    button.disabled = !isOpened && !isCurrent;
    button.setAttribute("aria-disabled", String(!isOpened && !isCurrent));
  });

  updatePathProgress();
}

function hideModal() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  if (activeNodeButton) {
    activeNodeButton.focus();
  }
}

function openModal(title, message) {
  modalTitle.textContent = title || giftDefaults.title;
  modalMessage.textContent = message || giftDefaults.message;
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  modalAction.textContent = title === "🎁 Sorpresa final" ? "Cerrar y celebrar" : "Cerrar";
  if (title === "🎁 Sorpresa final") {
    launchConfetti();
  }
}

function unlockCurrentNode(node) {
  const nodeIndex = nodes.indexOf(node);
  if (nodeIndex !== currentUnlockedIndex) {
    return false;
  }

  currentUnlockedIndex += 1;
  applyNodeStates();
  return true;
}

function launchConfetti() {
  clearInterval(confettiTimer);
  const colors = ["#ff9ec0", "#ffd2e4", "#9d97ff", "#8fd0ff", "#fff0a8"];
  const pieces = 80;
  for (let index = 0; index < pieces; index += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.top = `-12px`;
    piece.style.background = colors[index % colors.length];
    piece.style.setProperty("--drift", `${(Math.random() * 2 - 1) * 140}px`);
    piece.style.animationDelay = `${Math.random() * 0.35}s`;
    piece.style.transform = `rotate(${Math.random() * 180}deg)`;
    piece.style.width = `${6 + Math.random() * 7}px`;
    piece.style.height = `${10 + Math.random() * 12}px`;
    confettiLayer.appendChild(piece);
    piece.addEventListener("animationend", () => piece.remove(), { once: true });
  }

  confettiTimer = window.setTimeout(() => {
    confettiLayer.innerHTML = "";
  }, 3600);
}

function ensureAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }
    audioContext = new AudioContextClass();
  }
  return audioContext;
}

function playAmbientTone() {
  const context = ensureAudioContext();
  if (!context) {
    audioToggle.textContent = "Audio no disponible";
    audioToggle.disabled = true;
    return;
  }

  if (context.state === "suspended") {
    context.resume().catch(() => {});
  }

  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const filter = context.createBiquadFilter();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(220, now);
  oscillator.frequency.exponentialRampToValueAtTime(330, now + 2.8);

  filter.type = "lowpass";
  filter.frequency.value = 800;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.035, now + 0.8);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);

  oscillator.start(now);
  oscillator.stop(now + 3.4);
}

function toggleAudio() {
  audioEnabled = !audioEnabled;
  audioToggle.setAttribute("aria-pressed", String(audioEnabled));
  audioToggle.textContent = audioEnabled ? "Desactivar música" : "Activar música";

  if (audioEnabled) {
    playAmbientTone();
    audioTimer = window.setInterval(playAmbientTone, 4200);
  } else {
    clearInterval(audioTimer);
    audioTimer = null;
  }
}

function handleNodeClick(event) {
  const node = event.currentTarget.closest(".node");
  if (!node) {
    return;
  }
  const nodeIndex = nodes.indexOf(node);
  if (nodeIndex > currentUnlockedIndex) {
    node.classList.add("locked-shake");
    window.setTimeout(() => node.classList.remove("locked-shake"), 420);
    return;
  }

  activeNodeButton = node.querySelector(".node-btn");
  const { title, message } = node.dataset;
  openModal(title, message);

  if (nodeIndex === currentUnlockedIndex) {
    unlockCurrentNode(node);
  }
}

function handleBackdropClose(event) {
  if (event.target === modal || event.target.classList.contains("modal-backdrop")) {
    hideModal();
  }
}

function setupNodes() {
  nodes.forEach((node) => {
    const button = node.querySelector(".node-btn");
    button.addEventListener("click", handleNodeClick);
  });
}

function setupKeyboardShortcuts() {
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      hideModal();
    }
  });
}

startBtn.addEventListener("click", showMap);
audioToggle.addEventListener("click", toggleAudio);
closeModal.addEventListener("click", hideModal);
modalAction.addEventListener("click", hideModal);
modal.addEventListener("click", handleBackdropClose);

createStars();
initializeProgressPath();
setupNodes();
applyNodeStates();
setupKeyboardShortcuts();
