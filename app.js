const bundledPhotoFiles = [
  "photos/photo-01.jpg",
  "photos/photo-02.jpg",
  "photos/photo-03.jpg",
  "photos/photo-04.jpg",
  "photos/photo-05.jpg",
  "photos/photo-06.jpg"
];

const state = {
  customPhotos: JSON.parse(localStorage.getItem("ldr.customPhotos") || localStorage.getItem("ldr.photos") || "[]"),
  currentSlide: 0,
  playing: true,
  timer: null
};

const prompts = [
  "Today I missed you in this tiny, ordinary way...",
  "If I could teleport for ten minutes, I would...",
  "One thing I want you to know before you sleep is...",
  "A memory of us that keeps replaying in my head is...",
  "When the distance feels heavy, I remember..."
];

const defaults = {
  email: "",
  herName: "my love",
  yourName: "me",
  subject: "A little letter from me",
  letter:
    "Hi my love,\n\nI was thinking about you today and wanted to send something softer than a normal text. I miss your voice, your laugh, and the way everything feels a little more possible when we are talking.\n\nDistance is annoying, but it has not made you feel far from my heart. I am proud of us. I am choosing you, even from here.\n\nAlways yours,"
};

const $ = (id) => document.getElementById(id);
const INVITE_PREFIX = "invite=";

const fields = {
  email: $("emailInput"),
  herName: $("herNameInput"),
  yourName: $("yourNameInput"),
  subject: $("subjectInput"),
  letter: $("letterText")
};

function loadField(key) {
  fields[key].value = localStorage.getItem(`ldr.${key}`) || defaults[key];
}

function saveField(key) {
  localStorage.setItem(`ldr.${key}`, fields[key].value);
  updateTitle();
}

function updateTitle() {
  const title = $("pageTitle");
  if (!title) return;
  const name = fields.herName.value.trim() || defaults.herName;
  title.textContent = `For ${name}`;
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function buildLetter() {
  const greeting = `Hi ${fields.herName.value.trim() || defaults.herName},`;
  const signoff = fields.yourName.value.trim() || defaults.yourName;
  return `${greeting}\n\n${fields.letter.value.trim()}\n${signoff}`;
}

function getGalleryPhotos() {
  return [...bundledPhotoFiles, ...state.customPhotos];
}

function encodeInviteData(data) {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeInviteData(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function copyText(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMessage);
  } catch {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    document.execCommand("copy");
    helper.remove();
    showToast(successMessage);
  }
}

function getInviteBaseUrl() {
  const url = new URL(window.location.href);
  url.hash = "";
  return url.toString();
}

function buildInviteLink() {
  const data = {
    v: 1,
    email: fields.email.value.trim(),
    herName: fields.herName.value.trim(),
    yourName: fields.yourName.value.trim(),
    subject: fields.subject.value.trim(),
    letter: fields.letter.value.trim(),
    since: "April 17, 2024"
  };
  return `${getInviteBaseUrl()}#${INVITE_PREFIX}${encodeInviteData(data)}`;
}

function applyInviteFromUrl() {
  const hash = window.location.hash.slice(1);
  if (!hash.startsWith(INVITE_PREFIX)) return false;

  try {
    const data = decodeInviteData(hash.slice(INVITE_PREFIX.length));
    fields.email.value = data.email || "";
    fields.herName.value = data.herName || defaults.herName;
    fields.yourName.value = data.yourName || defaults.yourName;
    fields.subject.value = data.subject || defaults.subject;
    fields.letter.value = data.letter || defaults.letter;
    Object.keys(fields).forEach((key) => saveField(key));
    window.setTimeout(() => {
      document.querySelector("#letters")?.scrollIntoView({ behavior: "smooth", block: "start" });
      previewLetter();
      showToast("Invite letter opened.");
    }, 450);
    return true;
  } catch {
    showToast("This invite link could not be opened.");
    return false;
  }
}

function copyInviteLink() {
  const link = buildInviteLink();
  const output = $("inviteOutput");
  const text = $("inviteLinkText");
  if (output && text) {
    output.hidden = false;
    text.value = link;
    text.select();
  }
  copyText(link, "Invite link copied.");
}

function openEmail() {
  const email = fields.email.value.trim();
  if (!email) {
    showToast("Add her email first.");
    fields.email.focus();
    return;
  }

  const subject = encodeURIComponent(fields.subject.value.trim() || defaults.subject);
  const body = encodeURIComponent(buildLetter());
  copyLetter();
  window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  showToast("Opening your mail app. Letter copied too.");
}

function openGmail() {
  const email = fields.email.value.trim();
  if (!email) {
    showToast("Add her email first.");
    fields.email.focus();
    return;
  }

  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: email,
    su: fields.subject.value.trim() || defaults.subject,
    body: buildLetter()
  });
  copyLetter();
  window.open(`https://mail.google.com/mail/?${params.toString()}`, "_blank", "noopener");
  showToast("Opening Gmail. Letter copied too.");
}

async function copyLetter() {
  await copyText(buildLetter(), "Letter copied.");
}

function previewLetter() {
  $("previewGreeting").textContent = `Hi ${fields.herName.value.trim() || defaults.herName},`;
  $("previewSubject").textContent = fields.subject.value.trim() || defaults.subject;
  $("previewBody").textContent = fields.letter.value.trim();
  $("previewSignoff").textContent = fields.yourName.value.trim() || defaults.yourName;
  $("letterDialog").showModal();
  burstFlowers("bouquet", 18);
}

