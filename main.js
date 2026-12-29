"use strict";

const STORAGE_KEY = "annual-budget-tracker.v1";
const categories = {
  expense: ["Logement", "Alimentation", "Transport", "Santé", "Loisirs", "Abonnements", "Autre"],
  income: ["Salaire", "Prime", "Remboursement", "Autre"]
};
const months = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const $ = id => document.getElementById(id);
const today = new Date();
let year = today.getFullYear();
let editingId = null;
let canPersist = true;
let data = { version: 1, entries: [], budgets: {} };

function notice(message) {
  $("notice").textContent = message;
  $("notice").hidden = !message;
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1) return false;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function validCents(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 99999999900;
}

function validData(value) {
  if (!value || value.version !== 1 || !Array.isArray(value.entries) ||
      !value.budgets || typeof value.budgets !== "object" || Array.isArray(value.budgets)) return false;
  const ids = new Set();
  for (const entry of value.entries) {
    if (!entry || typeof entry.id !== "string" || !entry.id || ids.has(entry.id) ||
        !Object.prototype.hasOwnProperty.call(categories, entry.type) ||
        !categories[entry.type].includes(entry.category) || !validDate(entry.date) ||
        !validCents(entry.cents) || typeof entry.description !== "string" ||
        !entry.description.trim() || entry.description.length > 120) return false;
    ids.add(entry.id);
  }
  return Object.entries(value.budgets).every(([key, cents]) =>
    /^(19\d{2}|20\d{2}|2100)$/.test(key) && validCents(cents));
}

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved !== null) {
    const parsed = JSON.parse(saved);
    if (!validData(parsed)) throw new Error("Invalid saved data");
    data = parsed;
  }
} catch (error) {
  canPersist = false;
  notice("Le stockage local est indisponible ou les données enregistrées sont illisibles. Les modifications de cette session ne seront pas enregistrées.");
}

function persist() {
  if (!canPersist) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    canPersist = false;
    notice("Impossible d’enregistrer dans ce navigateur. Les modifications restent disponibles pendant cette session uniquement.");
  }
}

function formatMoney(cents) {
  return money.format(cents / 100);
}

function readCents(input) {
  const value = Math.round(input.valueAsNumber * 100);
  return validCents(value) ? value : null;
}

function dateForYear() {
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return year === today.getFullYear() ? year + "-" + month + "-" + day : year + "-01-01";
}

function setCategories(selected) {
  const select = $("entry-category");
  select.replaceChildren();
  for (const category of categories[$("entry-type").value]) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    select.append(option);
  }
  if (selected) select.value = selected;
}

function resetForm() {
  editingId = null;
  $("entry-form").reset();
  $("entry-date").value = dateForYear();
  setCategories();
  $("entry-heading").textContent = "Ajouter une opération";
  $("save-entry").textContent = "Ajouter";
  $("cancel-edit").hidden = true;
}

function editEntry(id) {
  const entry = data.entries.find(item => item.id === id);
  if (!entry) return;
  editingId = id;
  $("entry-type").value = entry.type;
  setCategories(entry.category);
  $("entry-date").value = entry.date;
  $("entry-amount").value = (entry.cents / 100).toFixed(2);
  $("entry-description").value = entry.description;
  $("entry-heading").textContent = "Modifier une opération";
  $("save-entry").textContent = "Enregistrer";
  $("cancel-edit").hidden = false;
  $("entry-description").focus();
}

function deleteEntry(id) {
  const entry = data.entries.find(item => item.id === id);
  if (!entry || !window.confirm("Supprimer cette opération ?")) return;
  data.entries = data.entries.filter(item => item.id !== id);
  if (editingId === id) resetForm();
  persist();
  render();
}

function cell(row, text, className) {
  const td = document.createElement("td");
  td.textContent = text;
  if (className) td.className = className;
  row.append(td);
  return td;
}

