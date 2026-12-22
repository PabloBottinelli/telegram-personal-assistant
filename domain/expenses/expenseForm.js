function startExpenseForm_(chatId, messageId) {
  const state = {
    flow: "EXPENSE_FORM",
    step: "EDITING",
    messageId,
    awaitingInput: true,
    data: {
      monto: null,
      detalle: ""
    }
  };

  saveState_(chatId, state);
  renderExpenseForm_(chatId, state);
}

function renderExpenseForm_(chatId, state) {
  const { monto, detalle } = state.data;

  const hasBasicData = monto !== null && Boolean(detalle);

  const text = [
    "💸 NUEVO GASTO",
    "",
    `💰 Monto: ${monto ?? "Pendiente"}`,
    `📝 Detalle: ${detalle || "Pendiente"}`,
    "💳 Medio: Pendiente",
    "🏷️ Categoría: Pendiente",
    "",
    state.awaitingInput
      ? "✍️ Escribí el monto y el detalle separados por ;\n\nEjemplo: 12500; Supermercado"
      : "✅ Monto y detalle cargados."
  ].join("\n");

  const buttons = [];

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
      text: "❌ Cancelar",
      callback_data: "expense:cancel"
    }
  ]);

  editTelegramMessage_(
    chatId,
    state.messageId,
    text,
    { inline_keyboard: buttons }
  );
}

function handleExpenseFormCallback_(update) {
  const { chatId, messageId, callbackId } = update;

  const action = String(update.data || "").slice("expense:".length);

  const validActions = ["start", "input", "cancel"];

  if (!validActions.includes(action)) {
    answerTelegramCallback_(callbackId, "Opción no disponible.");
    return;
  }

  if (action === "start") {
    answerTelegramCallback_(callbackId);

    statesReset(chatId);
    startExpenseForm_(chatId, messageId);
    return;
  }

  const state = loadState_(chatId);

  if (!state || state.flow !== "EXPENSE_FORM" || String(state.messageId) !== String(messageId)) {
    answerTelegramCallback_(callbackId, "Este formulario ya no está activo.");
    return;
  }

  answerTelegramCallback_(callbackId);

  if (action === "cancel") {
    statesReset(chatId);

    editTelegramMessage_(
      chatId,
      messageId,
      "❌ Registro cancelado.",
      {
        inline_keyboard: [
          [
            {
              text: "💸 Movimientos",
              callback_data: "menu:movements"
            }
          ]
        ]
      }
    );

    return;
  }

  if (action === "input") {
    if (state.awaitingInput) return;

    state.awaitingInput = true;

    saveState_(chatId, state);
    renderExpenseForm_(chatId, state);
  }
}

function handleExpenseFormText_(chatId, message, state) {
  const text = String(message || "").trim();

  const separatorIndex = text.indexOf(";");

  if (separatorIndex === -1) {
    sendTelegram("⚠️ Formato incorrecto. Escribí: monto; detalle");
    return;
  }

  const amountText = text.slice(0, separatorIndex).trim();

  const detailText = text.slice(separatorIndex + 1).trim();

  const errors = [];

  const monto = validateAmountInput(amountText, errors);
  const detalle = validateDetailInput(detailText, errors);

  if (errors.length > 0) {
    sendTelegram(MSG_ERRORS.ERRORES_PREFIX + errors.join("\n"));
    return;
  }

  state.data.monto = monto;
  state.data.detalle = detalle;
  state.awaitingInput = false;

  saveState_(chatId, state);
  renderExpenseForm_(chatId, state);
}