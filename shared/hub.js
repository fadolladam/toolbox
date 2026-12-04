const search = document.getElementById("toolSearch");
search.addEventListener("input", () => {
  const query = search.value.trim().toLowerCase();
  const cards = [...document.querySelectorAll(".hub-card")];
  cards.forEach((card) => (card.hidden = !card.dataset.title.includes(query)));
  document.getElementById("noTools").hidden = cards.some(
    (card) => !card.hidden,
  );
});
