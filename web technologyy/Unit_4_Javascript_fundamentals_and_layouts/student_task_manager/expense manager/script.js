// My Expense Tracker
// All data is saved in localStorage so it stays after refreshing the page.

const EXPENSE_KEY = "expenses";
const BUDGET_KEY = "monthlyBudget";

const categories = ["Food", "Shopping", "Travel", "Education", "Entertainment", "Others"];
const monthNames = ["January", "February", "March", "April", "May", "June",
                    "July", "August", "September", "October", "November", "December"];

let expenses = [];      // list of all expense objects
let budget = 0;         // monthly budget (0 means not set)
let editingId = null;   // id of the expense being edited (null = adding new)

// Example of one expense object:
// { id: 1734700000000, title: "Lunch", amount: 120, category: "Food", date: "2026-12-20" }


// ---------- Selecting HTML elements ----------

const expenseForm = document.querySelector("#expense-form");
const titleInput = document.querySelector("#title");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const errorMessage = document.querySelector("#error-message");
const formHeading = document.querySelector("#form-heading");
const submitBtn = document.querySelector("#submit-btn");
const cancelBtn = document.querySelector("#cancel-btn");

const totalAmount = document.querySelector("#total-amount");
const totalCount = document.querySelector("#total-count");
const monthAmount = document.querySelector("#month-amount");
const highestAmount = document.querySelector("#highest-amount");
const highestTitle = document.querySelector("#highest-title");

const budgetInput = document.querySelector("#budget-input");
const saveBudgetBtn = document.querySelector("#save-budget-btn");
const resetBudgetBtn = document.querySelector("#reset-budget-btn");
const budgetBar = document.querySelector("#budget-bar");
const budgetText = document.querySelector("#budget-text");
const budgetNote = document.querySelector("#budget-note");

const searchInput = document.querySelector("#search-input");
const filterCategory = document.querySelector("#filter-category");
const sortBy = document.querySelector("#sort-by");
const resetFilterBtn = document.querySelector("#reset-filter-btn");
const clearAllBtn = document.querySelector("#clear-all-btn");

const showingText = document.querySelector("#showing-text");
const tableBody = document.querySelector("#expense-table-body");
const emptyMessage = document.querySelector("#empty-message");
const categoryList = document.querySelector("#category-list");
const monthList = document.querySelector("#month-list");


// ---------- LocalStorage ----------

// localStorage can only store text, so the array is converted
// to a JSON string with JSON.stringify before saving
function saveExpenses() {
  localStorage.setItem(EXPENSE_KEY, JSON.stringify(expenses));
}

function saveBudget() {
  localStorage.setItem(BUDGET_KEY, budget);
}

// When the page opens, get the saved data back using JSON.parse
function loadData() {
  const savedExpenses = localStorage.getItem(EXPENSE_KEY);
  if (savedExpenses) {
    expenses = JSON.parse(savedExpenses);
  }

  const savedBudget = localStorage.getItem(BUDGET_KEY);
  if (savedBudget) {
    budget = Number(savedBudget);
  }
}


// ---------- Small helper functions ----------

