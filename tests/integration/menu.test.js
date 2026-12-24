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

  test("el botón Nuevo gasto abre el formulario interactivo", () => {
    const app = createGasTestRuntime();
    const requests = observeTelegramRequests(app);

    sendCallback(app, "expense:start");

    const message = requests.find(r =>
      r.url.endsWith("/editMessageText")
    );

    expect(message).toBeDefined();
    expect(message.payload.text).toContain("NUEVO GASTO");

    const keyboard = JSON.parse(message.payload.reply_markup);

    expect(
      keyboard.inline_keyboard.flat().some(
        button => button.callback_data === "expense:input"
      )
    ).toBe(false);

    expect(
      keyboard.inline_keyboard.flat().some(
        button => button.callback_data === "expense:cancel"
      )
    ).toBe(true);

    const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");
    const loadState = testUtils.getGlobal(app, "loadState_");

    const state = loadState(chatId);

    expect(state.flow).toBe("EXPENSE_FORM");
    expect(state.step).toBe("EDITING");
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

  test("permite seleccionar el medio de pago mediante botones", () => {
    const app = createGasTestRuntime();

    const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");
    const loadState = testUtils.getGlobal(app, "loadState_");

    sendCallback(app, "expense:start");
    sendCallback(app, "expense:methods");
    sendCallback(app, "expense:method:cash");

    const state = loadState(chatId);

    expect(state.data.metodo).toBe("Efectivo");
    expect(state.view).toBe("summary");
    expect(state.awaitingInput).toBe(true);
  });

  test("permite cambiar el medio de pago sin perder los datos", () => {
    const app = createGasTestRuntime();

    const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");
    const loadState = testUtils.getGlobal(app, "loadState_");

    sendCallback(app, "expense:start");

    app.sendMessage("12500; Supermercado");

    sendCallback(app, "expense:methods");
    sendCallback(app, "expense:method:cash");

    sendCallback(app, "expense:methods");
    sendCallback(app, "expense:method:transfer");

    const state = loadState(chatId);

    expect(state.data.monto).toBe(12500);
    expect(state.data.detalle).toBe("Supermercado");
    expect(state.data.metodo).toBe("Transferencia");
  });

  test("selecciona una categoría sin perder los datos del gasto", () => {
    const app = createGasTestRuntime();
    const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");
    const categoriesSheet = testUtils.getGlobal(app, "SHEET_CATEGORIAS");

    app.appendRows(categoriesSheet.name, [
      ["Supermercado", "CAT-1"],
      ["Transporte", "CAT-2"]
    ]);

    sendCallback(app, "expense:start");
    app.sendMessage("12500; Compra semanal");
    sendCallback(app, "expense:methods");
    sendCallback(app, "expense:method:cash");
    sendCallback(app, "expense:categories");
    sendCallback(app, "expense:category:0");

    const state = testUtils.getGlobal(app, "loadState_")(chatId);

    expect(state.data.monto).toBe(12500);
    expect(state.data.detalle).toBe("Compra semanal");
    expect(state.data.metodo).toBe("Efectivo");
    expect(state.data.categoria).toBe("Supermercado");
    expect(state.view).toBe("summary");
  });

  test("muestra el botón Guardar recién cuando se completan todos los campos", () => {
    const app = createGasTestRuntime();
    const requests = observeTelegramRequests(app);
    testUtils.seedCategorias(app);

    const hasSaveButton = () => {
      const edits = requests.filter(r => r.url.endsWith("/editMessageText"));
      const last = edits[edits.length - 1];
      const keyboard = JSON.parse(last.payload.reply_markup);
      return keyboard.inline_keyboard.flat().some(b => b.callback_data === "expense:save");
    };

    sendCallback(app, "expense:start");
    expect(hasSaveButton()).toBe(false);

    app.sendMessage("12500; Compra semanal");
    expect(hasSaveButton()).toBe(false);

    sendCallback(app, "expense:methods");
    sendCallback(app, "expense:method:cash");
    expect(hasSaveButton()).toBe(false);

    sendCallback(app, "expense:categories");
    sendCallback(app, "expense:category:0");
    expect(hasSaveButton()).toBe(true);
  });

  test("guarda un gasto desde el menú, limpia el estado y evita duplicados", () => {
    const app = createGasTestRuntime();
    const requests = observeTelegramRequests(app);
    const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");
    testUtils.seedCategorias(app);

    sendCallback(app, "expense:start");
    app.sendMessage("12500; Compra semanal");
    sendCallback(app, "expense:methods");
    sendCallback(app, "expense:method:cash");
    sendCallback(app, "expense:categories");
    sendCallback(app, "expense:category:0");

    sendCallback(app, "expense:save");

    const gastos = testUtils.sheetObjects(app, "SHEET_GASTOS");
    expect(gastos).toHaveLength(1);
    expect(gastos[0]["Fecha"]).toBeInstanceOf(Date);
    expect(gastos[0]["Categoría"]).toBe("Super");
    expect(gastos[0]["Medio de pago"]).toBe("Efectivo");
    expect(gastos[0]["Monto"]).toBe(12500);
    expect(gastos[0]["Moneda"]).toBe("ARS");
    expect(gastos[0]["Ahorro"]).toBe(0);
    expect(gastos[0]["Detalle"]).toBe("Compra semanal");
    expect(gastos[0]["Tipo"]).toBe("-");
    expect(gastos[0]["Reintegrado?"]).toBe(true);
    expect(gastos[0]["ID"]).toMatch(/^GAS-/);

    expect(testUtils.getGlobal(app, "loadState_")(chatId)).toBeNull();

    const edits = requests.filter(r => r.url.endsWith("/editMessageText"));
    const finalEdit = edits[edits.length - 1];
    expect(finalEdit.payload.text).toContain("Gasto registrado");
    const keyboard = JSON.parse(finalEdit.payload.reply_markup);
    expect(keyboard.inline_keyboard.flat().some(b => b.callback_data === "expense:save")).toBe(false);

    // Segundo toque no duplica
    sendCallback(app, "expense:save");
    expect(testUtils.sheetObjects(app, "SHEET_GASTOS")).toHaveLength(1);
  });

  test("si se presiona Guardar con datos incompletos, no guarda ni limpia el estado", () => {
    const app = createGasTestRuntime();
    const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");

    sendCallback(app, "expense:start");
    app.sendMessage("12500; Compra semanal");
    sendCallback(app, "expense:save");

    expect(testUtils.sheetObjects(app, "SHEET_GASTOS")).toHaveLength(0);
    expect(testUtils.getGlobal(app, "loadState_")(chatId)).not.toBeNull();
  });

  test("si la categoría es Ajeno, al guardar pide deudor y crea deuda vinculada", () => {
    const app = createGasTestRuntime();
    const chatId = testUtils.getGlobal(app, "TELEGRAM_CHAT_ID");
    testUtils.seedCategorias(app);
    testUtils.seedDeudores(app);

    sendCallback(app, "expense:start");
    app.sendMessage("12500; Compra para Juan");
    sendCallback(app, "expense:methods");
    sendCallback(app, "expense:method:cash");
    sendCallback(app, "expense:categories");
    // En expenses.test.js "Ajeno" es la 2da categoría de seedCategorias (índice 1)
    sendCallback(app, "expense:category:1");
    sendCallback(app, "expense:save");

    const state = testUtils.getGlobal(app, "loadState_")(chatId);
    expect(state.flow).toBe("CREATE_EXPENSE");
    expect(state.step).toBe("WAITING_DEBTOR");

    app.sendMessage("2");

    const gastos = testUtils.sheetObjects(app, "SHEET_GASTOS");
    const deudas = testUtils.sheetObjects(app, "SHEET_DEUDAS");
    expect(gastos).toHaveLength(1);
    expect(deudas).toHaveLength(1);
    expect(gastos[0]["Categoría"]).toBe("Ajeno");
    expect(deudas[0]["Deudor"]).toBe("Juan");
    expect(deudas[0]["Gasto ID"]).toBe(gastos[0]["ID"]);
  });
});
