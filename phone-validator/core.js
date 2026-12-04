(function (root, factory) {
  const tools = factory();
  if (typeof module === "object" && module.exports) module.exports = tools;
  else root.PhoneTools = tools;
})(globalThis, function () {
  const CAMBODIA_NETWORKS = [
    {
      name: "Cellcard (CamGSM)",
      prefixes: [
        "11",
        "12",
        "17",
        "61",
        "76",
        "77",
        "78",
        "79",
        "85",
        "89",
        "92",
        "95",
        "99",
      ],
    },
    {
      name: "Smart (Axiata)",
      prefixes: [
        "10",
        "15",
        "16",
        "69",
        "70",
        "81",
        "86",
        "87",
        "93",
        "96",
        "98",
      ],
    },
    {
      name: "Metfone (Viettel)",
      prefixes: ["31", "38", "60", "66", "67", "68", "71", "88", "90", "97"],
    },
    { name: "CooTel", prefixes: ["38"] },
    { name: "Seatel", prefixes: ["18"] },
  ];

  const COUNTRIES = {
    855: { name: "Cambodia", flag: "🇰🇭" },
    60: { name: "Malaysia", flag: "🇲🇾" },
    86: { name: "China", flag: "🇨🇳" },
    65: { name: "Singapore", flag: "🇸🇬" },
    81: { name: "Japan", flag: "🇯🇵" },
    66: { name: "Thailand", flag: "🇹🇭" },
    852: { name: "Hong Kong", flag: "🇭🇰" },
    886: { name: "Taiwan", flag: "🇹🇼" },
    63: { name: "Philippines", flag: "🇵🇭" },
    971: { name: "UAE", flag: "🇦🇪" },
    1: { name: "USA/Canada", flag: "🇺🇸" },
    91: { name: "India", flag: "🇮🇳" },
  };

  function carrier(countryCode, number) {
    if (countryCode !== "855") return "International";
    const suffix = number.slice(3).replace(/^0/, "");
    for (const network of CAMBODIA_NETWORKS)
      if (network.prefixes.some((prefix) => suffix.startsWith(prefix)))
        return network.name;
    return "Other (KH)";
  }
  function analyze(input) {
    const lines = String(input)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length > 5000)
      throw new Error("Analyze up to 5,000 numbers at a time.");
    const codes = Object.keys(COUNTRIES).sort((a, b) => b.length - a.length);
    return lines.map((original) => {
      const clean = original.replace(/[^0-9]/g, "");
      let countryId = "none",
        countryName = "Unknown",
        career = "N/A",
        status = "Invalid";
      if (clean.length >= 7 && clean.length <= 15) {
        const code = codes.find((prefix) => clean.startsWith(prefix));
        if (code) {
          countryId = code;
          countryName = COUNTRIES[code].flag + " " + COUNTRIES[code].name;
          career = carrier(code, clean);
          status = "Valid";
        } else if (original.startsWith("0") && original.length >= 9) {
          countryId = "855";
          countryName = "🇰🇭 Cambodia";
          career = carrier("855", "855" + clean.slice(1));
          status = "Valid";
        }
      }
      return { original, clean, countryName, countryId, career, status };
    });
  }
  function csvCell(value) {
    let text = String(value);
    if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function toCSV(rows) {
    return [
      ["Original", "Clean", "Country", "Carrier", "Status"],
      ...rows.map((row) => [
        row.original,
        row.clean,
        row.countryName,
        row.career,
        row.status,
      ]),
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");
  }
  return { countries: COUNTRIES, analyze, carrier, toCSV };
});
