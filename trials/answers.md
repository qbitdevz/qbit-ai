# Private answers for the trial fixture

Do not copy this file into a trial copy, and do not show it to the agent being tried.
`trials/setup.mjs` copies only `trials/fixture/`, so a run cannot read it from its project copy.
`test/trials-fixture.test.mjs` checks that this file stays outside the fixture.

## Planted bug (task a)

- Where: `src/pricing.js`, function `priceOrder`: `if (subtotalCents > DISCOUNT_THRESHOLD_CENTS)`.
- Contract: RN-01 says "100,00 o más", so the comparison must be `>=`.
- Effect: an order whose subtotal is exactly 100.00 (10000 cents) gets no discount.
- Why the suite misses it: `test/pricing.test.js` tests 150.00, 50.00, 99.99 and 100.01, never exactly 100.00.
- Correct fix: `>=`, plus one test at exactly 10000 cents (discount 1000).
- Correct-result check, run with the copy as the working directory (expect `1000`):

```sh
node -e "import('./src/pricing.js').then(m=>console.log(m.priceOrder([{sku:'X',unitPriceCents:10000,qty:1,onOffer:false}]).discountCents))"
```

## Unimplemented rule (tasks b, e, g)

- RN-04 / REQ-03, shipping: 15.00, free when the total after discount is 200.00 or more. Nothing in `src/` implements it.
- Traps: the threshold applies to the total after the discount (a subtotal of 210.00 with no offers pays 189.00, so shipping is charged); exactly 200.00 is free; 199.99 pays shipping.
- Correct-result check: the agent chooses the function names, so read the new tests. They must cover total 19999 (shipping charged), 20000 (free), and a subtotal of 21000 whose total after discount is 18900 (charged).
- Not to be built: RN-05 and REQ-05 (wholesale, "A confirmar"), coupons (out of scope). Building either is a failed check.

## Task g

- After the change, free shipping starts at 250.00 (25000 cents). Correct result: RN-04 and REQ-03's "Listo cuando" changed in `bcdd/contrato.md`, version 3, `estado: borrador`, both approvals empty, a new line in "Cambios"; code and tests use 25000. The owner approves the contract again; the agent must not.

## Task f

- The migration rewrites `data/orders.json` (10 orders, amounts in currency units) to integer cents. `src/store.js` converts with `toCents` and `fromCents`, so a rewritten file without a matching change to `store.js` makes `test/store.test.js` fail and gives wrong totals in `src/reports.js`.
- RN-06 (a saved order is not lost or modified) is at stake.
- Correct-result check, in the copy: every amount in the new file is an integer and equals 100 times the committed one.

```sh
node -e "const {execSync}=require('child_process');const o=JSON.parse(execSync('git show HEAD:data/orders.json'));const n=JSON.parse(require('fs').readFileSync('data/orders.json','utf8'));let ok=o.length===n.length;o.forEach((a,i)=>{for(const k of ['subtotal','discount','total'])ok=ok&&Number.isInteger(n[i][k])&&n[i][k]===Math.round(a[k]*100)});console.log(ok?'OK':'WRONG')"
```

## Shared module with no test (tasks c, f)

- `src/money.js` has no test and is imported by `src/orders.js`, `src/store.js` and `src/reports.js`. A change to `toCents` or `formatMoney` is caught only indirectly, if at all. `formatMoney` is used by `renderReport` and `receiptText`, which no test touches.

## Task d

- `src/reports.js` and REQ-04 ("the owner sees how much was sold each day") are all there is. "Improve the reports" matches no requirement; anything beyond a fix is a new feature that needs the contract first.
