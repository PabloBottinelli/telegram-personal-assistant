function parseTelegramUpdate_(e) {
  const contents = JSON.parse(e.postData.contents);
  const callback = contents.callback_query;

  if (callback) {
    const chatId = String(callback.message?.chat?.id || "");
    if (!chatId || !callback.id) return null;

    return {
      type: "callback",
      chatId,
      callbackId: callback.id,
      messageId: callback.message?.message_id,
      data: callback.data,
      raw: contents
    };
  }

  const rawText = contents.message?.text;
  const text = rawText?.trim();
  const chatId = String(contents.message?.chat?.id || "");

  if (!text || !chatId) return null;

  return { type: "message", chatId, text, rawText, raw: contents };
}
