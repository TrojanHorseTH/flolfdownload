
const $ = (id) => document.getElementById(id);

const STORAGE_KEY = "flolf_mail_v1";
const THEME_KEY = "flolf_theme";

const demoEmails = [
  {
    id: 1,
    from: "Alex Morgan",
    email: "alex@example.com",
    subject: "Welcome to your new inbox!",
    body: "Hey!\n\nWelcome to flolf.download. This is your new email experience.\n\nWe're keeping things simple, fast and organised.\n\nEnjoy!\n\nThe flolf team",
    time: "10:42",
    folder: "Inbox",
    unread: true,
    starred: true
  },
  {
    id: 2,
    from: "Jamie Wilson",
    email: "jamie@example.com",
    subject: "Project update",
    body: "Hi!\n\nJust wanted to send over an update on the project. Everything is going well.\n\nSpeak soon!",
    time: "09:15",
    folder: "Inbox",
    unread: true,
    starred: false
  },
  {
    id: 3,
    from: "Microsoft",
    email: "notifications@example.com",
    subject: "Your monthly account summary",
    body: "Here is your monthly account summary.\n\nThanks for using our services.",
    time: "Yesterday",
    folder: "Inbox",
    unread: false,
    starred: false
  },
  {
    id: 4,
    from: "Taylor Smith",
    email: "taylor@example.com",
    subject: "A quick question",
    body: "Hey,\n\nAre you free to have a quick chat sometime this week?\n\nThanks!",
    time: "Yesterday",
    folder: "Inbox",
    unread: false,
    starred: false
  },
  {
    id: 5,
    from: "Flolf Support",
    email: "support@example.com",
    subject: "Your account is ready",
    body: "Your demo account is ready to explore.\n\nThis is sample content for the flolf.download interface.",
    time: "Monday",
    folder: "Inbox",
    unread: false,
    starred: true
  }
];

let emails = loadEmails();
let drafts = loadDrafts();
let currentFolder = "Inbox";
let currentFilter = "all";
let selectedId = null;
let sortNewest = true;

function loadEmails() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : demoEmails;
  } catch {
    return demoEmails;
  }
}

function loadDrafts() {
  try {
    return JSON.parse(localStorage.getItem("flolf_drafts")) || [];
  } catch {
    return [];
  }
}

function saveEmails() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(emails));
}

function saveDrafts() {
  localStorage.setItem("flolf_drafts", JSON.stringify(drafts));
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function initials(name) {
  return name.split(" ").map(x => x[0]).join("").slice(0, 2).toUpperCase();
}

function toast(message) {
  const element = $("toast");
  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 2500);
}

function getFolderEmails() {
  let list = emails.filter(email => {
    if (currentFolder === "Starred") return email.starred;
    if (currentFolder === "Drafts") return false;
    return email.folder === currentFolder;
  });

  if (currentFolder === "Drafts") {
    return drafts.map(draft => ({
      ...draft,
      id: "draft-" + draft.id,
      from: "Draft",
      subject: draft.subject || "(No subject)",
      preview: draft.body || "No message content",
      time: draft.time,
      isDraft: true
    }));
  }

  const query = $("searchInput").value.toLowerCase().trim();

  if (query) {
    list = list.filter(email =>
      `${email.from} ${email.email} ${email.subject} ${email.body}`
        .toLowerCase().includes(query)
    );
  }

  if (currentFilter === "unread") {
    list = list.filter(email => email.unread);
  }

  if (currentFilter === "read") {
    list = list.filter(email => !email.unread);
  }

  return list;
}

