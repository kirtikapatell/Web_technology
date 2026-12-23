// MarkBook - Student Marks Manager
// Unit IV project

const subjects = [
    { id: "maths", label: "Maths" },
    { id: "science", label: "Science" },
    { id: "english", label: "English" },
    { id: "hindi", label: "Hindi" },
    { id: "computer", label: "Computer" }
];

// class for one student
class Student {
    constructor(name, roll, marks) {
        this.name = name;
        this.roll = roll;
        this.marks = marks;   // array of 5 numbers
    }

    total() {
        let sum = 0;
        for (const m of this.marks) {
            sum += m;
        }
        return sum;
    }

    average() {
        return this.total() / this.marks.length;
    }

    result() {
        // fail if marks in any one subject are less than 33
        const failedAny = this.marks.some((m) => m < 33);
        return failedAny ? "Fail" : "Pass";
    }

    grade() {
        if (this.result() === "Fail") {
            return "F";
        }
        const avg = this.average();
        if (avg >= 90) {
            return "A";
        } else if (avg >= 75) {
            return "B";
        } else if (avg >= 60) {
            return "C";
        } else {
            return "D";
        }
    }
}

// getting elements from html
const form = document.querySelector("#studentForm");
const errorMsg = document.querySelector("#errorMsg");
const tableBody = document.querySelector("#tableBody");
const emptyMsg = document.querySelector("#emptyMsg");
const searchInput = document.querySelector("#searchInput");
const sortSelect = document.querySelector("#sortSelect");
const clearBtn = document.querySelector("#clearBtn");

// get saved students from localStorage
// (saved data comes back as plain objects, so we make Student objects again)
function loadStudents() {
    const saved = JSON.parse(localStorage.getItem("students")) || [];
    return saved.map((s) => new Student(s.name, s.roll, s.marks));
}

function saveStudents() {
    localStorage.setItem("students", JSON.stringify(students));
}

let students = loadStudents();

// makes "rAVI sHARMA" into "Ravi Sharma"
function formatName(name) {
    return name
        .trim()
        .split(" ")
        .filter((word) => word !== "")
        .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
        .join(" ");
}

// rank is found by sorting all students by total marks
function getRank(student) {
    const sorted = [...students].sort((a, b) => b.total() - a.total());
    return sorted.findIndex((s) => s.total() === student.total()) + 1;
}

// returns the css class for the grade colour
function gradeClass(grade) {
    switch (grade) {
        case "A":
            return "grade-a";
        case "B":
            return "grade-b";
        case "C":
            return "grade-c";
        case "D":
            return "grade-d";
        default:
            return "grade-f";
    }
}

// shows a message under the form (red by default)
function showMessage(message, colour) {
    errorMsg.textContent = message;
    errorMsg.style.color = colour || "#c0392b";
}

// draw the table
function render() {
    const text = searchInput.value.trim().toLowerCase();
    const list = students.filter((s) => s.name.toLowerCase().includes(text));

    const sortBy = sortSelect.value;
    if (sortBy === "marks") {
        list.sort((a, b) => b.total() - a.total());
    } else if (sortBy === "name") {
        list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
        list.sort((a, b) => a.roll - b.roll);
    }

    tableBody.innerHTML = "";

    for (const s of list) {
        const row = document.createElement("tr");

        const values = [
            getRank(s),
            s.roll,
            s.name,
            s.total(),
            s.average().toFixed(1) + "%",
            s.grade(),
            s.result()
        ];

        for (const value of values) {
            const td = document.createElement("td");
            td.textContent = value;
            row.appendChild(td);
        }

        // colours for grade and result
        row.children[5].classList.add("grade", gradeClass(s.grade()));
        row.children[6].classList.add(s.result() === "Pass" ? "pass" : "fail");

        // gold, silver and bronze colour for top 3 ranks
        if (getRank(s) <= 3) {
            row.children[0].classList.add("rank-" + getRank(s));
        }

        // delete button
        const actionCell = document.createElement("td");
        const delBtn = document.createElement("button");
        delBtn.textContent = "Delete";
        delBtn.classList.add("delete-btn");
        delBtn.dataset.roll = s.roll;
        actionCell.appendChild(delBtn);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    }

    // message when there is nothing to show
    if (students.length === 0) {
        emptyMsg.textContent = "No students added yet.";
    } else {
        emptyMsg.textContent = "No student found with this name.";
    }
    emptyMsg.classList.toggle("hidden", list.length > 0);

    updateDashboard();
}