function renderSlide() {
  const gallery = $("thumbStrip");
  if (!gallery) return;

  const photos = getGalleryPhotos();

  if (!photos.length) {
    const palettes = [
      ["#5e2c98", "#cc84dc", "#f3a56f"],
      ["#291b57", "#9b4fd8", "#ff9bc7"],
      ["#41226f", "#f2a36b", "#ffd9a4"],
      ["#4d168f", "#b077e8", "#2b183f"],
      ["#32185f", "#e189cf", "#ffbc7b"],
      ["#6f4bc2", "#e3b8ff", "#f7d98b"]
    ];
    gallery.innerHTML = palettes
      .map((colors, index) => {
        const style = `--a:${colors[0]};--b:${colors[1]};--c:${colors[2]};`;
        return `<button type="button" class="photo-placeholder" style="${style}" aria-label="Add memory ${index + 1}" data-placeholder="${index}"></button>`;
      })
      .join("");
    return;
  }

  state.currentSlide = ((state.currentSlide % photos.length) + photos.length) % photos.length;
  gallery.innerHTML = photos
    .map((src, index) => `<button type="button" aria-label="Show photo ${index + 1}" data-index="${index}"><img src="${src}" alt=""></button>`)
    .join("");
}

function nextSlide(direction = 1) {
  if (!getGalleryPhotos().length) return;
  state.currentSlide += direction;
  renderSlide();
}

function setPlaying(isPlaying) {
  state.playing = isPlaying;
  const playButton = $("playSlideBtn");
  if (playButton) {
    playButton.textContent = isPlaying ? "Pause" : "Play";
    playButton.setAttribute("aria-label", isPlaying ? "Pause slideshow" : "Play slideshow");
  }
  window.clearInterval(state.timer);
  if (isPlaying) {
    state.timer = window.setInterval(() => nextSlide(1), 4200);
  }
}

function addPhotos(files) {
  const readers = [...files].slice(0, 12).map((file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  });

  Promise.all(readers).then((images) => {
    state.customPhotos = [...state.customPhotos, ...images].slice(-18);
    localStorage.setItem("ldr.customPhotos", JSON.stringify(state.customPhotos));
    renderSlide();
    setPlaying(true);
    showToast("Photos added.");
  });
}

function clearPhotos() {
  state.customPhotos = [];
  state.currentSlide = 0;
  localStorage.removeItem("ldr.customPhotos");
  localStorage.removeItem("ldr.photos");
  renderSlide();
  showToast("Photos cleared.");
}

function burstFlowers(kind = "rose", count = 26) {
  const layer = $("flowerLayer");
  const palettes = {
    rose: ["#b46cff", "#cfb0ff", "#5b2b86"],
    tulip: ["#8d63d8", "#c38cff", "#f0b55f"],
    daisy: ["#ffffff", "#e2d2ff", "#b46cff"],
    hibiscus: ["#ff4f87", "#ff8bb0", "#7c2db3", "#ffd1dc"],
    sunflower: ["#ffd447", "#f2a900", "#6f4a1f", "#8fc66d"],
    bouquet: ["#b46cff", "#8d63d8", "#ffffff", "#8fc6a2", "#f0b55f", "#ff4f87", "#ffd447"]
  };
  const colors = palettes[kind] || palettes.rose;

  for (let index = 0; index < count; index += 1) {
    const flower = document.createElement("span");
    flower.className = "floating-flower";
    flower.style.setProperty("--left", `${Math.random() * 100}%`);
    flower.style.setProperty("--size", `${28 + Math.random() * 34}px`);
    flower.style.setProperty("--duration", `${4.4 + Math.random() * 2.6}s`);
    flower.style.setProperty("--turn", `${Math.random() * 180}deg`);
    flower.style.setProperty("--petal", colors[Math.floor(Math.random() * colors.length)]);
    flower.style.animationDelay = `${Math.random() * 0.9}s`;
    layer.appendChild(flower);
    flower.addEventListener("animationend", () => flower.remove());
  }
}

function setPrompt() {
  const prompt = prompts[Math.floor(Math.random() * prompts.length)];
  fields.letter.value = `${prompt}\n\n${fields.letter.value}`;
  saveField("letter");
  fields.letter.focus();
}

Object.keys(fields).forEach((key) => {
  loadField(key);
  fields[key].addEventListener("input", () => saveField(key));
});

applyInviteFromUrl();

if ($("todayText")) {
  $("todayText").textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).format(new Date());
}

$("sendEmailBtn").addEventListener("click", openEmail);
$("gmailBtn").addEventListener("click", openGmail);
$("inviteBtn").addEventListener("click", copyInviteLink);
$("copyBtn").addEventListener("click", copyLetter);
$("previewBtn").addEventListener("click", previewLetter);
$("closeDialogBtn").addEventListener("click", () => $("letterDialog").close());
$("newPromptBtn").addEventListener("click", setPrompt);
$("flowerBurstBtn").addEventListener("click", () => burstFlowers("bouquet"));
$("photoInput").addEventListener("change", (event) => addPhotos(event.target.files));
$("clearPhotosBtn").addEventListener("click", clearPhotos);
$("flowerShortcutBtn").addEventListener("click", () => burstFlowers("bouquet", 34));
$("thumbStrip").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-index]");
  if (!button) {
    showToast("Add your own photos to make this memory yours.");
    return;
  }
  state.currentSlide = Number(button.dataset.index);
  fields.letter.value = `${fields.letter.value.trim()}\n\nI tucked one of our favorite photos into this letter.`;
  saveField("letter");
  showToast("Photo memory added to the letter.");
});

document.querySelectorAll("[data-flower]").forEach((button) => {
  button.addEventListener("click", () => burstFlowers(button.dataset.flower));
});

updateTitle();
renderSlide();
setPlaying(true);
