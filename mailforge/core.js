(function (root, factory) {
  const tools = factory();
  if (typeof module === "object" && module.exports) module.exports = tools;
  else root.MailTools = tools;
})(globalThis, function () {
  const providers = [
    "gmail.com",
    "yahoo.com",
    "yandex.com",
    "outlook.com",
    "hotmail.com",
    "proton.me",
    "icloud.com",
  ];
  function randomInt(max) {
    const value = new Uint32Array(1);
    const limit = Math.floor(4294967296 / max) * max;
    do {
      globalThis.crypto.getRandomValues(value);
    } while (value[0] >= limit);
    return value[0] % max;
  }
  function generate({
    baseName,
    count,
    domains,
    samePassword = false,
    customPassword = "",
  }) {
    const base = String(baseName).trim().toLowerCase();
    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,38}[a-z0-9])?$/.test(base) ||
      base.includes("..")
    )
      throw new Error(
        "Enter a username using 1–40 letters, numbers, dots, hyphens, or underscores.",
      );
    if (!Number.isInteger(count) || count < 1 || count > 500)
      throw new Error("Choose a whole number from 1 to 500.");
    const selected = providers.filter((domain) => domains.includes(domain));
    if (!selected.length)
      throw new Error("Select at least one email provider.");
    if (samePassword && (!customPassword || customPassword.length > 128))
      throw new Error("Enter a fixed sample password of 1–128 characters.");
    const used = new Set();
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@";
    return Array.from({ length: count }, () => {
      let suffix;
      do {
        suffix = randomInt(90000) + 10000;
      } while (used.has(suffix));
      used.add(suffix);
      const row = Object.fromEntries(
        selected.map((domain) => [domain, `${base}${suffix}@${domain}`]),
      );
      row.BOD = `${String(randomInt(28) + 1).padStart(2, "0")}/${String(randomInt(12) + 1).padStart(2, "0")}/${1992 + randomInt(14)}`;
      row.Password = samePassword
        ? customPassword
        : Array.from({ length: 12 }, () => chars[randomInt(chars.length)]).join(
            "",
          );
      return row;
    });
  }
  return { providers, generate };
});
