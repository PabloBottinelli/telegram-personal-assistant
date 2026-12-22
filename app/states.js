function loadState_(chatId) {
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty(chatId);
  if (!raw) return null;

  const isoRe = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  return JSON.parse(raw, (k, v) => (typeof v === "string" && isoRe.test(v)) ? new Date(v) : v);
}

function saveState_(chatId, st) {
  PropertiesService.getScriptProperties().setProperty(chatId, JSON.stringify(st));
}

function statesReset(chatId) {
  PropertiesService.getScriptProperties().deleteProperty(chatId);
}

function cancelCurrentState_(chatId) {
  statesReset(chatId);
  sendTelegram("Operación cancelada.");
}

function getStateHandlers_() {
  return {
    CREATE_EXPENSE: {
      WAITING_CATEGORY: ExpenseFlow.handleCategoryStep,
      WAITING_DEBTOR: ExpenseFlow.handleDebtorStep,
    },

    CREATE_INCOME: {
      WAITING_CATEGORY: IncomeFlow.handleCategoryStep,
    },

    CREATE_CREDIT_EXPENSE: {
      WAITING_CATEGORY: CreditCardExpenseFlow.handleCategoryStep,
      WAITING_METHOD: CreditCardExpenseFlow.handleMethodStep,
      WAITING_DEBTOR: CreditCardExpenseFlow.handleDebtorStep
    },

    CREATE_REMINDER: {
      WAITING_TYPE: ReminderFlow.handleType,
      WAITING_WEEKDAY: ReminderFlow.handleWeekday,
      WAITING_MULTI_WEEKDAYS: ReminderFlow.handleMultiWeekdays,
      WAITING_EVERY_N_DAYS: ReminderFlow.handleEveryNDays,
      WAITING_MONTH_DAY: ReminderFlow.handleMonthDay,
      WAITING_ONCE_DATE: ReminderFlow.handleOnceDate,
      WAITING_TIME: ReminderFlow.handleTime
    },

    CREATE_DEBT: {
      WAITING_DEBTOR: DebtFlow.handleDebtorStep
    },

    MARK_REFUND: {
      WAITING_INDEX: RefundFlow.handleIndexStep
    },

    PAY_DEBT: {
      WAITING_DEBTOR: DebtPaymentFlow.handleDebtorStep,
      WAITING_DEBT_TO_PAY: DebtPaymentFlow.handleDebtToPayStep
    },

    CHANGE_CARD_DATE: {
      WAITING_CARD: CreditCardFlow.handleCardStep
    },

    EDIT_CATEGORY: {
      WAITING_CATEGORY: CategoryFlow.handleEditCategoryStep,
      WAITING_NEW_NAME: CategoryFlow.handleNameStep
    },

    DELETE_CATEGORY: {
      WAITING_CATEGORY: CategoryFlow.handleDeleteCategoryStep,
      WAITING_REPLACE_CATEGORY: CategoryFlow.handleReplaceCategoryStep
    },

    DELETE_DEBTOR: {
      WAITING_DEBTOR: DebtorFlow.handleDeleteDebtorStep
    },

    EDIT_DEBTOR: {
      WAITING_DEBTOR: DebtorFlow.handleEditDebtorStep,
      WAITING_NEW_NAME: DebtorFlow.handleNameStep
    },

    EXPENSE_FORM: {
      EDITING: handleExpenseFormText_
    },
  };
}