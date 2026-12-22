import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { FakeSpreadsheet } from "./fakeSheets.js";
import { createInstrumenter } from "istanbul-lib-instrument";

const COVERAGE_ENABLED = process.env.npm_lifecycle_event === "coverage";
const PROJECT_ROOT = path.resolve(".");
const COVERAGE_EXCLUDED = new Set(["services/triggers/triggersMain.js"]);

const FILES_TO_LOAD = [
  "config/messages.js",
  "config/env.example.js",
  "config/sheets.js",
  "config/commands.js",
  "config/menus.js",

  "domain/items/itemFormatter.js",
  "domain/items/itemRepository.js",
  "domain/items/itemService.js",
  "domain/items/itemConfig.js",
  "domain/items/itemFlow.js",
  "domain/items/itemCommand.js",

  "domain/categories/categoryCommand.js",
  "domain/categories/categoryFlow.js",
  "domain/categories/categoryService.js",

  "domain/refunds/refundCommand.js",
  "domain/refunds/refundFlow.js",
  "domain/refunds/refundFormatter.js",
  "domain/refunds/refundService.js",

  "domain/reminders/reminderCommand.js",
  "domain/reminders/reminderConfig.js",
  "domain/reminders/reminderFlow.js",
  "domain/reminders/reminderFormatter.js",
  "domain/reminders/reminderMapper.js",
  "domain/reminders/reminderParser.js",
  "domain/reminders/reminderRepository.js",
  "domain/reminders/reminderScheduler.js",
  "domain/reminders/reminderService.js",
  "domain/reminders/reminderValidator.js",

  "domain/cardStatement/cardStatementCalculator.js",
  "domain/cardStatement/cardStatementCommand.js",
  "domain/cardStatement/cardStatementFormatter.js",
  "domain/cardStatement/cardStatementPolicy.js",
  "domain/cardStatement/cardStatementService.js",

  "domain/totals/totalsCalculator.js",
  "domain/totals/totalsCommand.js",
  "domain/totals/totalsFormatter.js",
  "domain/totals/totalsParser.js",
  "domain/totals/totalsService.js",

  "domain/triggers/bestCard.js",
  "domain/triggers/cardClose.js",
  "domain/triggers/expirationsAlerts.js",
  "domain/triggers/refunds.js",

  "domain/creditCards/creditCardMapper.js",
  "domain/creditCards/creditCardParser.js",
  "domain/creditCards/creditCardValidator.js",
  "domain/creditCards/creditCardRepository.js",
  "domain/creditCards/creditCardService.js",
  "domain/creditCards/creditCardCommand.js",
  "domain/creditCards/creditCardFlow.js",
  "domain/creditCards/creditCardFormat.js",

  "domain/promotions/promotionFormatter.js",
  "domain/promotions/promotionCommand.js",

  "domain/creditCardExpenses/creditCardExpenseCommand.js",
  "domain/creditCardExpenses/creditCardExpenseFlow.js",
  "domain/creditCardExpenses/creditCardExpenseMapper.js",
  "domain/creditCardExpenses/creditCardExpenseParser.js",
  "domain/creditCardExpenses/creditCardExpenseRepository.js",
  "domain/creditCardExpenses/creditCardExpenseService.js",
  "domain/creditCardExpenses/creditCardExpenseValidator.js",
  "domain/creditCardExpenses/creditCardExpenseFormatter.js",

  "domain/debtPayments/debtPaymentCommand.js",
  "domain/debtPayments/debtPaymentFlow.js",
  "domain/debtPayments/debtPaymentMapper.js",
  "domain/debtPayments/debtPaymentParser.js",
  "domain/debtPayments/debtPaymentRepository.js",
  "domain/debtPayments/debtPaymentService.js",
  "domain/debtPayments/debtPaymentValidator.js",
  "domain/debtPayments/debtPaymentFormatter.js",

  "domain/debts/debtCommand.js",
  "domain/debts/debtMapper.js",
  "domain/debts/debtFlow.js",
  "domain/debts/debtParser.js",
  "domain/debts/debtRepository.js",
  "domain/debts/debtFormatter.js",
  "domain/debts/debtService.js",
  "domain/debts/debtValidator.js",

  "domain/debtors/debtorCommand.js",
  "domain/debtors/debtorFlow.js",
  "domain/debtors/debtorService.js",

  "domain/expenses/expenseCommand.js",
  "domain/expenses/expenseMapper.js",
  "domain/expenses/expenseParser.js",
  "domain/expenses/expenseRepository.js",
  "domain/expenses/expenseService.js",
  "domain/expenses/expenseValidator.js",
  "domain/expenses/expenseFlow.js",
  "domain/expenses/expenseFormatter.js",
  "domain/expenses/expenseForm.js",

  "domain/incomes/incomeCommand.js",
  "domain/incomes/incomeMapper.js",
  "domain/incomes/incomeParser.js",
  "domain/incomes/incomeRepository.js",
  "domain/incomes/incomeService.js",
  "domain/incomes/incomeValidator.js",
  "domain/incomes/incomeFlow.js",
  "domain/incomes/incomeFormatter.js",

  "services/sheets/helpers.js",
  "services/telegram/client.js",
  "services/triggers/triggersMain.js",
  "services/promotions/promotionService.js",

  "shared/numbers.js",
  "shared/dates.js",
  "shared/coins.js",
  "shared/ids.js",
  "shared/inputValidators.js",
  "shared/parsers.js",
  "shared/entityHelper.js",
  "shared/listing.js",

  "app/states.js",
  "app/menuRouter.js",
  "app/commandRouter.js",
  "app/errorHandler.js",
  "app/main.js",
  "app/stateRouter.js",
  "app/updateParser.js",
  "app/commandHelpers.js",
];

