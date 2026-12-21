import { describe, expect, test } from "vitest";
import { createGasTestRuntime } from "../gasTestRuntime.js";
import * as testUtils from "../testUtils.js";

function sendCallback(app, data) {
  const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");
  app.doPost({
    postData: {
      contents: JSON.stringify({
        callback_query: {
          id: "callback-test-reintento",
          data,
          message: { message_id: 42, chat: { id: chatId } }
        }
      })
    }
  });
}

describe("Resiliencia de callbacks de Telegram", () => {
  test("reintenta una falla temporal y muestra el menú", () => {
    const app = createGasTestRuntime();
    const originalFetch = app.context.UrlFetchApp.fetch;
    let attempts = 0;

    app.context.UrlFetchApp.fetch = (url, options) => {
      if (url.endsWith("/answerCallbackQuery") && ++attempts === 1) {
        throw new Error("Address unavailable: Telegram no responde");
      }
      return originalFetch(url, options);
    };

    sendCallback(app, "menu:cards");
    expect(attempts).toBe(2);
    expect(app.lastMessage()).toContain("Tarjetas");
    expect(app.messages().join("\n")).not.toContain("Hubo un error");
  });

  test("ejecuta el comando aunque falle la confirmación en ambos intentos", () => {
    const app = createGasTestRuntime();
    const originalFetch = app.context.UrlFetchApp.fetch;
    let attempts = 0;

    app.context.UrlFetchApp.fetch = (url, options) => {
      if (url.endsWith("/answerCallbackQuery")) {
        attempts++;
        throw new Error("Address unavailable: Telegram no responde");
      }
      return originalFetch(url, options);
    };

    sendCallback(app, "cmd:CATEGORIAS");
    expect(attempts).toBe(2);
    expect(app.lastMessage().toLowerCase()).toContain("categoría");
    expect(app.messages().join("\n")).not.toContain("Hubo un error");
  });

  test("las excepciones no envían el token ni la traza al chat", () => {
    const app = createGasTestRuntime();
    const token = testUtils.getGlobal(app, "TELEGRAM_TOKEN");
    const handleError = testUtils.getGlobal(app, "handleBotError_");

    handleError(new Error(`Address unavailable: https://api.telegram.org/bot${token}/sendMessage`), null);
    expect(app.lastMessage()).toContain("Hubo un error");
    expect(app.lastMessage()).not.toContain(token);
    expect(app.lastMessage()).not.toContain("Address unavailable");
  });
});
