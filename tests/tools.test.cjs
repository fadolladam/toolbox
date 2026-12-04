const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const mail = require("../mailforge/core");
const phone = require("../phone-validator/core");

test("MailForge retains provider-specific columns, birthday and password", () => {
  const rows = mail.generate({
    baseName: "Sample.User",
    count: 3,
    domains: ["outlook.com", "gmail.com"],
  });
  assert.equal(rows.length, 3);
  assert.deepEqual(Object.keys(rows[0]), [
    "gmail.com",
    "outlook.com",
    "BOD",
    "Password",
  ]);
  assert.match(rows[0]["gmail.com"], /^sample\.user\d{5}@gmail\.com$/);
  assert.match(rows[0].BOD, /^\d{2}\/\d{2}\/\d{4}$/);
  assert.equal(rows[0].Password.length, 12);
  assert.equal(new Set(rows.map((row) => row["gmail.com"])).size, 3);
});

test("MailForge enforces bounded quantities and validates usernames/providers", () => {
  const valid = { baseName: "sample", count: 1, domains: ["gmail.com"] };
  for (const count of [0, -1, 1.2, 501, Infinity])
    assert.throws(() => mail.generate({ ...valid, count }));
  for (const baseName of ["", "<img src=x>", ".sample", "sample.", "a..b"])
    assert.throws(() => mail.generate({ ...valid, baseName }));
  assert.throws(() =>
    mail.generate({ ...valid, domains: ["unknown.invalid"] }),
  );
  assert.throws(() => mail.generate({ ...valid, samePassword: true }));
});

test("MailForge preserves a supplied sample password without interpreting it", () => {
  const value = "<b>sample-only</b>";
  const rows = mail.generate({
    baseName: "sample",
    count: 2,
    domains: ["gmail.com"],
    samePassword: true,
    customPassword: value,
  });
  assert.ok(rows.every((row) => row.Password === value));
});

test("Phone Validator retains country and Cambodia carrier hints", () => {
  const rows = phone.analyze(
    "+855 12 345 678\n+60 12 345 6789\n012345678\ninvalid",
  );
  assert.equal(rows.length, 4);
  assert.equal(rows[0].countryId, "855");
  assert.equal(rows[0].career, "Cellcard (CamGSM)");
  assert.equal(rows[1].countryId, "60");
  assert.equal(rows[1].status, "Valid");
  assert.equal(rows[2].countryId, "855");
  assert.equal(rows[2].career, "Cellcard (CamGSM)");
  assert.equal(rows[3].status, "Invalid");
});

test("Phone Validator handles empty lines, long lists and unsafe-looking text as data", () => {
  assert.deepEqual(phone.analyze(" \n\r\n"), []);
  assert.throws(
    () => phone.analyze(Array(5001).fill("012345678").join("\n")),
    /5,000/,
  );
  const value = "<img src=x onerror=alert(1)>";
  assert.equal(phone.analyze(value)[0].original, value);
  assert.equal(phone.analyze("855123456789123456")[0].status, "Invalid");
});

test("CSV exports quote fields and neutralize spreadsheet formulas", () => {
  const csv = phone.toCSV([
    {
      original: '=CMD("value")',
      clean: "85512345678",
      countryName: "A, B",
      career: "Hint",
      status: "Invalid",
    },
  ]);
  assert.match(csv, /"'=CMD\(""value""\)"/);
  assert.match(csv, /"A, B"/);
  assert.equal(csv.split("\r\n").length, 2);
});

test("tool pages have unique IDs, linked local scripts and no runtime Tailwind CDN", () => {
  for (const file of [
    "index.html",
    "mailforge/index.html",
    "phone-validator/index.html",
  ]) {
    const html = fs.readFileSync(file, "utf8");
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(ids.length, new Set(ids).size, file);
    assert.doesNotMatch(html, /cdn\.tailwindcss\.com/);
    for (const [, src] of html.matchAll(/<script src="(\/[^\"]+)"/g))
      assert.ok(fs.existsSync("." + src), src);
  }
});
