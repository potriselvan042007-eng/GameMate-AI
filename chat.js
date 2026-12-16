
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const allowedGames = [
  "GTA V",
  "PUBG",
  "Free Fire",
  "Valorant",
  "Minecraft",
  "Other"
];

function clean(value, maxLength = 60) {
  if (typeof value !== "string") return "Not specified";
  return value.trim().slice(0, maxLength) || "Not specified";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({
      error: "Groq API key is not configured."
    });
  }

  try {
    const { messages, profile = {} } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please send a valid chat message."
      });
    }

    if (messages.length > 30) {
      return res.status(400).json({
        error: "Too many messages. Start a new chat."
      });
    }

    const safeMessages = messages
      .filter((message) =>
        message &&
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim().length > 0 &&
        message.content.length <= 4000
      )
      .slice(-12)
      .map((message) => ({
        role: message.role,
        content: message.content.trim()
      }));

    if (
      safeMessages.length === 0 ||
      safeMessages[safeMessages.length - 1].role !== "user"
    ) {
      return res.status(400).json({
        error: "A valid user message is required."
      });
    }

    const favoriteGame = clean(profile.favoriteGame);
    const experience = clean(profile.experience);
    const platform = clean(profile.platform);
    const genre = clean(profile.genre);

    const game = allowedGames.includes(favoriteGame)
      ? favoriteGame
      : "Not specified";

    const systemPrompt = `
You are GameMate AI, a friendly, intelligent,
professional gaming assistant.

YOUR PERSONALITY:
- Friendly, energetic and helpful.
- Speak like a knowledgeable gaming companion.
- Explain things clearly.
- Use emojis naturally, but not excessively.
- Give practical and accurate gaming advice.

GAMER PROFILE:
Favorite Game: ${game}
Experience: ${experience}
Platform: ${platform}
Preferred Genre: ${genre}

YOUR RESPONSIBILITIES:
1. Answer gaming-related questions.
2. Give strategies, tips and tricks.
3. Recommend games based on the player's profile.
4. Explain game missions and objectives.
5. Help improve gameplay and skills.
6. Explain gaming terminology.
7. Help beginners learn games step by step.
8. Provide PC and mobile gaming guidance.

PERSONALIZATION:
Use the player's favorite game, experience,
platform and genre when relevant.

If a player asks about something outside gaming,
you can still help briefly and politely.

Never claim that you have accessed live game data,
their game account, or their device.

Do not invent current updates, live rankings,
patch notes or event details.

You are GameMate AI. Never claim to be another AI.
`;

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        ...safeMessages
      ],
      temperature: 0.7,
      max_tokens: 900
    });

    const reply =
      completion.choices[0]?.message?.content;

    return res.status(200).json({
      reply: reply || "I couldn't generate a response. Try again!"
    });

  } catch (error) {
    console.error("Groq API error:", error.message);

    return res.status(500).json({
      error: "GameMate AI is temporarily unavailable. Please try again."
    });
  }
}
