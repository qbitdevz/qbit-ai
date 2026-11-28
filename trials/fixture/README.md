# pedidos-tienda

Order pricing and sales reports for a small shop. Plain JavaScript, no dependencies.

## Run the tests

```sh
node --test
```

## Layout

- `src/pricing.js`: prices an order (subtotal, discount, total), in integer cents.
- `src/orders.js`: builds an order from a request and the product catalog; prints a receipt.
- `src/catalog.js`: loads `data/products.json`.
- `src/store.js`: reads and writes the stored orders, `data/orders.json`.
- `src/reports.js`: sales per day.
- `src/money.js`: conversions and formatting shared by the other modules.
- `bcdd/contrato.md`: the business contract (in Spanish, the client's language).
- `test/`: tests, one file per module.

Amounts are integer cents in the code. The stored orders file keeps them in currency units.
