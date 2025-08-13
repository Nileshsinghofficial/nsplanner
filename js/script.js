
const form = document.getElementById("dayForm");
const entriesContainer = document.getElementById("entries");
const pinProtect = document.getElementById("pinProtect");
const appContent = document.getElementById("appContent");
const pinInput = document.getElementById("pinInput");
const pinMsg = document.getElementById("pinMsg");

let entries = JSON.parse(localStorage.getItem("dailyEntries")) || [];
let editingId = null;

// PIN Logic with master key
function checkPin() {
    const input = pinInput.value.trim();
    const savedPin = localStorage.getItem("pinCode");

    if (!savedPin) {
        if (!input) {
            pinMsg.textContent = "Please enter a new PIN to set.";
            return;
        }
        localStorage.setItem("pinCode", input);
        pinMsg.textContent = "";
        pinProtect.style.display = "none";
        appContent.style.display = "block";
        alert("PIN set successfully!");
        return;
    }

    if (!input) {
        pinMsg.textContent = "Please enter PIN.";
        return;
    }

    if (input === savedPin || input === "1111") {
        pinMsg.textContent = "";
        pinProtect.style.display = "none";
        appContent.style.display = "block";
    } else {
        pinMsg.textContent = "Incorrect PIN!";
    }
}

function forgetPin() {
    const confirmForget = confirm("This will remove your current PIN. Continue?");
    if (confirmForget) {
        localStorage.removeItem("pinCode");
        alert("PIN removed. Please enter a new PIN.");
        location.reload();
    }
}

// Reminder logic
function updateLastEntryTime() {
    localStorage.setItem("lastEntryTime", new Date().getTime());
}

function checkReminder() {
    const last = parseInt(localStorage.getItem("lastEntryTime"), 10);
    if (!last) return;
    const now = new Date().getTime();
    const fourHours = 4 * 60 * 60 * 1000;
    if (now - last > fourHours) {
        if (Notification.permission === "granted") {
            new Notification("🕒 Reminder: Please update your goal entry!");
        } else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    new Notification("🕒 Reminder: Please update your goal entry!");
                }
            });
        }
    }
}

checkReminder();

form.addEventListener("submit", function (e) {
    e.preventDefault();

    const urge = document.getElementById("urge").value;
    const control = document.getElementById("control").value;
    const productive = document.getElementById("productive").value;
    const rating = document.getElementById("rating").value;

    if (editingId) {
        const index = entries.findIndex(entry => entry.id === editingId);
        if (index !== -1) {
            entries[index] = { ...entries[index], urge, control, productive, rating };
        }
        editingId = null;
    } else {
        const timestamp = new Date().toLocaleString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
        const entry = { id: Date.now(), urge, control, productive, rating, timestamp };
        entries.push(entry);
    }

    localStorage.setItem("dailyEntries", JSON.stringify(entries));
    updateLastEntryTime();
    localStorage.removeItem("tempEntry");
    form.reset();
    renderEntries();
});

function renderEntries() {
    entriesContainer.innerHTML = "";
    entries.forEach(entry => {
        const div = document.createElement("div");
        div.className = "entry";
        div.innerHTML = `
            <p><strong>Date:</strong> ${entry.timestamp}</p>
            <p><strong>Urge:</strong> ${entry.urge}</p>
            <p><strong>Control:</strong> ${entry.control}</p>
            <p><strong>Productive:</strong> ${entry.productive}</p>
            <p><strong>Rating:</strong> ${entry.rating}/10</p>
            <button class="edit" onclick="editEntry(${entry.id})">Edit</button>
            <button class="delete" onclick="deleteEntry(${entry.id})">Delete</button>
        `;
        entriesContainer.appendChild(div);
    });
    renderGraph();
    renderCalendar();
    renderRatingChart();
}

function deleteEntry(id) {
    entries = entries.filter(entry => entry.id !== id);
    localStorage.setItem("dailyEntries", JSON.stringify(entries));
    renderEntries();
}

