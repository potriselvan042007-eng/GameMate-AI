
const messagesElement = document.getElementById("messages");
const input = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const typing = document.getElementById("typing");
const welcome = document.getElementById("welcome");

let conversation = [];
let isLoading = false;

const STORAGE_KEY = "gamemate_chat";
const PROFILE_KEY = "gamemate_profile";

// LOAD PROFILE

function loadProfile() {
  try {
    const profile = JSON.parse(
      localStorage.getItem(PROFILE_KEY) || "{}"
    );

    if (profile.favoriteGame) {
      document.getElementById("favoriteGame").value =
        profile.favoriteGame;
    }

    if (profile.experience) {
      document.getElementById("experience").value =
        profile.experience;
    }

    if (profile.platform) {
      document.getElementById("platform").value =
        profile.platform;
    }

    if (profile.genre) {
      document.getElementById("genre").value =
        profile.genre;
    }
  } catch (error) {
    console.error("Profile loading failed:", error);
  }
}

// GET PROFILE

function getProfile() {
  return {
    favoriteGame:
      document.getElementById("favoriteGame").value,

    experience:
      document.getElementById("experience").value,

    platform:
      document.getElementById("platform").value,

    genre:
      document.getElementById("genre").value
  };
}

// SAVE PROFILE

document.getElementById("saveProfile").addEventListener(
  "click",
  () => {
    const profile = getProfile();

    localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify(profile)
    );

    document.getElementById("profileStatus").textContent =
      "✓ Gamer profile saved successfully!";

    setTimeout(() => {
      document.getElementById("profileStatus").textContent = "";
    }, 3000);
  }
);

// CREATE MESSAGE

function addMessage(role, content) {
  const message = document.createElement("div");
  message.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "👤" : "🎮";

  const text = document.createElement("div");
  text.className = "message-content";

  // textContent prevents HTML/script injection
  text.textContent = content;

  message.appendChild(avatar);
  message.appendChild(text);

  messagesElement.appendChild(message);

  scrollToBottom();
}

// SCROLL

function scrollToBottom() {
  const section = document.querySelector(".chat-section");

  section.scrollTop = section.scrollHeight;
}

// SAVE CHAT

function saveChat() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(conversation.slice(-12))
    );
  } catch (error) {
    console.error("Chat saving failed:", error);
  }
}

// LOAD CHAT

function loadChat() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (!Array.isArray(saved)) return;

    conversation = saved.filter(
      item =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string"
    ).slice(-12);

    conversation.forEach(item => {
      addMessage(item.role, item.content);
    });

    if (conversation.length > 0) {
      welcome.hidden = true;
    }

  } catch (error) {
    console.error("Chat history loading failed:", error);
    conversation = [];
  }
}

// SHOW TYPING

function setLoading(value) {
  isLoading = value;

  typing.hidden = !value;
  sendBtn.disabled = value;

  scrollToBottom();
}

// SEND MESSAGE

async function sendMessage(text) {
  if (isLoading) return;

  const message = text.trim();

  if (!message) return;

  if (message.length > 4000) {
    alert("Please keep your message under 4000 characters.");
    return;
  }

  welcome.hidden = true;

  // Add user message
  addMessage("user", message);

  conversation.push({
    role: "user",
    content: message
  });

  input.value = "";
  input.style.height = "auto";

  setLoading(true);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        messages: conversation.slice(-12),
        profile: getProfile()
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Unable to connect to GameMate AI."
      );
    }

    if (!data.reply) {
      throw new Error("The AI returned an empty response.");
    }

    // Add AI response
    conversation.push({
      role: "assistant",
      content: data.reply
    });

    addMessage("assistant", data.reply);

    saveChat();

  } catch (error) {
    console.error("Chat error:", error);

    addMessage(
      "assistant",
      "⚠️ " + error.message +
      "\n\nPlease check your internet connection and try again."
    );

  } finally {
    setLoading(false);
    input.focus();
  }
}

// SEND BUTTON

sendBtn.addEventListener("click", () => {
  sendMessage(input.value);
});

// ENTER TO SEND

input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage(input.value);
  }
});

// AUTO RESIZE TEXTAREA

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height =
    Math.min(input.scrollHeight, 120) + "px";
});

// QUICK PROMPTS

document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => {
    sendMessage(button.dataset.prompt);
  });
});

// NEW CHAT

function newChat() {
  if (isLoading) return;

  conversation = [];

  localStorage.removeItem(STORAGE_KEY);

  messagesElement.replaceChildren();

  welcome.hidden = false;

  input.value = "";
  input.focus();
}

document.getElementById("newChatBtn").addEventListener(
  "click",
  newChat
);

document.getElementById("homeBtn").addEventListener(
  "click",
  newChat
);

// INITIALIZE

loadProfile();
loadChat();

console.log("🎮 GameMate AI initialized successfully!");