function render() {
  const list = getFolderEmails();

  if (sortNewest) {
    list.sort((a, b) => Number(b.id) - Number(a.id));
  }

  $("currentFolder").textContent = currentFolder;
  $("heading").textContent = currentFolder;
  $("subheading").textContent =
    currentFolder === "Inbox"
      ? "Your messages, all in one place."
      : `Viewing your ${currentFolder.toLowerCase()} messages.`;

  $("inboxCount").textContent = emails.filter(
    email => email.folder === "Inbox" && email.unread
  ).length;

  $("draftCount").textContent = drafts.length;

  $("emptyState").hidden = list.length > 0;
  $("mailList").innerHTML = "";

  list.forEach(email => {
    const item = document.createElement("div");

    item.className =
      "mail-item" +
      (email.unread ? " unread" : "") +
      (selectedId === email.id ? " selected" : "");

    item.innerHTML = `
      <div class="mail-avatar">${escapeHTML(initials(email.from))}</div>

      <div class="mail-details">
        <div class="mail-topline">
          <span class="sender">${escapeHTML(email.from)}</span>
          <span class="mail-time">${escapeHTML(email.time)}</span>
        </div>

        <div class="subject">${escapeHTML(email.subject)}</div>
        <div class="preview">${escapeHTML(email.preview || email.body)}</div>
      </div>

      ${email.isDraft ? "" : `
        <button class="star-btn ${email.starred ? "starred" : ""}"
          aria-label="Toggle star">
          <i class="${email.starred ? "fa-solid" : "fa-regular"} fa-star"></i>
        </button>
      `}
    `;

    item.addEventListener("click", () => {
      if (email.isDraft) {
        const draft = drafts.find(d => "draft-" + d.id === email.id);
        if (draft) openCompose(draft);
        return;
      }

      openEmail(email.id);
    });

    const starButton = item.querySelector(".star-btn");

    if (starButton) {
      starButton.addEventListener("click", event => {
        event.stopPropagation();
        toggleStar(email.id);
      });
    }

    $("mailList").appendChild(item);
  });

  if (selectedId !== null && !emails.find(e => e.id === selectedId)) {
    selectedId = null;
    renderReader();
  }
}

function openEmail(id) {
  const email = emails.find(item => item.id === id);
  if (!email) return;

  email.unread = false;
  selectedId = id;

  saveEmails();
  render();
  renderReader();

  if (window.innerWidth <= 1050) {
    $("reader").classList.add("mobile-open");
  }
}

function renderReader() {
  const email = emails.find(item => item.id === selectedId);

  if (!email) {
    $("reader").innerHTML = `
      <div class="reader-empty">
        <i class="fa-regular fa-envelope"></i>
        <h3>Select an email</h3>
        <p>Choose a message to read it here.</p>
      </div>
    `;
    return;
  }

  $("reader").innerHTML = `
    <div class="reader-content">
      <div class="reader-actions">
        <button id="backBtn"><i class="fa-solid fa-arrow-left"></i> Back</button>
        <button id="archiveBtn"><i class="fa-solid fa-box-archive"></i> Archive</button>
        <button id="deleteBtn"><i class="fa-regular fa-trash-can"></i> Delete</button>
      </div>

      <h2>${escapeHTML(email.subject)}</h2>

      <div class="reader-sender">
        <div class="mail-avatar">${escapeHTML(initials(email.from))}</div>
        <div class="reader-sender-info">
          <strong>${escapeHTML(email.from)}</strong>
          <p>${escapeHTML(email.email)}</p>
        </div>
      </div>

      <div class="reader-body">${escapeHTML(email.body)}</div>

      <div class="reader-actions">
        <button id="replyBtn">
          <i class="fa-solid fa-reply"></i> Reply
        </button>
        <button id="forwardBtn">
          <i class="fa-solid fa-share"></i> Forward
        </button>
      </div>
    </div>
  `;

  $("backBtn").onclick = () => {
    $("reader").classList.remove("mobile-open");
  };

  $("archiveBtn").onclick = () => moveEmail(email.id, "Archive");
  $("deleteBtn").onclick = () => moveEmail(email.id, "Trash");

  $("replyBtn").onclick = () => {
    openCompose({
      to: email.email,
      subject: "Re: " + email.subject,
      body: "\n\n---------- Original message ----------\n" + email.body
    });
  };

  $("forwardBtn").onclick = () => {
    openCompose({
      subject: "Fwd: " + email.subject,
      body: "\n\n---------- Forwarded message ----------\n" + email.body
    });
  };
}

function toggleStar(id) {
  const email = emails.find(item => item.id === id);
  if (!email) return;

  email.starred = !email.starred;
  saveEmails();
  render();
}

function moveEmail(id, folder) {
  const email = emails.find(item => item.id === id);
  if (!email) return;

  email.folder = folder;
  selectedId = null;

  saveEmails();
  render();
  renderReader();

  toast(folder === "Trash" ? "Email moved to bin" : "Email archived");
}

