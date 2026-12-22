export function impact(add, rule, r) {
  const upload = rule.kind === "uploads";
  const format = (i) => (upload ? i + " MB" : "Day " + i);
  const label = (b) => (b ? "Accept" : "Reject");
  if (!r.count) {
    add("h1", "No behavior change");
    add(
      "p",
      "Both rules agree on every whole " +
        (upload ? "megabyte value" : "day") +
        " from 0 through 366.",
    );
    return;
  }
  const start = Math.max(0, Math.min(335, r.first - 7));
  const end = Math.min(366, Math.max(r.last + 2, start + 31));
  const chart = add("div", "");
  chart.className = "chart";
  add("small", "FIRST CHANGE", chart);
  add(
    "h1",
    format(r.first) + " · " + label(r.previous) + " → " + label(r.current),
    chart,
  );
  const range =
    r.first === r.last
      ? format(r.first)
      : upload
        ? r.first + "–" + r.last + " MB"
        : "Days " + r.first + "–" + r.last;
  add(
    "p",
    range +
      " · " +
      r.count +
      " affected " +
      (r.count === 1 ? "input" : "inputs"),
    chart,
  );
  const explorer = add("details", "", chart);
  add("summary", upload ? "Inspect file sizes" : "Inspect individual days", explorer);
  const strip = add("ol", "", explorer);
  strip.setAttribute("aria-hidden", "true");
  const inspector = add("input", "", explorer);
  inspector.type = "range";
  inspector.min = start;
  inspector.max = end;
  inspector.value = r.first;
  inspector.setAttribute(
    "aria-label",
    upload ? "Inspect upload size" : "Inspect day",
  );
  const ticks = add("div", "", explorer);
  ticks.className = "ticks";
  add("span", format(start), ticks);
  add("span", format(end), ticks);
  const output = add("output", "", explorer);
  const bars = [];
  for (let i = start; i <= end; i++) {
    const bar = add("li", "", strip);
    if (i >= r.first && i <= r.last) bar.className = "changed";
    bars.push(bar);
  }
  function inspect(value) {
    const i = Number(value);
    inspector.value = i;
    bars.forEach((bar, index) =>
      bar.classList.toggle("selected", index === i - start),
    );
    const inside = i >= r.first && i <= r.last;
    const before = inside ? r.previous : i < r.first;
    const after = inside ? r.current : i < r.first;
    output.textContent =
      format(i) +
      "   ·   " +
      label(before) +
      " → " +
      label(after) +
      (inside ? "   ·   Changed" : "   ·   Unchanged");
    inspector.setAttribute("aria-valuetext", output.textContent);
  }
  strip.onclick = (e) => {
    const index = bars.indexOf(e.target);
    if (index >= 0) inspect(index + start);
  };
  inspector.oninput = () => inspect(inspector.value);
  inspect(r.first);
}
