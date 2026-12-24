function startExpenseForm_(chatId, messageId) {
  const state = {
    flow: "EXPENSE_FORM",
    step: "EDITING",
    messageId,

    view: "summary",
    awaitingInput: true,
    inputField: "basic",
    categoryPage: 0,

    data: {
      monto: null,
      detalle: "",
      metodo: "",
      categoria: ""
    }
  };

  saveState_(chatId, state);
  renderExpenseForm_(chatId, state);
}

function renderExpenseForm_(chatId, state) {
  const { monto, detalle, metodo, categoria } = state.data;

  const hasBasicData = monto !== null && Boolean(detalle);

  const text = [
    "💸 NUEVO GASTO",
    "",
    `💰 Monto: ${monto ?? "Pendiente"}`,
    `📝 Detalle: ${detalle || "Pendiente"}`,
    `💳 Medio: ${metodo || "Pendiente"}`,
    `🏷️ Categoría: ${categoria || "Pendiente"}`,
    ""
  ];

  const buttons = [];

  if (state.view === "categories") {
    const categories = ItemRepository.getAllFrom(SHEET_CATEGORIAS.name);
    const pageSize = 6;
    const totalPages = Math.max(1, Math.ceil(categories.length / pageSize));
    const page = Math.min(state.categoryPage, totalPages - 1);
    const start = page * pageSize;

    text.push(categories.length ? "Seleccioná una categoría:" : "No hay categorías disponibles.");

    categories.slice(start, start + pageSize).forEach((name, index) => {
      buttons.push([{
        text: name.slice(0, 40),
        callback_data: `expense:category:${start + index}`
      }]);
    });

    if (totalPages > 1) {
      const navigation = [];
      if (page > 0) navigation.push({
        text: "◀️ Anterior",
        callback_data: `expense:page:${page - 1}`
      });
      if (page < totalPages - 1) navigation.push({
        text: "Siguiente ▶️",
        callback_data: `expense:page:${page + 1}`
      });
      buttons.push(navigation);
    }

    buttons.push([{ text: "⬅️ Volver", callback_data: "expense:back" }]);
  } else if (state.view === "methods") {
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

    buttons.push([{
      text: categoria ? "🏷️ Cambiar categoría" : "🏷️ Seleccionar categoría",
      callback_data: "expense:categories"
    }]);

    if (isExpenseFormComplete_(state.data) && !state.awaitingInput) {
      buttons.push([
        {
          text: "💾 Guardar gasto",
          callback_data: "expense:save"
        }
      ]);
    }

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

  if (action === "save") {
    handleExpenseFormSave_(chatId, messageId, callbackId);
    return;
  }

  const state = loadState_(chatId);

  if (!state || state.flow !== "EXPENSE_FORM" || String(state.messageId) !== String(messageId)) {
    answerTelegramCallback_(callbackId, "Este formulario ya no está activo.");
    return;
  }

  const methods = {
    cash: "Efectivo",
    transfer: "Transferencia"
  };

  const categoryIndex = /^category:\d+$/.test(action) ? Number(action.slice(9)) : null;
  const pageIndex = /^page:\d+$/.test(action) ? Number(action.slice(5)) : null;

  const validActions = [
    "cancel",
    "input",
    "methods",
    "back",
    "method:other",
    "categories",
    ...Object.keys(methods).map(key => `method:${key}`)
  ];

  if (!validActions.includes(action) && categoryIndex === null && pageIndex === null) {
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

    case "back": {
      state.view = "summary";
      const hasBasicData = state.data.monto !== null && Boolean(state.data.detalle);
      if (hasBasicData) {
        state.awaitingInput = false;
        state.inputField = "basic";
      }
      break;
    }

    case "method:other":
      state.view = "summary";
      state.awaitingInput = true;
      state.inputField = "method";
      break;

    case "categories":
      state.view = "categories";
      state.categoryPage = 0;
      break;

    default:
      if (categoryIndex !== null) {
        if (state.view !== "categories") return;
        const categories = ItemRepository.getAllFrom(SHEET_CATEGORIAS.name);
        if (categoryIndex >= categories.length) return;
        state.data.categoria = categories[categoryIndex];
        state.view = "summary";
        const hasBasicData = state.data.monto !== null && Boolean(state.data.detalle);
        state.awaitingInput = !hasBasicData;
        state.inputField = "basic";
      } else if (pageIndex !== null) {
        if (state.view !== "categories") return;
        const count = ItemRepository.getAllFrom(SHEET_CATEGORIAS.name).length;
        const totalPages = Math.max(1, Math.ceil(count / 6));
        if (pageIndex >= totalPages) return;
        state.categoryPage = pageIndex;
      } else if (action.startsWith("method:")) {
        if (state.view !== "methods") return;
        const methodKey = action.slice("method:".length);
        state.data.metodo = methods[methodKey];
        state.view = "summary";
        const hasBasicData = state.data.monto !== null && Boolean(state.data.detalle);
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

function isExpenseFormComplete_(data) {
  return (
    data.monto !== null &&
    Boolean(data.detalle) &&
    Boolean(data.metodo) &&
    Boolean(data.categoria)
  );
}

function buildExpenseInputFromForm_(data) {
  return {
    fecha: "-",
    monto: String(data.monto),
    moneda: "ARS",
    metodo: data.metodo,
    detalle: data.detalle,
    tipo: "-",
    ahorro: "0",
    reintegrado: "-"
  };
}

function handleExpenseFormSave_(chatId, messageId, callbackId) {
  const lock =
    typeof LockService !== "undefined" && typeof LockService.getScriptLock === "function"
      ? LockService.getScriptLock()
      : null;

  if (lock && !lock.tryLock(5000)) {
    answerTelegramCallback_(callbackId, "Ya se está procesando el guardado.");
    return;
  }

  try {
    const state = loadState_(chatId);

    if (!state || state.flow !== "EXPENSE_FORM" || String(state.messageId) !== String(messageId)) {
      answerTelegramCallback_(callbackId, "Este formulario ya no está activo.");
      return;
    }

    if (state.view !== "summary" || state.awaitingInput || !isExpenseFormComplete_(state.data)) {
      answerTelegramCallback_(callbackId, "Completá todos los campos antes de guardar.");
      return;
    }

    const validation = ExpenseValidator.validate(buildExpenseInputFromForm_(state.data));

    if (!validation.ok) {
      answerTelegramCallback_(callbackId, "Hay datos inválidos para guardar.");
      sendTelegram(MSG_ERRORS.ERRORES_PREFIX + validation.errors.join("\n"));
      return;
    }

    const expense = {
      ...validation.value,
      categoria: state.data.categoria
    };

    answerTelegramCallback_(callbackId);

    const isAjenoCategory = String(expense.categoria || "").trim().toLowerCase() === "ajeno";

    if (isAjenoCategory) {
      saveState_(chatId, {
        flow: "CREATE_EXPENSE",
        step: "WAITING_DEBTOR",
        data: expense,
        timestamp: Date.now()
      });

      editTelegramMessage_(
        chatId,
        messageId,
        [
          "👥 Gasto ajeno listo para registrar",
          "",
          `💰 Monto: ${fmtMoney_(expense.moneda, expense.monto)}`,
          `📝 Detalle: ${expense.detalle}`,
          `💳 Medio: ${expense.metodo}`,
          `🏷️ Categoría: ${expense.categoria}`,
          "",
          "Elegí el deudor en el mensaje siguiente."
        ].join("\n"),
        {
          inline_keyboard: [[
            { text: "💸 Movimientos", callback_data: "menu:movements" }
          ]]
        }
      );

      DebtorCommand.sendSelectionListWithCreateOption();
      return;
    }

    const gastoId = ExpenseService.create(expense);
    statesReset(chatId);

    editTelegramMessage_(
      chatId,
      messageId,
      [
        "✅ Gasto registrado",
        "",
        `ID: ${gastoId}`,
        ExpenseFormatter.formatTransaction({
          ...expense,
          medio: expense.metodo
        })
      ].join("\n"),
      {
        inline_keyboard: [[
          { text: "➕ Nuevo gasto", callback_data: "expense:start" },
          { text: "💸 Movimientos", callback_data: "menu:movements" }
        ]]
      }
    );
  } finally {
    if (lock) lock.releaseLock();
  }
}