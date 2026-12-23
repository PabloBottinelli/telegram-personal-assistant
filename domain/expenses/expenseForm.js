function startExpenseForm_(chatId, messageId) {
  const state = {
    flow: "EXPENSE_FORM",
    step: "EDITING",
    messageId,

    view: "summary",
    awaitingInput: true,
    inputField: "basic",

    data: {
      monto: null,
      detalle: "",
      metodo: ""
    }
  };

  saveState_(chatId, state);
  renderExpenseForm_(chatId, state);
}

function renderExpenseForm_(chatId, state) {
  const { monto, detalle, metodo } = state.data;

  const hasBasicData = monto !== null && Boolean(detalle);

  const text = [
    "💸 NUEVO GASTO",
    "",
    `💰 Monto: ${monto ?? "Pendiente"}`,
    `📝 Detalle: ${detalle || "Pendiente"}`,
    `💳 Medio: ${metodo || "Pendiente"}`,
    "🏷️ Categoría: Pendiente",
    ""
  ];

  const buttons = [];

  if (state.view === "methods") {
    text.push("Seleccioná el medio de pago:");

    buttons.push(
      [
        {
          text: "💵 Efectivo",
          callback_data: "expense:method:cash"
        },
        {
          text: "🏦 Transferencia",
          callback_data: "expense:method:transfer"
        }
      ],
      [
        {
          text: "✏️ Otro",
          callback_data: "expense:method:other"
        }
      ],
      [
        {
          text: "⬅️ Volver",
          callback_data: "expense:back"
        }
      ]
    );
  } else {
    if (state.awaitingInput) {
      text.push(
        state.inputField === "method"
          ? "✍️ Escribí el medio de pago."
          : "✍️ Escribí monto; detalle\nEjemplo: 12500; Supermercado"
      );
    }

    if (hasBasicData && !state.awaitingInput) {
      buttons.push([
        {
          text: "✏️ Editar monto y detalle",
          callback_data: "expense:input"
        }
      ]);
    }

    buttons.push([
      {
        text: metodo
          ? "💳 Cambiar medio de pago"
          : "💳 Medio de pago",
        callback_data: "expense:methods"
      }
    ]);

    buttons.push([
      {
        text: "❌ Cancelar",
        callback_data: "expense:cancel"
      }
    ]);
  }

  editTelegramMessage_(
    chatId,
    state.messageId,
    text.join("\n"),
    { inline_keyboard: buttons }
  );
}

function handleExpenseFormCallback_(update) {
  const { chatId, messageId, callbackId } = update;

  const action = String(update.data || "")
    .slice("expense:".length);

  if (action === "start") {
    answerTelegramCallback_(callbackId);

    statesReset(chatId);
    startExpenseForm_(chatId, messageId);

    return;
  }

  const state = loadState_(chatId);

  if (!state || state.flow !== "EXPENSE_FORM" || String(state.messageId) !== String(messageId)) {
    answerTelegramCallback_(callbackId,"Este formulario ya no está activo.");
    return;
  }

  const methods = {
    cash: "Efectivo",
    transfer: "Transferencia"
  };

  const validActions = [
    "cancel",
    "input",
    "methods",
    "back",
    "method:other",
    ...Object.keys(methods).map(key => `method:${key}`)
  ];

  if (!validActions.includes(action)) {
    answerTelegramCallback_(callbackId, "Opción no disponible.");
    return;
  }

  answerTelegramCallback_(callbackId);

  switch (action) {
    case "cancel":
      statesReset(chatId);

      editTelegramMessage_(
        chatId,
        messageId,
        "❌ Registro cancelado.",
        {
          inline_keyboard: [[
            {
              text: "💸 Movimientos",
              callback_data: "menu:movements"
            }
          ]]
        }
      );

      return;

    case "input":
      state.view = "summary";
      state.awaitingInput = true;
      state.inputField = "basic";
      break;

    case "methods":
      state.view = "methods";
      break;

    case "back":
      state.view = "summary";
      break;

    case "method:other":
      state.view = "summary";
      state.awaitingInput = true;
      state.inputField = "method";
      break;

    default:
      if (action.startsWith("method:")) {
        const methodKey = action.slice("method:".length);

        state.data.metodo = methods[methodKey];
        state.view = "summary";

        const hasBasicData =
          state.data.monto !== null &&
          Boolean(state.data.detalle);

        state.awaitingInput = !hasBasicData;
        state.inputField = "basic";
      }
  }

  saveState_(chatId, state);
  renderExpenseForm_(chatId, state);
}

function handleExpenseFormText_(chatId, message, state) {
  if (!state.awaitingInput) {
    sendTelegram("Seleccioná una opción del formulario para continuar.");
    return;
  }

  const text = String(message || "").trim();
  const errors = [];

  if (state.inputField === "method") {
    const metodo = validateMethodInput(text, errors);

    if (errors.length === 0) {
      state.data.metodo = metodo;
    }
  } else {
    const separatorIndex = text.indexOf(";");

    if (separatorIndex === -1) {
      sendTelegram("⚠️ Formato incorrecto. Escribí: monto; detalle");
      return;
    }

    const amountText = text.slice(0, separatorIndex).trim();
    const detailText = text.slice(separatorIndex + 1).trim();

    const monto = validateAmountInput(amountText, errors);
    const detalle = validateDetailInput(detailText, errors);

    if (errors.length === 0) {
      state.data.monto = monto;
      state.data.detalle = detalle;
    }
  }

  if (errors.length > 0) {
    sendTelegram(
      MSG_ERRORS.ERRORES_PREFIX + errors.join("\n")
    );
    return;
  }

  const hasBasicData =
    state.data.monto !== null &&
    Boolean(state.data.detalle);

  state.awaitingInput = !hasBasicData;
  state.inputField = "basic";
  state.view = "summary";

  saveState_(chatId, state);
  renderExpenseForm_(chatId, state);
}