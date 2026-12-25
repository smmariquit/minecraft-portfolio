const API = location.hostname === "localhost" ? "http://localhost:8791/reviews" : "https://mc.stimmie.dev/reviews";
const form = document.querySelector("form");
const button = form.querySelector("button");
const $ = (id) => document.getElementById(id);
const PROBLEMS = {
  name: "Add your name or IGN.",
  text: "Write a sentence or two about how it went.",
  ok: "Check the box so I know I can post it.",
};

function preview() {
  const { name, server, text } = form.elements;
  $("p-text").textContent = text.value.trim() || "Your review goes here.";
  $("p-name").textContent = [name.value.trim() || "Your name", server.value.trim()].filter(Boolean).join(", ");
}
form.addEventListener("input", () => { preview(); $("problem").textContent = ""; });
preview();

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  form.classList.add("tried");
  const wrong = [...form.elements].find((el) => !el.validity.valid);
  if (wrong) {
    $("problem").textContent = PROBLEMS[wrong.name];
    return wrong.focus();
  }
  button.disabled = true;
  button.textContent = "Sending…";
  $("problem").textContent = "";
  try {
    const data = { ...Object.fromEntries(new FormData(form)), ok: true };
    const res = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data), signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "");
    $("write").remove();
    $("done").hidden = false;
    $("done").querySelector("header").focus();
    scrollTo(0, 0);
  } catch (err) {
    const ours = err.constructor === Error && err.message;
    $("problem").textContent = ours || "It didn't send. Your text is still here, so check your internet and try again.";
    button.disabled = false;
    button.textContent = "Send it";
  }
});
