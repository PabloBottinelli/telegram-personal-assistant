function listPageWithFormat_(parts, sheetName, mapper, formatter) {
    const errores = [];
    const pageNumber = parts[1] ? validatePositiveNumber(parts[1], errores) : 1;
    if (errores.length) {
        sendTelegram(errores.join("\n"));
        return;
    }
    const values = listSheetValuesByPage_(sheetName, mapper, pageNumber, 10);
    sendTelegram(formatter.formatTransactionList(values, pageNumber));
}

function formatPaginatedList_(items, pageNumber, title, emptyMessage, formatItem) {
    if (items.length === 0) return emptyMessage
    const blocks = items.map(formatItem)
    return `${title} de la página ${pageNumber}: \n\n${blocks.join("\n\n")}`
}