(() => {
  const form = document.getElementById("mailForm");
  const results = document.getElementById("results");
  const error = document.getElementById("mailError");
  const status = document.getElementById("mailStatus");
  const fixed = document.getElementById("samePassword");
  const password = document.getElementById("customPassword");
  const copy = document.getElementById("copyAll");
  const excel = document.getElementById("exportExcel");
  const more = document.getElementById("moreRecords");
  let rows = [],
    visible = 50,
    spreadsheet;

  fixed.addEventListener("change", () => {
    document.getElementById("fixedPasswordField").hidden = !fixed.checked;
    password.disabled = !fixed.checked;
    password.required = fixed.checked;
  });
  function render() {
    const fragment = document.createDocumentFragment();
    rows.slice(0, visible).forEach((row, index) => {
      const card = document.createElement("article");
      card.className = "sample-record";
      card.setAttribute("aria-label", `Sample record ${index + 1}`);
      const addresses = document.createElement("div");
      addresses.className = "sample-addresses";
      Object.entries(row)
        .filter(([key]) => MailTools.providers.includes(key))
        .forEach(([, value]) => {
          const text = document.createElement("span");
          text.textContent = value;
          addresses.append(text);
        });
      const details = document.createElement("dl");
      details.className = "sample-details";
      for (const [label, value] of [
        ["Birthday", row.BOD],
        ["Sample password", row.Password],
      ]) {
        const group = document.createElement("div"),
          term = document.createElement("dt"),
          content = document.createElement("dd");
        term.textContent = label;
        content.textContent = value;
        group.append(term, content);
        details.append(group);
      }
      card.append(addresses, details);
      fragment.append(card);
    });
    results.replaceChildren(fragment);
    more.hidden = visible >= rows.length;
    document.getElementById("mailCount").textContent =
      `${Math.min(visible, rows.length)} of ${rows.length} records shown · copy and export include all`;
    copy.disabled = excel.disabled = !rows.length;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    error.hidden = true;
    status.textContent = "";
    try {
      rows = MailTools.generate({
        baseName: document.getElementById("baseName").value,
        count: document.getElementById("count").valueAsNumber,
        domains: [
          ...document.querySelectorAll('input[name="domain"]:checked'),
        ].map((input) => input.value),
        samePassword: fixed.checked,
        customPassword: password.value,
      });
      visible = 50;
      render();
    } catch (failure) {
      error.textContent = failure.message;
      error.hidden = false;
    }
  });
  more.addEventListener("click", () => {
    visible += 50;
    render();
  });
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(
        rows.map((row) => Object.values(row).join(" | ")).join("\n"),
      );
      status.textContent = `Copied ${rows.length} records.`;
    } catch {
      status.textContent =
        "Copy was unavailable. You can select the preview text or export to Excel.";
    }
  });
  function loadSpreadsheet() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (spreadsheet) return spreadsheet;
    spreadsheet = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeout = setTimeout(() => {
        script.remove();
        reject(new Error("Excel export could not load. Please try again."));
      }, 10000);
      script.src =
        "https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js";
      script.onload = () => {
        clearTimeout(timeout);
        window.XLSX
          ? resolve(window.XLSX)
          : reject(new Error("Excel export is unavailable. Please try again."));
      };
      script.onerror = () => {
        clearTimeout(timeout);
        script.remove();
        reject(
          new Error(
            "Excel export could not load. Check your connection and try again.",
          ),
        );
      };
      document.head.append(script);
    }).catch((failure) => {
      spreadsheet = null;
      throw failure;
    });
    return spreadsheet;
  }
  excel.addEventListener("click", async () => {
    excel.disabled = true;
    excel.textContent = "Preparing…";
    status.textContent = "";
    const exported = rows.slice();
    try {
      const XLSX = await loadSpreadsheet();
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        book,
        XLSX.utils.json_to_sheet(exported),
        "Accounts",
      );
      XLSX.writeFile(book, "MailForge_Accounts.xlsx");
      status.textContent = `Exported ${exported.length} records.`;
    } catch (failure) {
      status.textContent = failure.message;
    } finally {
      excel.disabled = !rows.length;
      excel.textContent = "Export Excel";
    }
  });
})();
