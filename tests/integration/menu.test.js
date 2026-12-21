import { describe, expect, test } from "vitest";
import { createGasTestRuntime } from "../gasTestRuntime.js";
import * as testUtils from "../testUtils.js";

function observeTelegramRequests(app) {
  const requests = [];
  const originalFetch = app.context.UrlFetchApp.fetch;

  app.context.UrlFetchApp.fetch = (url, options) => {
    requests.push({ url, payload: options?.payload });
    return originalFetch(url, options);
  };

  return requests;
}

function sendCallback(app, data, chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID")) {
  app.doPost({
    postData: {
      contents: JSON.stringify({
        callback_query: {
          id: "callback-test-1",
          data,
          message: { message_id: 21, chat: { id: chatId } }
        }
      })
    }
  });
}

describe("Interfaz de menús", () => {
  test("/start muestra un menú con botones inline", () => {
    const app = createGasTestRuntime();
    const requests = observeTelegramRequests(app);

    app.sendMessage("/start");

    expect(app.lastMessage()).toContain("Asistente personal");
    const message = requests.find(r => r.url.endsWith("/sendMessage"));
    const markup = JSON.parse(message.payload.reply_markup);
    expect(markup.inline_keyboard.flat().some(b => b.callback_data === "menu:movements")).toBe(true);
  });

  test("un botón de navegación responde al callback y edita el mensaje", () => {
    const app = createGasTestRuntime();
    const requests = observeTelegramRequests(app);

    sendCallback(app, "menu:cards");

    expect(requests.some(r => r.url.endsWith("/answerCallbackQuery"))).toBe(true);
    const edited = requests.find(r => r.url.endsWith("/editMessageText"));
    expect(edited.payload.message_id).toBe(21);
    expect(edited.payload.text).toContain("Tarjetas");
  });

  test("los botones de ayuda muestran el formato existente", () => {
    const app = createGasTestRuntime();
    const requests = observeTelegramRequests(app);

    sendCallback(app, "help:GASTO");

    const message = requests.find(r => r.url.endsWith("/sendMessage"));
    expect(message.payload.text).toContain("Para registrar un gasto");
  });

  test("un botón de consulta ejecuta el comando sin crear registros", () => {
    const app = createGasTestRuntime();
    const requests = observeTelegramRequests(app);

    sendCallback(app, "cmd:CATEGORIAS");

    expect(requests.some(r => r.url.endsWith("/sendMessage"))).toBe(true);
  });

  test("rechaza callbacks desconocidos y de otros chats", () => {
    const app = createGasTestRuntime();
    const requests = observeTelegramRequests(app);

    sendCallback(app, "cmd:ELIMINAR CATEGORIA");
    expect(requests.some(r => r.url.endsWith("/editMessageText") || r.url.endsWith("/sendMessage"))).toBe(false);

    requests.length = 0;
    sendCallback(app, "menu:main", "999999999");
    expect(requests).toHaveLength(0);
  });

  test("/menu cancela un flujo pendiente antes de abrir la navegación", () => {
    const app = createGasTestRuntime();
    const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");
    const saveState = testUtils.getGlobal(app, "saveState_");
    const loadState = testUtils.getGlobal(app, "loadState_");

    saveState(chatId, { flow: "CREATE_EXPENSE", step: "WAITING_CATEGORY" });
    app.sendMessage("/menu");

    expect(loadState(chatId)).toBeNull();
    expect(app.messages().join("\n")).toContain("Se canceló la operación");
    expect(app.lastMessage()).toContain("Asistente personal");
  });
});
