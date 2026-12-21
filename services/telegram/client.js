const TELEGRAM_MESSAGE_MAX_LENGTH = 4000;

function sendTelegram(text, replyMarkup = null) {
  const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
  const messages = splitTelegramMessage_(String(text || ""), TELEGRAM_MESSAGE_MAX_LENGTH);

  for (let i = 0; i < messages.length; i++) {
    const payload = {
      chat_id: TELEGRAM_CHAT_ID,
      text: messages[i]
    };

    // Si el texto se divide, el teclado aparece solo en el último bloque.
    if (replyMarkup && i === messages.length - 1) {
      payload.reply_markup = JSON.stringify(replyMarkup);
    }

    UrlFetchApp.fetch(url, { method: "post", payload });
  }
}

function editTelegramMessage_(chatId, messageId, text, replyMarkup) {
  const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/editMessageText`;
  const payload = {
    chat_id: chatId,
    message_id: messageId,
    text,
    reply_markup: JSON.stringify(replyMarkup)
  };

  UrlFetchApp.fetch(url, { method: "post", payload });
}

function answerTelegramCallback_(callbackId, text = "") {
  const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/answerCallbackQuery`;
  const payload = { callback_query_id: callbackId };

  if (text) payload.text = text;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = UrlFetchApp.fetch(url, {
        method: "post",
        payload,
        muteHttpExceptions: true
      });
      const status = typeof response?.getResponseCode === "function"
        ? response.getResponseCode()
        : 200;

      if (status >= 200 && status < 300) return true;

      Logger.log(`Telegram answerCallbackQuery: HTTP ${status}.`);
      return false;
    } catch (error) {
      if (attempt === 0) {
        if (typeof Utilities.sleep === "function") Utilities.sleep(250);
        continue;
      }

      Logger.log("Telegram answerCallbackQuery: no se pudo confirmar el botón.");
      return false;
    }
  }

  return false;
}

function splitTelegramMessage_(text, maxLength) {
  if (text.length <= maxLength) {
    return [text];
  }

  const blocks = text.split("\n\n");
  const messages = [];
  let current = "";

  for (const block of blocks) {
    const candidate = current ? `${current}\n\n${block}` : block;

    if (candidate.length <= maxLength) {
      current = candidate;
      continue;
    }

    if (current) {
      messages.push(current);
      current = "";
    }

    if (block.length <= maxLength) {
      current = block;
      continue;
    }

    const parts = splitLongBlock_(block, maxLength);
    messages.push(...parts.slice(0, -1));
    current = parts[parts.length - 1];
  }

  if (current) {
    messages.push(current);
  }

  return messages;
}

function splitLongBlock_(text, maxLength) {
  const lines = text.split("\n");
  const parts = [];
  let current = "";

  for (const line of lines) {
    const candidate = current ? `${current}\n${line}` : line;

    if (candidate.length <= maxLength) {
      current = candidate;
      continue;
    }

    if (current) {
      parts.push(current);
      current = "";
    }

    if (line.length <= maxLength) {
      current = line;
      continue;
    }

    for (let start = 0; start < line.length; start += maxLength) {
      parts.push(line.slice(start, start + maxLength));
    }
  }

  if (current) {
    parts.push(current);
  }

  return parts;
}
