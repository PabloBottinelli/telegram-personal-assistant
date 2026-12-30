<p align="center">
  <a href="README.md">🇬🇧 English</a> |
  <a href="README.es.md">🇦🇷 Español</a>
</p>

<p align="center">
  <img src="assets/telegram-personal-assistant-banner.png" alt="Telegram Personal Assistant Banner" width="100%">
</p>

![Status](https://img.shields.io/badge/STATUS-COMPLETED-4C9A2A)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=000)
![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-4285F4?logo=googleappsscript&logoColor=white)
![Telegram](https://img.shields.io/badge/Telegram-Bot-26A5E4?logo=telegram&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-Vitest-6E9F18?logo=vitest&logoColor=white)

# Version 1 — Completed

I developed this version using Google Apps Script, Google Sheets and Telegram. I currently use it to manage my personal finances, create reminders and keep track of my credit cards.

I decided to continue the project with a new architecture and different technologies. Development of the second version continues in [Personal Assistant](https://github.com/PabloBottinelli/telegram-personal-assistant-v2).

# Description

A personal assistant controlled through Telegram that integrates various modules and tools I use daily to simplify data entry and automate workflows, providing a single, easy-to-use interface.

It currently includes personal finance management tools, a reminder system and a banking promotions search module integrated with a separate project. The architecture is designed to support the gradual addition of new features without concentrating all business logic in a single module.

# Design Decisions

## Telegram as the Interface

Telegram provides an interface accessible from any device without requiring the development and maintenance of a separate frontend. This allows me to focus my development time on the assistant's tools and features.

## Google Sheets for Data Storage

For the finance and reminder modules, Google Sheets provides a simple, transparent and easily editable storage solution without requiring additional infrastructure.

Data access is encapsulated through repositories to reduce coupling between persistence and business logic.

# Features

## Personal Finance

The finance module allows me to manage different aspects of my personal finances directly from Telegram.

Its features include

- **Expense and income tracking:** Records details such as date, amount, category, description and any refund or discount. This also allows tracking refunds credited after the original purchase.
- **Credit card expense tracking:** Records the card used and the number of installments, which are later used to generate statements for each card.
- **Credit card management:** Manages cards, statement closing dates and payment due dates.
- **Credit card statements:** Calculates how much needs to be paid for each card.
- **Debt management:** Tracks debts, debtors and repayments to keep a record of money I owe or am owed.
- **Monthly totals:** Calculates monthly expenses and income.
- **Quick-entry formats:** Simplifies the registration of frequent transactions.
- **Automatic notifications:** Sends alerts for relevant events, such as credit card closing and payment due dates.

Some operations use multi-step conversational flows to request only the information needed at each stage.

For example

```text
Create income -> Select category -> Save
```

### Transaction Dates

Expenses, credit card purchases and income accept dates in `dd/mm` format. The year is omitted for convenience and determined by selecting the occurrence of the month closest to the current month, either in the past or the future.

For example, in January 2026, `31/12` corresponds to December 31, 2025.

The value `-` uses today's date. Transaction dates are stored at 12:00 PM in the project's configured time zone.

## Reminders

The assistant allows me to create reminders directly from Telegram by specifying a description, frequency and time.

It supports several scheduling options

- Weekly.
- Monthly.
- Every N days.
- One-time reminders.
- Specific days of the week.

Reminders are automatically processed using Google Apps Script triggers and sent through Telegram when scheduled.

## Banking Promotions

The assistant allows me to search for banking discounts and benefits directly from Telegram through an integration with [Banking Promotions](https://github.com/PabloBottinelli/promociones-bancarias), a separate project developed in Python.

The system collects and normalizes promotions from different Argentine banks, stores the information in Supabase and keeps it updated through automated processes.

The assistant retrieves this information through the Supabase REST API, using an RPC function to perform keyword-based searches.

Matching promotions are displayed in Telegram with relevant details, including discounts, payment methods, interest-free installments, applicable days, cashback limits, validity periods and conditions.

For example

<p align="left">
  <img src="assets/demoPromos.png" alt="Promotions module example" width="30%">
</p>

# Architecture

The project evolved from a procedural implementation into a modular architecture with clearly separated responsibilities.

```mermaid
flowchart LR
   subgraph Reminders["<b>Reminders / Notifications</b>"]
        TR["<b>Apps Script Triggers</b><br>Scheduled execution"]
        PA["<b>Automated Processing</b>"]
        T2["<b>Telegram</b><br>Sends notifications"]

        TR --> PA
        PA --> T2
   end

   subgraph Main["<b>Main Flow</b>"]
        T1["<b>Telegram</b><br>User interface"]
        W["<b>Webhook / doPost</b><br>Receives messages"]
        P["<b>Update Parser</b><br>Interprets and normalizes updates"]
        CR["<b>Command Router</b><br>Routes commands"]
        SR["<b>State Router</b><br>Manages conversational state"]
        CF["<b>Commands / Flows</b><br>Coordinate operations"]
        V["<b>Validators</b><br>Validate and normalize inputs"]
        S["<b>Services</b><br>Business logic"]
        R["<b>Repositories</b><br>Manage data access"]
        GS[("<b>Google Sheets</b><br>Data storage")]
        PS["<b>PromotionsService</b><br>Promotions search"]
        SB[("<b>Supabase</b><br>Banking promotions")]

        T1 --> W
        W --> P

        P --> CR
        P --> SR

        CR --> CF
        SR --> CF

        CF --> V
        V --> S
        S --> R
        R --> GS

        S --> PS
        PS --> SB
   end

   Main ~~~ Reminders
```

# Usage Example

Example of recording an income transaction and subsequently retrieving the stored information.

<p align="center">
  <img src="assets/demo.gif" alt="Telegram Personal Assistant demo" width="500">
</p>

# Testing

The project uses **Vitest** and a simulated Google Apps Script and Google Sheets environment to run tests locally without relying on real spreadsheets.

The test suite includes unit and integration tests for the assistant's main features.

![Statements](https://img.shields.io/badge/Statements-93.04%25-brightgreen)
![Branches](https://img.shields.io/badge/Branches-75.66%25-yellow)
![Functions](https://img.shields.io/badge/Functions-98.39%25-brightgreen)
![Lines](https://img.shields.io/badge/Lines-94.99%25-brightgreen)

The project also includes tools for comparing coverage reports before and after code changes.

# Limitations and Lessons Learned

Version 1 allowed me to manage my personal finances through Telegram and
helped me identify limitations through daily use. As the project grew,
some of the initial design decisions made new features harder to
implement and maintain.

## Financial data modeling

The first version uses the "Ajeno" category to identify expenses that
belong to someone else. This mixes expense classification with
financial responsibility and makes it difficult to categorize those
expenses by purpose.

In V2, I plan to separate categories, participants and payment
responsibility. This will support shared expenses, expenses paid by
another person and automatic debt creation based on each participant's
share.

## Discounts and refunds

Discounts and refunds share the same field in V1, making it difficult
to record both in a single transaction.

V2 will model them independently and track whether a refund has been
received. For shared expenses, the expected refund will be distributed
among participants according to their shares.

## Debt and payment management

Debt balances are updated directly in Google Sheets. Some operations,
such as deleting a debtor, can also modify outstanding balances.

In V2, I want to preserve financial history and separate person
management from debt settlement. Related changes will use database
transactions to maintain consistency.

## Credit cards and installments

V1 tracks remaining installments by updating records when a card
statement closes. This makes historical reconstruction more difficult.

For V2, I plan to improve how purchases, installments and statements
are related so that past and future obligations can be tracked more
reliably.

## Interface limitations

Telegram works well for quick entries and notifications. Reviewing,
filtering and editing large amounts of financial data is less
convenient through conversational commands.

V2 will retain the Telegram bot and introduce a web interface for
browsing and managing the same data through a shared backend.

## Storage and architecture

Google Sheets and Apps Script helped me build and use the first version
with minimal infrastructure. As the application grew, managing
relationships and coordinating writes across sheets became more complex.

V2 introduces TypeScript, NestJS, PostgreSQL and Prisma to provide
stronger data modeling, database transactions and a more independent
backend.

These lessons guide the migration to
[Personal Assistant](https://github.com/PabloBottinelli/telegram-personal-assistant-v2).

# Project Evolution

The original idea was to develop a personal finance application with its own graphical interface. During development, I decided to use Telegram as the interface to reduce the time spent on frontend development and prioritize the features I wanted to use daily.

The combination of Telegram and Google Apps Script made it possible to keep the assistant available without managing a dedicated server.

Over time, I added reminders, banking promotions search and automated tests. The architecture evolved into a modular organization with clearly separated responsibilities.

This experience served as the foundation for designing the second version of the assistant.

# Author

| [<img src="https://github.com/PabloBottinelli.png" width="115"><br><sub>Pablo Bottinelli</sub>](https://github.com/PabloBottinelli) |
| :---: |
