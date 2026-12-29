# Owner Guide (Non-Technical)

You can run day-to-day menu updates directly inside your Google Sheet without touching any code.

## Daily Menu Updates

- **Sold out an item**: Open the `Menu` worksheet, find the dish row, and change `available` from `TRUE` to `FALSE`. Customers will immediately see "Sold out" and cannot order it once the short menu cache refreshes.
- **Change a price**: Edit the `price` column in NPR. Past orders keep their original price snapshot automatically.
- **Highlight a favorite**: Set `featured` to `TRUE` to display the dish under "House favorites".
- **Update tax or service charge**: Open the `Settings` worksheet and adjust `tax_percentage` or `service_charge_percentage`.

## Managing Tables & QR Codes

- Every table card on the **QR codes** tab inside `/staff` lets you download an individual PNG or print a clean PDF sheet of all tables at once.
- If a printed table QR code is damaged, photographed, or shared outside the restaurant, click **Regenerate token**. The old QR code stops working immediately, and you can print the replacement card right away.
- Tables stay **Occupied** even after food is served so diners can order dessert or tap **Request bill**. Staff click **End session & reset** once guests depart.