const SOURCE_CACHE = new Map();

const instrumenter = COVERAGE_ENABLED ? createInstrumenter({ coverageVariable: "__coverage__", compact: false, esModules: false }) : null;

function getSourceCode_(file) {
  const abs = path.join(PROJECT_ROOT, file);
  const { mtimeMs, size } = fs.statSync(abs);

  const cached = SOURCE_CACHE.get(file);

  if (cached && cached.mtimeMs === mtimeMs && cached.size === size) {
    return cached.code;
  }

  const source = fs.readFileSync(abs, "utf8");
  const coveragePath = file.replace(/\\/g, "/");

  const code = COVERAGE_ENABLED && !COVERAGE_EXCLUDED.has(coveragePath) ? instrumenter.instrumentSync(source, coveragePath) : source;

  SOURCE_CACHE.set(file, { mtimeMs, size, code });

  return code;
}

export function createGasTestRuntime() {
  const spreadsheet = new FakeSpreadsheet();
  const telegramOutbox = [];
  const props = new Map();
  const sharedCoverage = globalThis.__coverage__ || (globalThis.__coverage__ = {});
  let uuidCounter = 0;

  const context = {
    console,

    __coverage__: sharedCoverage,

    SpreadsheetApp: {
      getActive: () => spreadsheet,

      openById: (id) => {
        if (id !== "TEST_SPREADSHEET_ID") {
          throw new Error("Spreadsheet ID incorrecto.");
        }

        return spreadsheet;
      }
    },

    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: key => props.get(String(key)) ?? null,
        setProperty: (key, value) => {
          props.set(String(key), String(value));
        },
        deleteProperty: key => {
          props.delete(String(key));
        },
        deleteAllProperties: () => {
          props.clear();
        }
      })
    },

    UrlFetchApp: {
      fetch: (_url, payload) => {
        telegramOutbox.push(String(payload?.payload?.text ?? ""));
        return { getContentText: () => "" };
      }
    },

    Utilities: {
      formatDate: (date, _tz, format) => {
        const d = new Date(date);

        const pad = n => String(n).padStart(2, "0");

        const yyyy = d.getFullYear();
        const MM = pad(d.getMonth() + 1);
        const dd = pad(d.getDate());
        const HH = pad(d.getHours());
        const mm = pad(d.getMinutes());
        const ss = pad(d.getSeconds());

        return format
          .replace("yyyy", yyyy)
          .replace("MM", MM)
          .replace("dd", dd)
          .replace("HH", HH)
          .replace("mm", mm)
          .replace("ss", ss);
      },
      getUuid: () => {
        uuidCounter += 1;

        const suffix = String(uuidCounter).padStart(8, "0");

        return `${suffix}-bbbb-cccc-dddd-eeeeeeeeeeee`;
      }
    },

    Session: {
      getScriptTimeZone: () => "America/Argentina/Buenos_Aires"
    },

    Logger: {
      log: console.log
    },

    LockService: {
      getScriptLock: () => ({
        tryLock: () => true,
        waitLock: () => { },
        releaseLock: () => { }
      })
    },

    ScriptApp: {
      WeekDay: {
        SUNDAY: "SUNDAY",
        MONDAY: "MONDAY",
        TUESDAY: "TUESDAY",
        WEDNESDAY: "WEDNESDAY",
        THURSDAY: "THURSDAY",
        FRIDAY: "FRIDAY",
        SATURDAY: "SATURDAY"
      },

      getProjectTriggers: () => [],
      deleteTrigger: () => { },

      newTrigger: () => ({
        timeBased: () => ({
          atHour: () => ({
            everyDays: () => ({
              create: () => ({})
            }),
            onWeekDay: () => ({
              create: () => ({})
            })
          }),
          everyDays: () => ({
            create: () => ({})
          }),
          everyHours: () => ({
            create: () => ({})
          }),
          everyMinutes: () => ({
            create: () => ({})
          }),
          onWeekDay: () => ({
            atHour: () => ({
              create: () => ({})
            }),
            create: () => ({})
          })
        })
      })
    },

    Date,
    JSON,
    String,
    Number,
    Boolean,
    Math,
    Map,
    Set,
    Array,
    Object,
    RegExp,
    parseInt,
    parseFloat,
    isFinite,
    isNaN
  };

  context.global = context;
  context.globalThis = context;
  vm.createContext(context);

  for (const file of FILES_TO_LOAD) {
    const code = getSourceCode_(file);
    const coveragePath = file.replace(/\\/g, "/");

    vm.runInContext(code, context, {
      filename: coveragePath
    });
  }

  seedAllSheets(context, spreadsheet);

  return {
    context,
    spreadsheet,
    telegramOutbox,
    props,

    sendMessage(text) {
      const telegramChatId = vm.runInContext("TELEGRAM_CHAT_ID", context);

      const event = {
        postData: {
          contents: JSON.stringify({
            message: {
              text,
              chat: {
                id: telegramChatId
              }
            }
          })
        }
      };

      context.doPost(event);
    },

    doPost(event) {
      context.doPost(event);
    },

    lastMessage() {
      return telegramOutbox.at(-1) ?? "";
    },

    sheetRows(sheetName) {
      const sheet = spreadsheet.getSheetByName(sheetName);
      if (!sheet) throw new Error(`No existe la fake sheet: ${sheetName}`);

      return sheet.values.slice(1).filter(row =>
        row.some(v => String(v ?? "").trim() !== "")
      );
    },

    appendRows(sheetName, rows) {
      const sheet = spreadsheet.getSheetByName(sheetName);
      if (!sheet) throw new Error(`No existe la fake sheet: ${sheetName}`);

      for (const row of rows) {
        sheet.values.push(row);
      }
    },

    dumpSheets() {
      for (const [name, sheet] of spreadsheet.sheets.entries()) {
        console.log("SHEET:", name);
        console.log(sheet.values);
      }
    },

    messages() {
      return telegramOutbox;
    },

    lastMessages(count) {
      return telegramOutbox.slice(-count);
    },
  };
}

function getGlobal_(context, name) {
  return vm.runInContext(name, context);
}

function seedAllSheets(context, spreadsheet) {
  const configNames = [
    "SHEET_GASTOS",
    "SHEET_INGRESOS",
    "SHEET_CUOTAS",
    "SHEET_CATEGORIAS",
    "SHEET_TARJETAS",
    "SHEET_RECORDATORIOS",
    "SHEET_DEUDAS",
    "SHEET_PAGOS_DEUDAS",
    "SHEET_DEUDORES"
  ];

  for (const configName of configNames) {
    const config = getGlobal_(context, configName);

    if (!config) {
      throw new Error(`No se encontró la configuración de hoja: ${configName}`);
    }

    const headers = config.headers || config.header || config.columns || [];

    spreadsheet.insertSheet(config.name, headers);
  }
}