function changeFolder(folder) {
  currentFolder = folder;
  currentFilter = "all";
  selectedId = null;

  $("reader").classList.remove("mobile-open");

  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.toggle("active", item.dataset.folder === folder);
  });

  document.querySelectorAll(".filter").forEach(item => {
    item.classList.toggle("active", item.dataset.filter === "all");
  });

  render();
  renderReader();

  $("sidebar").classList.remove("open");
}

// FOLDER NAVIGATION

document.querySelectorAll(".nav-item").forEach(item => {
  item.addEventListener("click", () => {
    changeFolder(item.dataset.folder);
  });
});

// FILTERS

document.querySelectorAll(".filter").forEach(item => {
  item.addEventListener("click", () => {
    currentFilter = item.dataset.filter;

    document.querySelectorAll(".filter").forEach(button => {
      button.classList.toggle("active", button === item);
    });

    selectedId = null;
    render();
    renderReader();
  });
});

// SEARCH

$("searchInput").addEventListener("input", () => {
  selectedId = null;
  render();
  renderReader();
});

// THEME

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);

  $("themeBtn").innerHTML = theme === "dark"
    ? '<i class="fa-regular fa-moon"></i>'
    : '<i class="fa-regular fa-sun"></i>';
}

setTheme(localStorage.getItem(THEME_KEY) || "dark");

$("themeBtn").onclick = () => {
  const next = document.documentElement.dataset.theme === "dark"
    ? "light"
    : "dark";

  setTheme(next);
};

// SORT AND REFRESH

$("sortBtn").onclick = () => {
  sortNewest = !sortNewest;
  render();
  toast(sortNewest ? "Newest first" : "Oldest first");
};

$("refreshBtn").onclick = () => {
  render();
  toast("Inbox refreshed");
};

// MOBILE MENU

$("menuBtn").onclick = () => {
  $("sidebar").classList.toggle("open");
};

// COMPOSE

function openCompose(draft = {}) {
  $("recipient").value = draft.to || "";
  $("subject").value = draft.subject || "";
  $("messageBody").value = draft.body || "";

  $("composeModal").classList.add("open");
  $("recipient").focus();
}

function closeCompose(save = true) {
  if (save) {
    const to = $("recipient").value;
    const subject = $("subject").value;
    const body = $("messageBody").value;

    if (to || subject || body) {
      drafts.push({
        id: Date.now(),
        to,
        subject,
        body,
        time: new Date().toLocaleTimeString()
      });

      saveDrafts();
    }
  }

  $("composeModal").classList.remove("open");
  $("composeForm").reset();
  render();
}

$("composeBtn").onclick = () => openCompose();
$("emptyCompose").onclick = () => openCompose();

$("closeCompose").onclick = () => closeCompose();

$("composeModal").addEventListener("click", event => {
  if (event.target === $("composeModal")) {
    closeCompose();
  }
});

// SEND EMAIL
// Demo mode only: this saves a local sent-message record.
// Connect a backend before enabling real email delivery.

$("composeForm").addEventListener("submit", event => {
  event.preventDefault();

  const recipient = $("recipient").value.trim();
  const subject = $("subject").value.trim();
  const body = $("messageBody").value.trim();

  if (!recipient || !subject || !body) return;

  const newEmail = {
    id: Date.now(),
    from: "Flolf User",
    email: "user@flolf.download",
    to: recipient,
    subject,
    body,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    }),
    folder: "Sent",
    unread: false,
    starred: false
  };

  emails.push(newEmail);
  saveEmails();

  $("composeModal").classList.remove("open");
  $("composeForm").reset();

  render();
  toast("Demo email saved to Sent");
});

// DISCARD DRAFT

$("discardDraft").onclick = () => {
  $("composeModal").classList.remove("open");
  $("composeForm").reset();
  toast("Message discarded");
};

// KEYBOARD SHORTCUTS

document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("searchInput").focus();
  }

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") {
    event.preventDefault();
    openCompose();
  }

  if (event.key === "Escape") {
    $("composeModal").classList.remove("open");
    $("sidebar").classList.remove("open");
    $("reader").classList.remove("mobile-open");
  }
});

// INITIALISE

render();
renderReader();