function editEntry(id) {
    const entry = entries.find(entry => entry.id === id);
    if (entry) {
        document.getElementById("urge").value = entry.urge;
        document.getElementById("control").value = entry.control;
        document.getElementById("productive").value = entry.productive;
        document.getElementById("rating").value = entry.rating;
        editingId = id;
    }
}

function renderGraph() {
    const graph = document.getElementById("graph");
    graph.innerHTML = "";
    let streak = 0;
    let breaks = 0;
    const dates = new Set(entries.map(e => {
    const [date, time] = e.timestamp.split(', ');
    const [day, month, year] = date.split('/');
    return new Date(`${year}-${month}-${day}`).toDateString();}));

    let today = new Date();

    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dStr = d.toDateString();

        const bar = document.createElement("div");

        if (dates.has(dStr)) {
            streak++;
            bar.style.background = "green";
        } else {
            if (d <= today) breaks++;
            bar.style.background = "red";
        }

        bar.title = dStr;
        graph.appendChild(bar);
    }

    document.getElementById("streakCount").textContent = streak;
    document.getElementById("breakCount").textContent = breaks;
}

function renderCalendar() {
    const calendar = document.getElementById("calendar");
    calendar.innerHTML = "";
    const dates = new Set(entries.map(e => {
    const [date, time] = e.timestamp.split(', ');
    const [day, month, year] = date.split('/');
    return new Date(`${year}-${month}-${day}`).toDateString();}));
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let breakCount = 0;

    for (let i = 1; i <= daysInMonth; i++) {
        const dateObj = new Date(year, month, i);
        const dStr = dateObj.toDateString();

        const dayBox = document.createElement("div");
        dayBox.textContent = i;

        if (dates.has(dStr)) {
            dayBox.style.background = "#4caf50";
            dayBox.style.color = "white";
        } else if (dateObj <= today) {
            breakCount++;
            dayBox.style.background = "#f44336";
            dayBox.style.color = "white";
        } else {
            dayBox.style.background = "#ccc";
        }

        calendar.appendChild(dayBox);
    }

    document.getElementById("breakCount").textContent = breakCount;
}

function renderRatingChart() {
    const ctx = document.getElementById("ratingChart").getContext("2d");
    const dataMap = {};
    entries.forEach(e => {
    const [date, time] = e.timestamp.split(', ');
    const [day, month, year] = date.split('/');
    const d = new Date(`${year}-${month}-${day}`).toDateString();
    if (!dataMap[d]) dataMap[d] = [];
    dataMap[d].push(parseInt(e.rating, 10));
});


    const labels = [];
    const data = [];

    let today = new Date();
    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dStr = d.toDateString();
        labels.push(d.getDate() + "/" + (d.getMonth() + 1));

        if (dataMap[dStr]) {
            const avg = dataMap[dStr].reduce((a, b) => a + b) / dataMap[dStr].length;
            data.push(avg);
        } else {
            data.push(0);
        }
    }

    if (window.myChart) window.myChart.destroy();
    window.myChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Avg Rating',
                data,
                backgroundColor: '#007bff'
            }]
        },
        options: {
            scales: {
                y: { beginAtZero: true, max: 10 }
            }
        }
    });
}

function exportData() {
    const text = entries.map(e => 
        `Date: ${e.timestamp}
Urge: ${e.urge}
Control: ${e.control}
Productive: ${e.productive}
Rating: ${e.rating}/10

`
    ).join("\n");

    const pdfBlob = new Blob([text], { type: "text/plain" });
    const pdfLink = document.createElement("a");
    pdfLink.href = URL.createObjectURL(pdfBlob);
    pdfLink.download = "ns_goal_data.txt";
    pdfLink.click();
}

renderEntries();

function toggleDarkMode() {
    document.body.classList.toggle("dark-mode");
    const isDark = document.body.classList.contains("dark-mode");
    localStorage.setItem("darkMode", isDark ? "true" : "false");
}

window.addEventListener("DOMContentLoaded", () => {
    if (localStorage.getItem("darkMode") === "true") {
        document.body.classList.add("dark-mode");
    }
});
