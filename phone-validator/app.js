(() => {
  const input = document.getElementById("phoneInput");
  const body = document.getElementById("resultsBody");
  const error = document.getElementById("phoneError");
  const exportButton = document.getElementById("exportCSV");
  const more = document.getElementById("moreNumbers");
  const pills = document.getElementById("countryPills");
  let rows = [],
    statusFilter = "all",
    countryFilter = "all",
    visible = 100;
  const initialResults = body.firstElementChild.cloneNode(true);

  input.addEventListener("input", () => {
    document.getElementById("lineCount").textContent = `${input.value
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .length.toLocaleString()} lines`;
  });
  function updateStats() {
    document.getElementById("statTotal").textContent =
      rows.length.toLocaleString();
    document.getElementById("statValid").textContent = rows
      .filter((row) => row.status === "Valid")
      .length.toLocaleString();
    document.getElementById("statInvalid").textContent = rows
      .filter((row) => row.status === "Invalid")
      .length.toLocaleString();
    document.getElementById("statCountries").textContent = new Set(
      rows.filter((row) => row.status === "Valid").map((row) => row.countryId),
    ).size;
    exportButton.disabled = !rows.length;
  }
  function updateFilters() {
    document.querySelectorAll("[data-status]").forEach((button) => {
      const selected = button.dataset.status === statusFilter;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    pills
      .querySelectorAll("button")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.country === countryFilter),
        ),
      );
  }
  function render() {
    const filtered = rows.filter(
      (row) =>
        (statusFilter === "all" || row.status === statusFilter) &&
        (countryFilter === "all" || row.countryId === countryFilter),
    );
    const fragment = document.createDocumentFragment();
    if (!filtered.length) {
      const tr = document.createElement("tr"),
        td = document.createElement("td");
      tr.className = "empty-row";
      td.colSpan = 5;
      td.className = "empty-state";
      td.textContent = "No numbers match the selected filters.";
      tr.append(td);
      fragment.append(tr);
    }
    filtered.slice(0, visible).forEach((row) => {
      const tr = document.createElement("tr");
      for (const [label, value] of [
        ["Original input", row.original],
        ["Clean number", row.clean || "—"],
        ["Country", row.countryName],
        ["Carrier hint", row.career],
        ["Format", row.status],
      ]) {
        const td = document.createElement("td");
        td.dataset.label = label;
        if (label === "Format") {
          const badge = document.createElement("span");
          badge.className =
            "status-pill " + (value === "Valid" ? "valid" : "invalid");
          badge.textContent = value;
          td.append(badge);
        } else td.textContent = value;
        tr.append(td);
      }
      fragment.append(tr);
    });
    body.replaceChildren(fragment);
    more.hidden = visible >= filtered.length;
    const country =
      countryFilter === "all"
        ? "all countries"
        : PhoneTools.countries[countryFilter].name;
    document.getElementById("filterIndicator").textContent =
      `${Math.min(visible, filtered.length)} of ${filtered.length} matching entries · ${country}`;
    updateFilters();
  }
  function buildCountries() {
    const counts = {};
    rows
      .filter((row) => row.status === "Valid")
      .forEach(
        (row) => (counts[row.countryId] = (counts[row.countryId] || 0) + 1),
      );
    pills.replaceChildren();
    for (const [code, label] of [
      ["all", "All countries"],
      ...Object.keys(counts).map((code) => [
        code,
        PhoneTools.countries[code].name + " (" + counts[code] + ")",
      ]),
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "country-pill";
      button.dataset.country = code;
      button.textContent = label;
      button.addEventListener("click", () => {
        countryFilter = code;
        visible = 100;
        render();
      });
      pills.append(button);
    }
    document.getElementById("countryFilterBar").hidden = !rows.length;
  }
  document.getElementById("phoneForm").addEventListener("submit", (event) => {
    event.preventDefault();
    error.hidden = true;
    try {
      const analyzed = PhoneTools.analyze(input.value);
      if (!analyzed.length) throw new Error("Paste at least one phone number.");
      rows = analyzed;
      visible = 100;
      statusFilter = countryFilter = "all";
      updateStats();
      buildCountries();
      render();
    } catch (failure) {
      error.textContent = failure.message;
      error.hidden = false;
    }
  });
  document.querySelectorAll("[data-status]").forEach((button) =>
    button.addEventListener("click", () => {
      statusFilter = button.dataset.status;
      visible = 100;
      render();
    }),
  );
  more.addEventListener("click", () => {
    visible += 100;
    render();
  });
  document.getElementById("clearAll").addEventListener("click", () => {
    input.value = "";
    rows = [];
    statusFilter = countryFilter = "all";
    visible = 100;
    error.hidden = true;
    body.replaceChildren(initialResults.cloneNode(true));
    updateStats();
    updateFilters();
    more.hidden = true;
    document.getElementById("countryFilterBar").hidden = true;
    document.getElementById("lineCount").textContent = "0 lines";
    document.getElementById("filterIndicator").textContent =
      "Your results will appear here";
    input.focus();
  });
  exportButton.addEventListener("click", () => {
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + PhoneTools.toCSV(rows)], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "phone_analysis.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    document.getElementById("phoneStatus").textContent =
      `Exported all ${rows.length} entries.`;
  });
})();
