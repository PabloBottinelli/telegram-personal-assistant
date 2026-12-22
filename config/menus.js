const BOT_MENUS = {
  main: {
    text: "🏠 Asistente personal\n\n¿Qué querés hacer?",
    buttons: [
      [
        { text: "💸 Movimientos", callback_data: "menu:movements" },
        { text: "💳 Tarjetas", callback_data: "menu:cards" }
      ],
      [
        { text: "🤝 Deudas", callback_data: "menu:debts" },
        { text: "📊 Consultas", callback_data: "menu:queries" }
      ],
      [
        { text: "⏰ Recordatorios", callback_data: "menu:reminders" },
        { text: "🎁 Promociones", callback_data: "menu:promotions" }
      ]
    ]
  },
  movements: {
    text: "💸 Movimientos\n\nSeleccioná una opción:",
    buttons: [
      [
        { text: "📋 Gastos", callback_data: "cmd:GASTOS" },
        { text: "📋 Ingresos", callback_data: "cmd:INGRESOS" }
      ],
      [
        { text: "➕ Nuevo gasto", callback_data: "expense:start" },
        { text: "➕ Nuevo ingreso", callback_data: "help:INGRESO" }
      ],
      [{ text: "⬅️ Menú principal", callback_data: "menu:main" }]
    ]
  },
  cards: {
    text: "💳 Tarjetas\n\nSeleccioná una opción:",
    buttons: [
      [
        { text: "💳 Mis tarjetas", callback_data: "cmd:TARJETAS" },
        { text: "📅 Fechas", callback_data: "cmd:FECHAS" }
      ],
      [
        { text: "🧾 Resúmenes", callback_data: "cmd:RESUMEN" },
        { text: "📋 Gastos TC", callback_data: "cmd:GASTOS TC" }
      ],
      [{ text: "➕ Nuevo gasto TC", callback_data: "help:TC" }],
      [{ text: "⬅️ Menú principal", callback_data: "menu:main" }]
    ]
  },
  debts: {
    text: "🤝 Deudas\n\nSeleccioná una opción:",
    buttons: [
      [
        { text: "📋 Deudas", callback_data: "cmd:DEUDAS" },
        { text: "👥 Deudores", callback_data: "cmd:DEUDORES" }
      ],
      [{ text: "💵 Pagos", callback_data: "cmd:PAGOS" }],
      [{ text: "➕ Nueva deuda", callback_data: "help:DEUDA" }],
      [{ text: "⬅️ Menú principal", callback_data: "menu:main" }]
    ]
  },
  queries: {
    text: "📊 Consultas\n\nSeleccioná una opción:",
    buttons: [
      [
        { text: "📈 Totales", callback_data: "help:TOTALES" },
        { text: "♻️ Reintegros", callback_data: "cmd:REINTEGROS" }
      ],
      [{ text: "🏷 Categorías", callback_data: "cmd:CATEGORIAS" }],
      [{ text: "⬅️ Menú principal", callback_data: "menu:main" }]
    ]
  },
  reminders: {
    text: "⏰ Recordatorios\n\nSeleccioná una opción:",
    buttons: [
      [{ text: "➕ Crear recordatorio", callback_data: "help:RECORDATORIO" }],
      [{ text: "⬅️ Menú principal", callback_data: "menu:main" }]
    ]
  },
  promotions: {
    text: "🎁 Promociones\n\nSeleccioná una opción:",
    buttons: [
      [{ text: "🔍 Buscar promociones", callback_data: "help:PROMOS" }],
      [{ text: "⬅️ Menú principal", callback_data: "menu:main" }]
    ]
  }
};