function render() {
  const entries = data.entries.filter(entry => Number(entry.date.slice(0, 4)) === year);
  const monthly = Array.from({ length: 12 }, () => ({ income: 0, expense: 0 }));
  let income = 0;
  let expense = 0;
  for (const entry of entries) {
    const month = Number(entry.date.slice(5, 7)) - 1;
    monthly[month][entry.type] += entry.cents;
    if (entry.type === "income") income += entry.cents;
    else expense += entry.cents;
  }

  $("year-label").textContent = year;
  $("prev-year").disabled = year <= 1900;
  $("next-year").disabled = year >= 2100;
  $("total-income").textContent = formatMoney(income);
  $("total-expense").textContent = formatMoney(expense);
  $("total-balance").textContent = formatMoney(income - expense);
  $("total-balance").classList.toggle("negative", income < expense);

  const budget = data.budgets[year];
  $("budget-amount").value = budget ? (budget / 100).toFixed(2) : "";
  $("clear-budget").hidden = !budget;
  $("budget-progress").hidden = !budget;
  if (budget) {
    const percent = expense / budget * 100;
    const difference = budget - expense;
    $("budget-summary").textContent = Math.round(percent) + " % utilisé · " +
      formatMoney(Math.abs(difference)) + (difference < 0 ? " de dépassement" : " disponible");
    $("budget-progress").value = Math.min(100, percent);
    $("budget-progress").setAttribute("aria-valuetext", Math.round(percent) + " % utilisé");
  } else {
    $("budget-summary").textContent = "Aucun plafond défini.";
  }

  const max = Math.max(1, ...monthly.flatMap(item => [item.income, item.expense]));
  $("chart").replaceChildren();
  $("monthly-rows").replaceChildren();
  monthly.forEach((item, index) => {
    const column = document.createElement("div");
    column.className = "month";
    const bars = document.createElement("div");
    bars.className = "bars";
    for (const type of ["income", "expense"]) {
      const bar = document.createElement("div");
      bar.className = "bar " + type;
      bar.style.height = (item[type] / max * 100) + "%";
      bars.append(bar);
    }
    const label = document.createElement("span");
    label.className = "month-label";
    label.textContent = months[index];
    column.append(bars, label);
    $("chart").append(column);
    const row = document.createElement("tr");
    cell(row, months[index]);
    cell(row, formatMoney(item.income));
    cell(row, formatMoney(item.expense));
    $("monthly-rows").append(row);
  });

  const filter = $("entry-filter").value;
  const visible = entries.filter(entry => filter === "all" || entry.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  $("entry-count").textContent = visible.length + " sur " + entries.length + " opération(s)";
  $("empty-state").hidden = visible.length > 0;
  $("entries-table").hidden = visible.length === 0;
  $("entry-rows").replaceChildren();
  for (const entry of visible) {
    const row = document.createElement("tr");
    cell(row, entry.date.split("-").reverse().join("/"));
    cell(row, entry.description);
    cell(row, entry.category);
    cell(row, (entry.type === "income" ? "+ " : "− ") + formatMoney(entry.cents),
      entry.type === "income" ? "income" : "negative");
    const actions = cell(row, "");
    for (const [label, action, className] of [
      ["Modifier", () => editEntry(entry.id), "row-action"],
      ["Supprimer", () => deleteEntry(entry.id), "row-action delete"]
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = className;
      button.textContent = label;
      button.setAttribute("aria-label", label + " " + entry.description);
      button.addEventListener("click", action);
      actions.append(button);
    }
    $("entry-rows").append(row);
  }
}

function changeYear(delta) {
  const next = year + delta;
  if (next < 1900 || next > 2100) return;
  year = next;
  resetForm();
  render();
}

$("prev-year").addEventListener("click", () => changeYear(-1));
$("next-year").addEventListener("click", () => changeYear(1));
$("entry-type").addEventListener("change", () => setCategories());
$("entry-filter").addEventListener("change", render);
$("cancel-edit").addEventListener("click", resetForm);
$("entry-form").addEventListener("submit", event => {
  event.preventDefault();
  const date = $("entry-date").value;
  const cents = readCents($("entry-amount"));
  const description = $("entry-description").value.trim();
  if (!validDate(date) || !cents || !description) {
    notice("Renseignez une date valide, un montant positif et une description.");
    return;
  }
  const entry = {
    id: editingId || (globalThis.crypto && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID() : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)),
    type: $("entry-type").value,
    date,
    category: $("entry-category").value,
    cents,
    description
  };
  if (editingId) data.entries = data.entries.map(item => item.id === editingId ? entry : item);
  else data.entries.push(entry);
  year = Number(date.slice(0, 4));
  $("entry-filter").value = "all";
  if (canPersist) notice("");
  persist();
  resetForm();
  render();
});

$("budget-form").addEventListener("submit", event => {
  event.preventDefault();
  const cents = readCents($("budget-amount"));
  if (!cents) {
    notice("Saisissez un plafond supérieur à zéro.");
    return;
  }
  data.budgets[year] = cents;
  if (canPersist) notice("");
  persist();
  render();
});

$("clear-budget").addEventListener("click", () => {
  delete data.budgets[year];
  persist();
  render();
});

resetForm();
render();
