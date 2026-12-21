function handleBotError_(err, chatId) {
  const token = String(TELEGRAM_TOKEN || "");
  const details = String(err?.stack || err?.message || err);
  Logger.log(token ? details.split(token).join("[TOKEN_OCULTO]") : details);

  if (chatId != null) {
    statesReset(chatId);
  }

  try {
    sendTelegram(MSG_ERRORS.ERROR_GENERIC + "No se pudo completar la operación. Intentá nuevamente.");
  } catch (notificationError) {
    Logger.log("No se pudo enviar el aviso de error a Telegram.");
  }
}