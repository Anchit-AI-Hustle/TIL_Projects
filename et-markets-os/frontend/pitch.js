const slides = [...document.querySelectorAll(".slide")];
let index = 0;
function show(n) {
  index = Math.max(0, Math.min(slides.length - 1, n));
  slides.forEach((s, i) => s.classList.toggle("active", i === index));
  document.querySelector("#counter").textContent = `${String(index + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
  document.querySelector("#prev").disabled = index === 0;
  document.querySelector("#next").disabled = index === slides.length - 1;
}
document.querySelector("#prev").onclick = () => show(index - 1);
document.querySelector("#next").onclick = () => show(index + 1);
document.querySelector("#print").onclick = () => window.print();
document.addEventListener("keydown", e => {
  if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); show(index + 1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
});
const fields = ["mau", "conversion", "churn", "price"].map(id => document.getElementById(id));
function calc() {
  const [mau, conversion, churn, price] = fields.map(x => Math.max(0, Number(x.value) || 0));
  const basePaid = mau * conversion / 100;
  const lift = basePaid * .18;
  const retained = basePaid * churn / 100 * .2;
  const monthly = (lift + retained) * price;
  document.querySelector("#arr").textContent = "₹" + Math.round(monthly * 12).toLocaleString("en-IN");
  document.querySelector("#delta-copy").textContent = `~${Math.round(lift + retained).toLocaleString("en-IN")} modeled additional paid equivalents per month.`;
}
fields.forEach(f => f.addEventListener("input", calc));
calc();
show(0);
