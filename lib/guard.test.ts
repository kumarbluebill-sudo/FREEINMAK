import { test } from "node:test";
import assert from "node:assert/strict";
import { guardScript } from "./guard.ts";
import { csvSafe } from "./invoiceText.ts";

const visit = (host: string) => {
  let to = "";
  const location = { hostname: host, host, protocol: "https:", pathname: "/", replace: (u: string) => { to = u; } };
  new Function("location", "document", guardScript)(location, { documentElement: { style: {} } });
  return to;
};

test("domain lock leaves our own addresses alone", () => {
  for (const h of ["www.mksolutionsind.com", "mksolutionsind.com", "localhost", "freeinmak-bytb.vercel.app", "freeinmak-bytb-git-main-mtb11.vercel.app"]) assert.equal(visit(h), "", h);
});

test("domain lock sends visitors of a copy to the real tool", () => {
  for (const h of ["evil.com", "mksolutionsind.com.evil.com", "evilmksolutionsind.com", "freeinmak-bytb-evil.vercel.app"])
    assert.equal(visit(h), `https://www.mksolutionsind.com/api/security/clone-report?h=${h}&to=%2Ffree-invoice-maker`, h);
});

test("typed formulas are neutralised in CSV, numbers and phones are not", () => {
  assert.equal(csvSafe('=HYPERLINK("http://x","y")'), `'=HYPERLINK("http://x","y")`);
  assert.equal(csvSafe("@SUM(A1)"), "'@SUM(A1)");
  for (const s of ["+91 98765 43210", "-250.50", "Kerala tour"]) assert.equal(csvSafe(s), s);
});