// makes one bar (used for subjects and grades)
function makeBar(labelText, percent, valueText, extraClass) {
    const row = document.createElement("div");
    row.classList.add("bar-row");

    const label = document.createElement("span");
    label.textContent = labelText;

    const track = document.createElement("div");
    track.classList.add("track");

    const fill = document.createElement("div");
    fill.classList.add("fill");
    if (extraClass) {
        fill.classList.add(extraClass);
    }
    fill.style.width = percent + "%";
    track.appendChild(fill);

    const value = document.createElement("span");
    value.textContent = valueText;

    row.append(label, track, value);
    return row;
}

// average marks of each subject
function renderSubjectBars() {
    const box = document.querySelector("#subjectBars");
    box.innerHTML = "";

    if (students.length === 0) {
        box.textContent = "Add students to see this chart.";
        return;
    }

    subjects.forEach((sub, i) => {
        // i is the position of the subject in the marks array
        const avg = students.reduce((acc, s) => acc + s.marks[i], 0) / students.length;
        box.appendChild(makeBar(sub.label, avg, avg.toFixed(1)));
    });
}

// how many students got each grade
function renderGradeBars() {
    const box = document.querySelector("#gradeBars");
    box.innerHTML = "";

    if (students.length === 0) {
        box.textContent = "Add students to see this chart.";
        return;
    }

    const grades = ["A", "B", "C", "D", "F"];

    for (const g of grades) {
        const count = students.filter((s) => s.grade() === g).length;
        const percent = (count / students.length) * 100;
        box.appendChild(makeBar("Grade " + g, percent, count, "fill-" + g.toLowerCase()));
    }
}

function updateDashboard() {
    renderSubjectBars();
    renderGradeBars();

    document.querySelector("#totalStudents").textContent = students.length;
    document.querySelector("#heroTotal").textContent = students.length;

    if (students.length === 0) {
        document.querySelector("#classAverage").textContent = "-";
        document.querySelector("#topperName").textContent = "-";
        document.querySelector("#passCount").textContent = "-";
        return;
    }

    const sumOfAverages = students.reduce((acc, s) => acc + s.average(), 0);
    const classAvg = sumOfAverages / students.length;

    const topper = students.reduce((best, s) => (s.total() > best.total() ? s : best), students[0]);
    const passed = students.filter((s) => s.result() === "Pass").length;

    document.querySelector("#classAverage").textContent = classAvg.toFixed(1) + "%";
    document.querySelector("#topperName").textContent = topper.name;
    document.querySelector("#passCount").textContent = passed + " / " + students.length;
}

// when the form is submitted
form.addEventListener("submit", (e) => {
    e.preventDefault();   // stop page from reloading

    const name = document.querySelector("#name").value.trim();
    const rollValue = document.querySelector("#roll").value;
    const roll = Number(rollValue);

    // check name
    if (name.length < 3) {
        showMessage("Name must have at least 3 characters.");
        return;
    }
    if (!/^[A-Za-z ]+$/.test(name)) {
        showMessage("Name can only have letters and spaces.");
        return;
    }

    // check roll number
    if (rollValue === "" || roll <= 0 || !Number.isInteger(roll)) {
        showMessage("Enter a valid roll number.");
        return;
    }
    if (students.some((s) => s.roll === roll)) {
        showMessage("This roll number already exists.");
        return;
    }

    // check marks of all subjects
    const marks = [];
    for (const sub of subjects) {
        const value = document.querySelector("#" + sub.id).value;
        const num = Number(value);

        if (value === "" || isNaN(num) || num < 0 || num > 100) {
            showMessage("Enter marks between 0 and 100 for " + sub.label + ".");
            return;
        }
        marks.push(num);
    }

    // everything is fine, add the student
    const newStudent = new Student(formatName(name), roll, marks);
    students.push(newStudent);

    saveStudents();
    render();
    form.reset();
    showMessage("Student saved successfully.", "#1e8449");
});

// delete button (one listener on tbody for all rows)
tableBody.addEventListener("click", (e) => {
    if (e.target.matches(".delete-btn")) {
        const roll = Number(e.target.dataset.roll);
        const sure = confirm("Delete this student?");

        if (sure) {
            students = students.filter((s) => s.roll !== roll);
            saveStudents();
            render();
        }
    }
});

searchInput.addEventListener("input", render);
sortSelect.addEventListener("change", render);

clearBtn.addEventListener("click", () => {
    if (students.length === 0) {
        return;
    }
    if (confirm("This will delete all students. Continue?")) {
        students = [];
        localStorage.removeItem("students");
        render();
    }
});

// show saved students when page opens
render();