const moment = require("moment-timezone");

function buildLocalAssistantResponse(command, timezone = "Asia/Kolkata") {
  const text = String(command || "").trim();
  const lower = text.toLowerCase();
  const compact = lower.replace(/\s+/g, " ");

  if (!text) {
    return {
      type: "general",
      targetUrl: "",
      userinput: "",
      response: "I did not catch that command.",
    };
  }

  if (/^(open|launch|start)\s+(the\s+)?youtube\b/.test(compact)) {
    return { type: "youtube-open", targetUrl: "https://www.youtube.com", userinput: "youtube", response: "Opening YouTube." };
  }

  if (/^(open|launch|start)\s+(the\s+)?(google|search)\b/.test(compact)) {
    return { type: "open-url", targetUrl: "https://www.google.com", userinput: "google", response: "Opening Google." };
  }

  if (/^(open|launch|start)\s+github\b/.test(compact)) {
    return { type: "open-url", targetUrl: "https://github.com", userinput: "github", response: "Opening GitHub." };
  }

  if (/^(open|launch|start)\s+stackoverflow\b/.test(compact)) {
    return { type: "open-url", targetUrl: "https://stackoverflow.com", userinput: "stackoverflow", response: "Opening Stack Overflow." };
  }

  if (/^(play|put on|queue)\b/.test(compact) || /\b(song|music|beats|lofi|video)\b/.test(compact)) {
    const cleaned = text
      .replace(/^((play|put on|queue)\s+(the\s+)?)/i, "")
      .replace(/\b(on|in|from)\s+(youtube|yt)\b/i, "")
      .replace(/\b(song|music|video)\b/gi, "")
      .trim();

    return {
      type: "youtube-play",
      targetUrl: "",
      userinput: cleaned || "lofi beats",
      response: `Playing ${cleaned || "lofi beats"}.`,
    };
  }

  if (/\b(joke|funny)\b/.test(compact)) {
    return {
      type: "general",
      targetUrl: "",
      userinput: "",
      response: "Why don't scientists trust atoms? Because they make up everything!",
    };
  }

  if (/\bwhat(?:'s| is)?\s+the\s+time\b/.test(compact) || /\btime\b/.test(compact)) {
    return {
      type: "get-time",
      targetUrl: "",
      userinput: "",
      response: moment().tz(timezone).format("hh:mm A"),
    };
  }

  if (/\bwhat(?:'s| is)?\s+the\s+date\b/.test(compact) || /\bdate\b/.test(compact)) {
    return {
      type: "get-date",
      targetUrl: "",
      userinput: "",
      response: moment().tz(timezone).format("YYYY-MM-DD"),
    };
  }

  if (/\bday\b/.test(compact)) {
    return {
      type: "get-day",
      targetUrl: "",
      userinput: "",
      response: moment().tz(timezone).format("dddd"),
    };
  }

  return {
    type: "general",
    targetUrl: "",
    userinput: text,
    response: `I heard "${text}".`,
  };
}

module.exports = { buildLocalAssistantResponse };