// 1500 becomes "₹1,500.00" (en-IN gives the Indian comma style)
function formatMoney(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// "2026-12-20" becomes "20 Dec 2026"
function formatDate(dateString) {
  const parts = dateString.split("-");
  const monthName = monthNames[Number(parts[1]) - 1];
  return parts[2] + " " + monthName.slice(0, 3) + " " + parts[0];
}

// "2026-12" becomes "December 2026"
function formatMonth(monthKey) {
  const parts = monthKey.split("-");
  return monthNames[Number(parts[1]) - 1] + " " + parts[0];
}

// today's date in the same format as the date input (YYYY-MM-DD)
function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// adds up the amount of every expense in a list
const getTotal = (list) => list.reduce((sum, item) => sum + item.amount, 0);

// only the expenses of the current month
function getThisMonthExpenses() {
  const monthKey = getToday().slice(0, 7);
  return expenses.filter((item) => item.date.startsWith(monthKey));
}

// makes sure a title like <b>hi</b> cannot break the table
function cleanText(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}


// ---------- Add / update expense ----------

function checkForm(title, amount, category, date) {
  if (title == "") {
    return "Please enter a title.";
  }
  if (isNaN(amount) || amount <= 0) {
    return "Amount must be a number greater than 0.";
  }
  if (category == "") {
    return "Please choose a category.";
  }
  if (date == "") {
    return "Please pick a date.";
  }
  return "";
}

function handleSubmit(event) {
  event.preventDefault();   // stops the page from reloading

  const title = titleInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const category = categoryInput.value;
  const date = dateInput.value;

  const problem = checkForm(title, amount, category, date);
  if (problem != "") {
    errorMessage.textContent = problem;
    return;
  }

  if (editingId != null) {
    // we are editing, so find the old expense and change it
    const oldExpense = expenses.find((item) => item.id == editingId);
    oldExpense.title = title;
    oldExpense.amount = amount;
    oldExpense.category = category;
    oldExpense.date = date;
  } else {
    // new expense
    const newExpense = {
      id: Date.now(),    // current time works as a unique id
      title: title,
      amount: amount,
      category: category,
      date: date
    };
    expenses.push(newExpense);
  }

  saveExpenses();
  resetForm();
  showEverything();
}

function resetForm() {
  expenseForm.reset();
  dateInput.value = getToday();
  errorMessage.textContent = "";
  editingId = null;
  formHeading.textContent = "Add Expense";
  submitBtn.textContent = "Add Expense";
  cancelBtn.classList.add("hidden");
}


// ---------- Edit and delete ----------

function startEdit(id) {
  const item = expenses.find((exp) => exp.id == id);

  // put the old values back in the form
  titleInput.value = item.title;
  amountInput.value = item.amount;
  categoryInput.value = item.category;
  dateInput.value = item.date;

  editingId = id;
  formHeading.textContent = "Edit Expense";
  submitBtn.textContent = "Update Expense";
  cancelBtn.classList.remove("hidden");
  errorMessage.textContent = "";

  expenseForm.scrollIntoView({ behavior: "smooth" });
}

function deleteExpense(id) {
  if (confirm("Delete this expense?")) {
    // keep every expense except the one we want to delete
    expenses = expenses.filter((item) => item.id != id);

    if (editingId == id) {
      resetForm();
    }

    saveExpenses();
    showEverything();
  }
}

function clearAll() {
  if (expenses.length == 0) {
    alert("Nothing to clear.");
    return;
  }

  if (confirm("This will delete ALL your expenses. Continue?")) {
    expenses = [];
    saveExpenses();
    resetForm();
    showEverything();
  }
}


// ---------- Budget ----------

function handleSaveBudget() {
  const value = Number(budgetInput.value);

  if (value <= 0) {
    alert("Please enter a budget greater than 0.");
    return;
  }

  budget = value;
  saveBudget();
  budgetInput.value = "";
  showBudget();
}

function handleResetBudget() {
  budget = 0;
  localStorage.removeItem(BUDGET_KEY);
  showBudget();
}

function showBudget() {
  const spent = getTotal(getThisMonthExpenses());

  if (budget == 0) {
    budgetBar.style.width = "0%";
    budgetBar.className = "bar-fill";
    budgetText.textContent = "No budget set for this month.";
    budgetNote.textContent = "";
    return;
  }

  const percent = (spent / budget) * 100;
  budgetBar.style.width = Math.min(percent, 100) + "%";
  budgetText.textContent = formatMoney(spent) + " spent of " + formatMoney(budget) +
                           " (" + percent.toFixed(0) + "%)";

  // change the bar colour and message depending on how much is used
  if (percent >= 100) {
    budgetBar.className = "bar-fill over";
    budgetNote.textContent = "You are over budget by " + formatMoney(spent - budget) + ".";
  } else if (percent >= 80) {
    budgetBar.className = "bar-fill warn";
    budgetNote.textContent = "Careful, you have used more than 80% of your budget.";
  } else {
    budgetBar.className = "bar-fill";
    budgetNote.textContent = formatMoney(budget - spent) + " left to spend this month.";
  }
}


// ---------- Search, filter and sort ----------

function getVisibleExpenses() {
  const searchText = searchInput.value.trim().toLowerCase();
  const chosenCategory = filterCategory.value;

  // keep only the expenses that match the search and the category
  const list = expenses.filter((item) => {
    const titleMatches = item.title.toLowerCase().includes(searchText);
    const categoryMatches = chosenCategory == "All" || item.category == chosenCategory;
    return titleMatches && categoryMatches;
  });

  // sorting
  const sortType = sortBy.value;
  if (sortType == "oldest") {
    list.sort((a, b) => a.date.localeCompare(b.date));
  } else if (sortType == "high") {
    list.sort((a, b) => b.amount - a.amount);
  } else if (sortType == "low") {
    list.sort((a, b) => a.amount - b.amount);
  } else {
    list.sort((a, b) => b.date.localeCompare(a.date));   // newest first
  }

  return list;
}

function resetFilters() {
  searchInput.value = "";
  filterCategory.value = "All";
  sortBy.value = "newest";
  showTable();
}


// ---------- Showing things on the page ----------

function showDashboard() {
  totalAmount.textContent = formatMoney(getTotal(expenses));
  totalCount.textContent = expenses.length;
  monthAmount.textContent = formatMoney(getTotal(getThisMonthExpenses()));

  if (expenses.length == 0) {
    highestAmount.textContent = formatMoney(0);
    highestTitle.textContent = "No expenses yet";
  } else {
    // map gives a list of only the amounts, then Math.max finds the biggest
    const allAmounts = expenses.map((item) => item.amount);
    const biggest = Math.max(...allAmounts);
    const biggestExpense = expenses.find((item) => item.amount == biggest);

    highestAmount.textContent = formatMoney(biggest);
    highestTitle.textContent = biggestExpense.title;
  }
}

function showTable() {
  const list = getVisibleExpenses();
  let rows = "";

  // make one table row for each expense
  for (let i = 0; i < list.length; i++) {
    const item = list[i];

    rows += "<tr>" +
      "<td>" + cleanText(item.title) + "</td>" +
      "<td>" + item.category + "</td>" +
      "<td>" + formatDate(item.date) + "</td>" +
      '<td class="amount-cell">' + formatMoney(item.amount) + "</td>" +
      "<td>" +
        '<button class="btn-small edit" data-id="' + item.id + '">Edit</button>' +
        '<button class="btn-small delete" data-id="' + item.id + '">Delete</button>' +
      "</td>" +
    "</tr>";
  }

  tableBody.innerHTML = rows;
  showingText.textContent = "Showing " + list.length + " of " + expenses.length + " expenses";

  if (list.length == 0) {
    emptyMessage.classList.remove("hidden");
  } else {
    emptyMessage.classList.add("hidden");
  }
}

function showCategories() {
  categoryList.innerHTML = "";

  for (let i = 0; i < categories.length; i++) {
    const name = categories[i];
    const items = expenses.filter((exp) => exp.category == name);
    const total = getTotal(items);

    const li = document.createElement("li");
    li.innerHTML =
      '<div class="summary-row">' +
        "<span>" + name + " (" + items.length + ")</span>" +
        "<strong>" + formatMoney(total) + "</strong>" +
      "</div>";
    categoryList.appendChild(li);
  }
}

function showMonths() {
  monthList.innerHTML = "";

  if (expenses.length == 0) {
    monthList.innerHTML = '<li class="no-data">No data yet.</li>';
    return;
  }

  // add up the amounts for every month, like { "2026-12": 1500 }
  const monthTotals = {};
  for (const item of expenses) {
    const key = item.date.slice(0, 7);
    if (!monthTotals[key]) {
      monthTotals[key] = 0;
    }
    monthTotals[key] += item.amount;
  }

  // latest month first
  const keys = Object.keys(monthTotals).sort().reverse();

  for (const key of keys) {
    const li = document.createElement("li");
    li.innerHTML =
      '<div class="summary-row">' +
        "<span>" + formatMonth(key) + "</span>" +
        "<strong>" + formatMoney(monthTotals[key]) + "</strong>" +
      "</div>";
    monthList.appendChild(li);
  }
}

// runs all the show functions, called whenever data changes
function showEverything() {
  showDashboard();
  showBudget();
  showTable();
  showCategories();
  showMonths();
}


// ---------- Event listeners ----------

expenseForm.addEventListener("submit", handleSubmit);
cancelBtn.addEventListener("click", resetForm);
clearAllBtn.addEventListener("click", clearAll);
resetFilterBtn.addEventListener("click", resetFilters);
saveBudgetBtn.addEventListener("click", handleSaveBudget);
resetBudgetBtn.addEventListener("click", handleResetBudget);

searchInput.addEventListener("input", showTable);
filterCategory.addEventListener("change", showTable);
sortBy.addEventListener("change", showTable);

// The Edit and Delete buttons are made by JavaScript, so they do not exist
// when the page loads. So we put one listener on the whole table body
// and check which button was clicked.
tableBody.addEventListener("click", function (event) {
  const id = Number(event.target.dataset.id);

  if (event.target.classList.contains("edit")) {
    startEdit(id);
  }
  if (event.target.classList.contains("delete")) {
    deleteExpense(id);
  }
});


// ---------- Start ----------

loadData();
dateInput.value = getToday();
showEverything();