function isMenuCommand_(text) {
  const command = String(text || "").trim().toLowerCase();
  return command === "/start" || command === "/menu" || command === "menu" || command === "menú";
}

function clearStateForMenu_(chatId) {
  if (!loadState_(chatId)) return false;

  statesReset(chatId);
  sendTelegram("↩️ Se canceló la operación que estaba en curso.");
  return true;
}

function showBotMenu_(menuKey, chatId, messageId) {
  const menu = BOT_MENUS[menuKey];
  if (!menu) throw new Error(`Menú inexistente: ${menuKey}`);

  const markup = { inline_keyboard: menu.buttons };

  if (messageId != null) {
    editTelegramMessage_(chatId, messageId, menu.text, markup);
    return;
  }

  sendTelegram(menu.text, markup);
}

function isConfiguredMenuCallback_(data) {
  return Object.values(BOT_MENUS).some(menu =>
    menu.buttons.some(row => row.some(button => button.callback_data === data))
  );
}

function handleMenuCallback_(update) {
  const data = String(update.data || "");

  if (data.startsWith("expense:")) {
    handleExpenseFormCallback_(update);
    return;
  }
  
  const allowed = isConfiguredMenuCallback_(data);

  answerTelegramCallback_(update.callbackId, allowed ? "" : "Opción no disponible.");
  if (!allowed) return;

  clearStateForMenu_(update.chatId);

  const separator = data.indexOf(":");
  const action = data.slice(0, separator);
  const value = data.slice(separator + 1);

  if (action === "menu") {
    showBotMenu_(value, update.chatId, update.messageId);
    return;
  }

  const command = COMMANDS[value];
  if (!command) throw new Error(`Comando de menú inexistente: ${value}`);

  if (action === "cmd") {
    if (!command.validLengths?.includes(1)) {
      throw new Error(`El comando ${value} requiere parámetros.`);
    }

    handleCommand_({ chatId: update.chatId, text: value, rawText: value });
    return;
  }

  if (action === "help") {
    sendTelegram(command.format_indication, {
      inline_keyboard: [[{ text: "🏠 Menú principal", callback_data: "menu:main" }]]
    });
  }
}
