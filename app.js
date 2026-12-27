// =========================================================================
// 1. FIREBASE CONFIGURATION (akij-glass-portal)
// IMPORTANT: Paste your exact apiKey from Firebase Console -> Project Settings
// -> General -> Your apps -> web-portal -> SDK setup and configuration
// =========================================================================
const firebaseConfig = {
    apiKey: "AIzaSyAGVBFPt3i0xzboZjdSGroM5YESxYEGcaI",
    authDomain: "akij-glass-portal.firebaseapp.com",
    databaseURL: "https://akij-glass-portal-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "akij-glass-portal",
    storageBucket: "akij-glass-portal.firebasestorage.app",
    messagingSenderId: "586962407739",
    appId: "1:586962407739:web:1d0c6f3387090fd199271e"
};

let auth = null;
let rtdb = null;
let firebaseReady = false;

try {
    if (typeof firebase !== "undefined" && firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("PASTE_YOUR")) {
        firebase.initializeApp(firebaseConfig);
        auth = firebase.auth();
        rtdb = firebase.database();
        firebaseReady = true;
    }
} catch (err) {
    console.warn("Firebase init warning:", err);
}

let isAdmin = false;

let db = {
    mgmt: [
        { id: "1", sl: "1", name: "Engr. Sufal", designation: "Manager", enroll: "1001", email: "engr.sufal@gmail.com", contact: "01756567775", joining: "2020-01-15", dayOff: "Friday", blood: "B+", address: "Madhabpur, Habiganj" }
    ],
    nonMgmt: [
        { id: "101", sl: "1", name: "Md. Rahim Uddin", designation: "Sub-Assistant Engineer", enroll: "2001", contact: "01700000001", joining: "2021-03-10", dayOff: "Friday", blood: "O+", address: "Madhabpur, Habiganj" },
        { id: "102", sl: "2", name: "Md. Karim Mia", designation: "Technician", enroll: "2002", contact: "01700000002", joining: "2022-06-01", dayOff: "Saturday", blood: "A+", address: "Shaistaganj, Habiganj" }
    ],
    overtime: [],
    leave: [],
    docs: []
};

function objectToArray(obj) {
    if (!obj) return [];
    if (Array.isArray(obj)) return obj.filter(Boolean);
    return Object.keys(obj).map(k => ({ ...obj[k], id: String(obj[k].id || k) }));
}

function arrayToKeyedObject(arr) {
    const out = {};
    arr.forEach(item => {
        if (item && item.id) out[String(item.id)] = item;
    });
    return out;
}

// =========================================================================
// 2. REAL-TIME CLOUD SYNC (FIREBASE RTDB + LOCAL CACHE BACKUP)
// =========================================================================
function startRealtimeSync() {
    if (!firebaseReady || !rtdb) {
        try {
            const cached = localStorage.getItem("akij_cloud_cache_v1");
            if (cached) {
                const p = JSON.parse(cached);
                if (p.mgmt) db.mgmt = p.mgmt;
                if (p.nonMgmt) db.nonMgmt = p.nonMgmt;
                if (p.overtime) db.overtime = p.overtime;
                if (p.leave) db.leave = p.leave;
                if (p.docs) db.docs = p.docs;
            }
        } catch (e) {}
        renderAll();
        return;
    }

    rtdb.ref("portalData").on("value", (snapshot) => {
        const val = snapshot.val();
        if (!val) {
            rtdb.ref("portalData").set({
                mgmt: arrayToKeyedObject(db.mgmt),
                nonMgmt: arrayToKeyedObject(db.nonMgmt),
                overtime: {},
                leave: {},
                docs: {}
            });
            return;
        }
        db.mgmt = objectToArray(val.mgmt).map((e, i) => ({ ...e, id: String(e.id || i), sl: String(e.sl || (i + 1)) }));
        db.nonMgmt = objectToArray(val.nonMgmt).map((e, i) => ({ ...e, id: String(e.id || i), sl: String(e.sl || (i + 1)) }));
        db.overtime = objectToArray(val.overtime).map((o, i) => ({ ...o, id: String(o.id || i) }));
        db.leave = objectToArray(val.leave).map((l, i) => ({ ...l, id: String(l.id || i) }));
        db.docs = objectToArray(val.docs).map((d, i) => ({ ...d, id: String(d.id || i) }));

        db.mgmt.sort(sortBySL);
        db.nonMgmt.sort(sortBySL);

        try {
            localStorage.setItem("akij_cloud_cache_v1", JSON.stringify(db));
        } catch (e) {}

        renderAll();
    });
}

function sortBySL(a, b) {
    const na = Number(a.sl);
    const nb = Number(b.sl);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return String(a.sl || "").localeCompare(String(b.sl || ""));
}

function saveSectionToCloud(sectionName, dataArray) {
    try {
        localStorage.setItem("akij_cloud_cache_v1", JSON.stringify(db));
    } catch (e) {}

    if (firebaseReady && rtdb) {
        return rtdb.ref(`portalData/${sectionName}`).set(arrayToKeyedObject(dataArray))
            .catch(err => alert("Cloud sync failed: " + err.message));
    } else {
        alert("Warning: Firebase apiKey is not set in app.js yet. Data saved only in this browser.");
        renderAll();
        return Promise.resolve();
    }
}

// =========================================================================
// 3. LIVE CLOCK & WEATHER (MADHABPUR, HABIGANJ)
// =========================================================================
function getFormattedDate() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const month = now.toLocaleString("en-US", { month: "short" });
    const year = now.getFullYear();
    return `${day} ${month} ${year}`;
}

function updateClock() {
    const now = new Date();
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const dayEl = document.getElementById("live-day");
    const dateEl = document.getElementById("live-date");
    const timeEl = document.getElementById("live-time");
    if (dayEl) dayEl.textContent = days[now.getDay()];
    if (dateEl) dateEl.textContent = getFormattedDate();
    if (timeEl) timeEl.textContent = now.toLocaleTimeString("en-US", { hour12: true });
}

async function fetchLiveWeather() {
    try {
        const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=24.09&longitude=91.29&current=temperature_2m,relative_humidity_2m");
        const data = await res.json();
        if (data && data.current) {
            document.getElementById("live-temp").textContent = `Temp: ${data.current.temperature_2m}°C`;
            document.getElementById("live-hum").textContent = `Hum: ${data.current.relative_humidity_2m}%`;
        }
    } catch (e) {
        document.getElementById("live-temp").textContent = "Temp: 26°C";
        document.getElementById("live-hum").textContent = "Hum: 72%";
    }
}

function initMonthDefaults() {
    const currentYM = new Date().toISOString().slice(0, 7);
    const otFilter = document.getElementById("ot-month-filter");
    const leaveFilter = document.getElementById("leave-month-filter");
    if (otFilter && !otFilter.value) otFilter.value = currentYM;
    if (leaveFilter && !leaveFilter.value) leaveFilter.value = currentYM;
}

setInterval(updateClock, 1000);
initMonthDefaults();
updateClock();
fetchLiveWeather();
setInterval(fetchLiveWeather, 600000);

// =========================================================================
// 4. NAVIGATION & FIREBASE AUTHENTICATION
// =========================================================================
document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".content-section").forEach(s => s.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.target).classList.add("active");
    });
});

const authBtn = document.getElementById("auth-btn");
const changePassBtn = document.getElementById("change-pass-btn");

if (firebaseReady && auth) {
    auth.onAuthStateChanged((user) => {
        isAdmin = Boolean(user);
        syncAuthUI();
    });
}

authBtn.addEventListener("click", () => {
    if (isAdmin) {
        if (firebaseReady && auth) {
            auth.signOut();
        } else {
            isAdmin = false;
            syncAuthUI();
        }
    } else {
        document.getElementById("login-modal").classList.remove("hidden");
    }
});

changePassBtn.addEventListener("click", () => {
    document.getElementById("change-pass-modal").classList.remove("hidden");
});

function submitLogin(e) {
    if (e) e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    if (!firebaseReady || !auth) {
        alert("Please paste your Firebase apiKey in app.js first so Admin Login can connect to Firebase Authentication.");
        return;
    }

    const submitBtn = document.getElementById("login-submit-btn");
    if (submitBtn) submitBtn.textContent = "Logging in...";

    auth.signInWithEmailAndPassword(email, password)
        .then(() => {
            closeModal("login-modal");
            document.getElementById("login-password").value = "";
        })
        .catch((err) => {
            alert("Login failed: " + err.message);
        })
        .finally(() => {
            if (submitBtn) submitBtn.textContent = "Login";
        });
}

function submitChangePassword(e) {
    if (e) e.preventDefault();
    const p1 = document.getElementById("new-password").value;
    const p2 = document.getElementById("confirm-password").value;
    if (p1 !== p2) return alert("Passwords do not match!");

    if (firebaseReady && auth && auth.currentUser) {
        auth.currentUser.updatePassword(p1)
            .then(() => {
                closeModal("change-pass-modal");
                document.getElementById("new-password").value = "";
                document.getElementById("confirm-password").value = "";
                alert("Firebase Admin password updated successfully!");
            })
            .catch((err) => {
                alert("Password update failed (try logging out and back in first): " + err.message);
            });
    }
}

function toggleForgotInfo(e) {
    e.preventDefault();
    document.getElementById("forgot-info").classList.toggle("hidden");
}

function sendFirebasePasswordReset() {
    const email = document.getElementById("login-email").value.trim() || "engr.sufal@gmail.com";
    if (!firebaseReady || !auth) {
        alert("Please set your Firebase apiKey in app.js first, or contact 01756567775.");
        return;
    }
    auth.sendPasswordResetEmail(email)
        .then(() => {
            alert("Password reset email sent to " + email + "! Check your inbox/spam folder.");
        })
        .catch((err) => {
            alert("Could not send reset email: " + err.message);
        });
}

function syncAuthUI() {
    document.querySelectorAll(".admin-only").forEach(el => {
        el.classList.toggle("hidden", !isAdmin);
    });
    if (isAdmin) {
        authBtn.textContent = "Logout";
        authBtn.className = "btn btn-danger";
        changePassBtn.classList.remove("hidden");
    } else {
        authBtn.textContent = "Login";
        authBtn.className = "btn btn-primary";
        changePassBtn.classList.add("hidden");
    }
    renderAll();
}

function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
}

function closeDocViewModal() {
    document.getElementById("doc-view-body").innerHTML = "";
    document.getElementById("doc-view-modal").classList.add("hidden");
}

// =========================================================================
// 5. GLOBAL TABLE ACTION DELEGATION (EDIT, REMOVE, VIEW)
// =========================================================================
document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-action");
    const id = String(btn.getAttribute("data-id") || "");

    if (action === "edit-mgmt") editEmp("mgmt", id);
    else if (action === "remove-mgmt") deleteEmp("mgmt", id);
    else if (action === "edit-non-mgmt") editEmp("non-mgmt", id);
    else if (action === "remove-non-mgmt") deleteEmp("non-mgmt", id);
    else if (action === "edit-ot") openOTModal(id);
    else if (action === "remove-ot") deleteOT(id);
    else if (action === "edit-leave") openLeaveModal(id);
    else if (action === "remove-leave") deleteLeave(id);
    else if (action === "view-doc") viewDoc(id);
    else if (action === "remove-doc") deleteDoc(id);
});

// =========================================================================
// 6. MANAGEMENT & NON-MANAGEMENT MANPOWER
// =========================================================================
function renderEmployees() {
    const mgmtBody = document.getElementById("mgmt-tbody");
    mgmtBody.innerHTML = db.mgmt.map((emp, idx) => `
        <tr>
            <td>${emp.sl || (idx + 1)}</td>
            <td>${emp.name || ""}</td>
            <td>${emp.designation || ""}</td>
            <td>${emp.enroll || ""}</td>
            <td>${emp.email ? `<a href="mailto:${emp.email}" style="color:#38bdf8; text-decoration:underline;">${emp.email}</a>` : "-"}</td>
            <td>${emp.contact || ""}</td>
            <td>${emp.joining || ""}</td>
            <td>${emp.dayOff || ""}</td>
            <td>${emp.blood || ""}</td>
            <td>${emp.address || ""}</td>
            <td class="admin-only ${isAdmin ? "" : "hidden"}">
                <button type="button" class="btn btn-warning btn-sm" data-action="edit-mgmt" data-id="${emp.id}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="remove-mgmt" data-id="${emp.id}">Remove</button>
            </td>
        </tr>
    `).join("");

    const nonMgmtBody = document.getElementById("non-mgmt-tbody");
    nonMgmtBody.innerHTML = db.nonMgmt.map((emp, idx) => `
        <tr>
            <td>${emp.sl || (idx + 1)}</td>
            <td>${emp.name || ""}</td>
            <td>${emp.designation || ""}</td>
            <td>${emp.enroll || ""}</td>
            <td>${emp.contact || ""}</td>
            <td>${emp.joining || ""}</td>
            <td>${emp.dayOff || ""}</td>
            <td>${emp.blood || ""}</td>
            <td>${emp.address || ""}</td>
            <td class="admin-only ${isAdmin ? "" : "hidden"}">
                <button type="button" class="btn btn-warning btn-sm" data-action="edit-non-mgmt" data-id="${emp.id}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="remove-non-mgmt" data-id="${emp.id}">Remove</button>
            </td>
        </tr>
    `).join("");
}

function openEmpModal(type, emp = null) {
    const list = type === "mgmt" ? db.mgmt : db.nonMgmt;
    document.getElementById("emp-type").value = type;
    document.getElementById("emp-id").value = emp ? String(emp.id) : "";
    document.getElementById("emp-modal-title").textContent = (emp ? "Edit " : "Add ") + (type === "mgmt" ? "Management Employee" : "Non-Management Employee");

    const desigSelect = document.getElementById("emp-designation");
    const emailGroup = document.getElementById("emp-email-group");

    if (type === "mgmt") {
        desigSelect.innerHTML = `
            <option value="Manager">Manager</option>
            <option value="Deputy Manager">Deputy Manager</option>
            <option value="Asst. Manager">Asst. Manager</option>
        `;
        emailGroup.classList.remove("hidden");
        document.getElementById("emp-email").required = true;
    } else {
        desigSelect.innerHTML = `
            <option value="Sub-Assistant Engineer">Sub-Assistant Engineer</option>
            <option value="Technician">Technician</option>
        `;
        emailGroup.classList.add("hidden");
        document.getElementById("emp-email").required = false;
    }

    document.getElementById("emp-sl").value = emp ? (emp.sl || "") : String(list.length + 1);
    document.getElementById("emp-name").value = emp ? emp.name : "";
    if (emp) desigSelect.value = emp.designation;
    document.getElementById("emp-enroll").value = emp ? emp.enroll : "";
    document.getElementById("emp-email").value = emp ? (emp.email || "") : "";
    document.getElementById("emp-contact").value = emp ? emp.contact : "";
    document.getElementById("emp-joining").value = emp ? emp.joining : "";
    document.getElementById("emp-dayoff").value = emp ? emp.dayOff : "Friday";
    document.getElementById("emp-blood").value = emp ? emp.blood : "O+";
    document.getElementById("emp-address").value = emp ? emp.address : "";

    document.getElementById("emp-modal").classList.remove("hidden");
}

function submitEmployeeForm(e) {
    if (e) e.preventDefault();
    const type = document.getElementById("emp-type").value;
    const id = String(document.getElementById("emp-id").value || "");
    const list = type === "mgmt" ? db.mgmt : db.nonMgmt;

    const emailVal = document.getElementById("emp-email").value.trim();
    if (type === "mgmt" && emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        return alert("Please enter a valid Email address (e.g., name@domain.com).");
    }

    const customSl = document.getElementById("emp-sl").value.trim() || String(list.length + 1);

    const record = {
        id: id || String(Date.now()),
        sl: customSl,
        name: document.getElementById("emp-name").value.trim(),
        designation: document.getElementById("emp-designation").value,
        enroll: document.getElementById("emp-enroll").value.trim(),
        contact: document.getElementById("emp-contact").value.trim(),
        joining: document.getElementById("emp-joining").value,
        dayOff: document.getElementById("emp-dayoff").value,
        blood: document.getElementById("emp-blood").value,
        address: document.getElementById("emp-address").value.trim()
    };
    if (type === "mgmt") record.email = emailVal;

    if (id) {
        const idx = list.findIndex(x => String(x.id) === id);
        if (idx !== -1) list[idx] = record;
    } else {
        list.push(record);
    }

    list.sort(sortBySL);
    saveSectionToCloud(type === "mgmt" ? "mgmt" : "nonMgmt", list);
    closeModal("emp-modal");
}

function editEmp(type, id) {
    const list = type === "mgmt" ? db.mgmt : db.nonMgmt;
    const emp = list.find(x => String(x.id) === String(id));
    if (emp) openEmpModal(type, emp);
}

function deleteEmp(type, id) {
    const targetId = String(id);
    if (type === "mgmt") {
        db.mgmt = db.mgmt.filter(x => String(x.id) !== targetId);
        saveSectionToCloud("mgmt", db.mgmt);
    } else {
        db.nonMgmt = db.nonMgmt.filter(x => String(x.id) !== targetId);
        saveSectionToCloud("nonMgmt", db.nonMgmt);
    }
}

// =========================================================================
// 7. OVERTIME MANAGEMENT (NON-MANAGEMENT ONLY)
// =========================================================================
function syncOTEmployeeFields() {
    const empId = String(document.getElementById("ot-emp-select").value);
    const emp = db.nonMgmt.find(e => String(e.id) === empId);
    document.getElementById("ot-designation-view").value = emp ? emp.designation : "";
    document.getElementById("ot-enroll-view").value = emp ? emp.enroll : "";
}

function calcOTWorkingHours() {
    const start = document.getElementById("ot-start-time").value;
    const end = document.getElementById("ot-end-time").value;
    if (!start || !end) return;

    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    let startMins = sh * 60 + sm;
    let endMins = eh * 60 + em;
    if (endMins < startMins) endMins += 24 * 60;

    const diffHours = ((endMins - startMins) / 60).toFixed(2);
    document.getElementById("ot-hours").value = parseFloat(diffHours);
}

function renderOvertime() {
    const monthFilter = document.getElementById("ot-month-filter").value;
    const filtered = monthFilter
        ? db.overtime.filter(o => String(o.date || "").startsWith(monthFilter))
        : db.overtime;
    const tbody = document.getElementById("ot-tbody");

    tbody.innerHTML = filtered.map((ot, idx) => {
        const emp = db.nonMgmt.find(e => String(e.id) === String(ot.empId));
        const empName = emp ? emp.name : (ot.empName || "Unknown");
        const empDesig = emp ? emp.designation : (ot.empDesignation || "-");
        const empEnroll = emp ? emp.enroll : (ot.empEnroll || "-");
        return `
            <tr>
                <td>${idx + 1}</td>
                <td>${empName}</td>
                <td>${empDesig}</td>
                <td>${empEnroll}</td>
                <td>${ot.date || ""}</td>
                <td>${ot.startTime || "-"}</td>
                <td>${ot.endTime || "-"}</td>
                <td>${ot.hours} hrs</td>
                <td>${ot.remarks || "-"}</td>
                <td class="admin-only ${isAdmin ? "" : "hidden"}">
                    <button type="button" class="btn btn-warning btn-sm" data-action="edit-ot" data-id="${ot.id}">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" data-action="remove-ot" data-id="${ot.id}">Remove</button>
                </td>
            </tr>
        `;
    }).join("");
}

function openOTModal(id = null) {
    if (db.nonMgmt.length === 0) return alert("Please add Non-Management employees first.");
    const sel = document.getElementById("ot-emp-select");
    sel.innerHTML = db.nonMgmt.map(e => `<option value="${e.id}">${e.name}</option>`).join("");

    const item = id ? db.overtime.find(o => String(o.id) === String(id)) : null;
    document.getElementById("ot-id").value = item ? String(item.id) : "";
    document.getElementById("ot-modal-title").textContent = item ? "Edit Overtime Record" : "Post Overtime";
    if (item && db.nonMgmt.some(e => String(e.id) === String(item.empId))) {
        sel.value = String(item.empId);
    }
    syncOTEmployeeFields();

    document.getElementById("ot-date").value = item ? item.date : new Date().toISOString().slice(0, 10);
    document.getElementById("ot-start-time").value = item ? (item.startTime || "") : "";
    document.getElementById("ot-end-time").value = item ? (item.endTime || "") : "";
    document.getElementById("ot-hours").value = item ? item.hours : "";
    document.getElementById("ot-remarks").value = item ? item.remarks : "";

    document.getElementById("ot-modal").classList.remove("hidden");
}

function submitOvertimeForm(e) {
    if (e) e.preventDefault();
    const id = String(document.getElementById("ot-id").value || "");
    const empId = String(document.getElementById("ot-emp-select").value);
    const emp = db.nonMgmt.find(x => String(x.id) === empId) || {};
    const otDate = String(document.getElementById("ot-date").value || new Date().toISOString().slice(0, 10));

    const record = {
        id: id || String(Date.now()),
        empId: empId,
        empName: emp.name || "",
        empDesignation: emp.designation || "",
        empEnroll: emp.enroll || "",
        date: otDate,
        startTime: document.getElementById("ot-start-time").value,
        endTime: document.getElementById("ot-end-time").value,
        hours: parseFloat(document.getElementById("ot-hours").value) || 0,
        remarks: document.getElementById("ot-remarks").value.trim()
    };

    if (id) {
        const idx = db.overtime.findIndex(o => String(o.id) === id);
        if (idx !== -1) db.overtime[idx] = record;
    } else {
        db.overtime.push(record);
    }

    const monthFilter = document.getElementById("ot-month-filter");
    if (monthFilter && otDate) {
        monthFilter.value = otDate.slice(0, 7);
    }

    saveSectionToCloud("overtime", db.overtime);
    closeModal("ot-modal");
}

function deleteOT(id) {
    const targetId = String(id);
    db.overtime = db.overtime.filter(o => String(o.id) !== targetId);
    saveSectionToCloud("overtime", db.overtime);
}

// =========================================================================
// 8. LEAVE MANAGEMENT (NON-MANAGEMENT ONLY + STRICT CAPS)
// =========================================================================
function calcLeaveDays() {
    const f = document.getElementById("leave-from").value;
    const t = document.getElementById("leave-to").value;
    if (!f || !t) return 0;
    const diff = (new Date(t) - new Date(f)) / (1000 * 60 * 60 * 24) + 1;
    const days = diff > 0 ? Math.round(diff) : 0;
    document.getElementById("leave-days-preview").textContent = `Total Days: ${days}`;
    return days;
}

function getUsedLeaveDays(empId, type, year, excludeLeaveId = null) {
    return db.leave
        .filter(l => String(l.empId) === String(empId) && l.type === type && String(l.from || "").startsWith(year) && String(l.id) !== String(excludeLeaveId))
        .reduce((sum, l) => sum + (Number(l.days) || 0), 0);
}

function renderLeave() {
    const monthFilter = document.getElementById("leave-month-filter").value;
    const filtered = monthFilter
        ? db.leave.filter(l => String(l.from || "").startsWith(monthFilter))
        : db.leave;
    const tbody = document.getElementById("leave-tbody");

    tbody.innerHTML = filtered.map((lv, idx) => {
        const emp = db.nonMgmt.find(e => String(e.id) === String(lv.empId));
        const empEnroll = emp ? emp.enroll : (lv.empEnroll || "-");
        const empName = emp ? emp.name : (lv.empName || "Unknown");
        const empDesig = emp ? emp.designation : (lv.empDesignation || "-");

        const yr = String(lv.from || "").slice(0, 4);
        const used = getUsedLeaveDays(lv.empId, lv.type, yr);
        let quotaText = "Uncapped";
        if (lv.type === "SL") quotaText = `${Math.max(0, 14 - used)} / 14 days left`;
        if (lv.type === "CL") quotaText = `${Math.max(0, 10 - used)} / 10 days left`;

        return `
            <tr>
                <td>${idx + 1}</td>
                <td>${empEnroll}</td>
                <td>${empName}</td>
                <td>${empDesig}</td>
                <td><strong>${lv.type}</strong></td>
                <td>${lv.from}</td>
                <td>${lv.to}</td>
                <td>${lv.days}</td>
                <td>${quotaText}</td>
                <td>${lv.reason}</td>
                <td class="admin-only ${isAdmin ? "" : "hidden"}">
                    <button type="button" class="btn btn-warning btn-sm" data-action="edit-leave" data-id="${lv.id}">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" data-action="remove-leave" data-id="${lv.id}">Remove</button>
                </td>
            </tr>
        `;
    }).join("");
}

function openLeaveModal(id = null) {
    if (db.nonMgmt.length === 0) return alert("Please add Non-Management employees first.");
    const sel = document.getElementById("leave-emp-select");
    sel.innerHTML = db.nonMgmt.map(e => `<option value="${e.id}">${e.name}</option>`).join("");

    const item = id ? db.leave.find(l => String(l.id) === String(id)) : null;
    document.getElementById("leave-id").value = item ? String(item.id) : "";
    document.getElementById("leave-modal-title").textContent = item ? "Edit Leave Record" : "Post Leave";
    if (item && db.nonMgmt.some(e => String(e.id) === String(item.empId))) {
        sel.value = String(item.empId);
    }
    document.getElementById("leave-type").value = item ? item.type : "SL";
    document.getElementById("leave-from").value = item ? item.from : new Date().toISOString().slice(0, 10);
    document.getElementById("leave-to").value = item ? item.to : new Date().toISOString().slice(0, 10);
    document.getElementById("leave-reason").value = item ? item.reason : "";
    calcLeaveDays();

    document.getElementById("leave-modal").classList.remove("hidden");
}

function submitLeaveForm(e) {
    if (e) e.preventDefault();
    const id = String(document.getElementById("leave-id").value || "");
    const empId = String(document.getElementById("leave-emp-select").value);
    const emp = db.nonMgmt.find(x => String(x.id) === empId) || {};
    const type = document.getElementById("leave-type").value;
    const from = String(document.getElementById("leave-from").value || "");
    const to = String(document.getElementById("leave-to").value || "");
    const days = calcLeaveDays();

    if (days <= 0) return alert("End date must be on or after Start date.");

    const yr = from.slice(0, 4);
    const alreadyUsed = getUsedLeaveDays(empId, type, yr, id);

    if (type === "SL" && (days > 14 || alreadyUsed + days > 14)) {
        return alert(`Denied! Maximum SL leave is 14 days. Already used: ${alreadyUsed} days, Remaining: ${14 - alreadyUsed} days.`);
    }
    if (type === "CL" && (days > 10 || alreadyUsed + days > 10)) {
        return alert(`Denied! Maximum CL leave is 10 days. Already used: ${alreadyUsed} days, Remaining: ${10 - alreadyUsed} days.`);
    }

    const record = {
        id: id || String(Date.now()),
        empId: empId,
        empEnroll: emp.enroll || "",
        empName: emp.name || "",
        empDesignation: emp.designation || "",
        type: type,
        from: from,
        to: to,
        days: days,
        reason: document.getElementById("leave-reason").value.trim()
    };

    if (id) {
        const idx = db.leave.findIndex(l => String(l.id) === id);
        if (idx !== -1) db.leave[idx] = record;
    } else {
        db.leave.push(record);
    }

    const monthFilter = document.getElementById("leave-month-filter");
    if (monthFilter && from) {
        monthFilter.value = from.slice(0, 7);
    }

    saveSectionToCloud("leave", db.leave);
    closeModal("leave-modal");
}

function deleteLeave(id) {
    const targetId = String(id);
    db.leave = db.leave.filter(l => String(l.id) !== targetId);
    saveSectionToCloud("leave", db.leave);
}

// =========================================================================
// 9. DOCUMENTS (<10MB CLOUD SYNCED + VIEW ONLY PREVIEW)
// =========================================================================
function triggerDocPicker() {
    const input = document.getElementById("doc-upload-input");
    if (input) input.click();
}

function handleDocUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const maxBytes = 10 * 1024 * 1024;
    if (file.size >= maxBytes) {
        alert("File size must be strictly less than 10MB!");
        event.target.value = "";
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        const newDoc = {
            id: String(Date.now()),
            name: file.name,
            mimeType: file.type || "application/octet-stream",
            size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
            date: getFormattedDate(),
            dataUrl: e.target.result
        };
        db.docs.push(newDoc);
        saveSectionToCloud("docs", db.docs);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
}

function dataUrlToArrayBuffer(dataUrl) {
    const base64 = dataUrl.split(",")[1];
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

function viewDoc(id) {
    const doc = db.docs.find(d => String(d.id) === String(id));
    if (!doc || !doc.dataUrl) return;

    const titleEl = document.getElementById("doc-view-title");
    const bodyEl = document.getElementById("doc-view-body");
    titleEl.textContent = doc.name;
    bodyEl.innerHTML = "";

    const lowerName = doc.name.toLowerCase();
    const mime = doc.mimeType || "";

    try {
        if (mime.startsWith("image/") || /\.(png|jpg|jpeg|gif|webp|bmp)$/.test(lowerName)) {
            bodyEl.innerHTML = `<img src="${doc.dataUrl}" alt="${doc.name}" style="max-width:100%; height:auto; display:block; margin:0 auto;">`;
        } else if (mime === "application/pdf" || lowerName.endsWith(".pdf")) {
            const buf = dataUrlToArrayBuffer(doc.dataUrl);
            const blob = new Blob([buf], { type: "application/pdf" });
            const url = URL.createObjectURL(blob) + "#toolbar=0";
            bodyEl.innerHTML = `<iframe src="${url}" style="width:100%; height:68vh; border:none;"></iframe>`;
        } else if (/\.(xlsx|xls|csv)$/.test(lowerName) && typeof XLSX !== "undefined") {
            const buf = dataUrlToArrayBuffer(doc.dataUrl);
            const workbook = XLSX.read(buf, { type: "array" });
            let html = "";
            workbook.SheetNames.forEach(sheetName => {
                const sheetHtml = XLSX.utils.sheet_to_html(workbook.Sheets[sheetName]);
                html += `<h4 style="margin:10px 0 6px; color:#0f1d30;">Sheet: ${sheetName}</h4><div style="overflow-x:auto; background:#fff; color:#000; padding:8px; border:1px solid #cbd5e1;">${sheetHtml}</div>`;
            });
            bodyEl.innerHTML = html || "<p>Empty spreadsheet.</p>";
        } else if (mime.startsWith("text/") || /\.(txt|json|md|log|xml|html|css|js)$/.test(lowerName)) {
            const buf = dataUrlToArrayBuffer(doc.dataUrl);
            const text = new TextDecoder().decode(buf);
            const pre = document.createElement("pre");
            pre.style.whiteSpace = "pre-wrap";
            pre.style.color = "#0f172a";
            pre.style.fontSize = "0.88rem";
            pre.textContent = text;
            bodyEl.appendChild(pre);
        } else {
            bodyEl.innerHTML = `<p style="padding:20px; text-align:center; color:#334155;">In-browser preview is not available for <strong>${doc.name}</strong> (${doc.size}). Use the Download button if needed.</p>`;
        }
    } catch (err) {
        bodyEl.innerHTML = `<p style="padding:20px; text-align:center; color:#dc2626;">Unable to render preview for <strong>${doc.name}</strong>.</p>`;
    }

    document.getElementById("doc-view-modal").classList.remove("hidden");
}

function renderDocs() {
    const tbody = document.getElementById("docs-tbody");
    tbody.innerHTML = db.docs.map((doc, idx) => `
        <tr>
            <td>${idx + 1}</td>
            <td>${doc.name}</td>
            <td>${doc.size}</td>
            <td>${doc.date}</td>
            <td class="actions-col-right">
                <div class="actions-group-right">
                    <button type="button" class="btn btn-primary btn-sm" data-action="view-doc" data-id="${doc.id}">View</button>
                    <a href="${doc.dataUrl}" download="${doc.name}" class="btn btn-success btn-sm" style="text-decoration:none;">Download</a>
                    <button type="button" class="btn btn-danger btn-sm admin-only ${isAdmin ? "" : "hidden"}" data-action="remove-doc" data-id="${doc.id}">Remove</button>
                </div>
            </td>
        </tr>
    `).join("");
}

function deleteDoc(id) {
    if (!isAdmin) return;
    const targetId = String(id);
    db.docs = db.docs.filter(d => String(d.id) !== targetId);
    saveSectionToCloud("docs", db.docs);
}

// =========================================================================
// 10. DASHBOARD KPI & PIE CHARTS
// =========================================================================
let otChartInstance = null;
let leaveChartInstance = null;

function updateDashboard() {
    document.getElementById("kpi-mgmt").textContent = db.mgmt.length;
    document.getElementById("kpi-non-mgmt").textContent = db.nonMgmt.length;
    document.getElementById("kpi-ot").textContent = db.overtime.length;
    document.getElementById("kpi-leave").textContent = db.leave.length;
    document.getElementById("kpi-docs").textContent = db.docs.length;

    const currentYear = new Date().getFullYear().toString();

    const otMap = {};
    db.overtime.filter(o => String(o.date || "").startsWith(currentYear)).forEach(o => {
        const emp = db.nonMgmt.find(e => String(e.id) === String(o.empId));
        const label = emp ? emp.name : (o.empName || "Unknown");
        otMap[label] = (otMap[label] || 0) + (Number(o.hours) || 0);
    });

    if (otChartInstance) otChartInstance.destroy();
    otChartInstance = new Chart(document.getElementById("otPieChart"), {
        type: "pie",
        data: {
            labels: Object.keys(otMap).length ? Object.keys(otMap) : ["No OT Data"],
            datasets: [{
                data: Object.values(otMap).length ? Object.values(otMap) : [1],
                backgroundColor: ["#38bdf8", "#d9232e", "#f59e0b", "#10b981", "#818cf8", "#f472b6"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "bottom", labels: { color: "#ffffff", font: { weight: "bold", size: 11 } } }
            }
        }
    });

    const leaveMap = { SL: 0, CL: 0, EL: 0, LWP: 0 };
    db.leave.filter(l => String(l.from || "").startsWith(currentYear)).forEach(l => {
        leaveMap[l.type] = (leaveMap[l.type] || 0) + (Number(l.days) || 0);
    });

    if (leaveChartInstance) leaveChartInstance.destroy();
    leaveChartInstance = new Chart(document.getElementById("leavePieChart"), {
        type: "pie",
        data: {
            labels: ["SL", "CL", "EL", "LWP"],
            datasets: [{
                data: [leaveMap.SL, leaveMap.CL, leaveMap.EL, leaveMap.LWP],
                backgroundColor: ["#ef4444", "#38bdf8", "#10b981", "#f59e0b"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "bottom", labels: { color: "#ffffff", font: { weight: "bold", size: 11 } } }
            }
        }
    });
}

// =========================================================================
// 11. EXCEL EXPORT
// =========================================================================
function exportTableToExcel(type) {
    let rows = [];
    let fileName = "";

    if (type === "mgmt") {
        fileName = "Management_Manpower.xlsx";
        rows = db.mgmt.map((e, i) => ({
            SL: e.sl || (i + 1), Name: e.name, Designation: e.designation, Enroll: e.enroll,
            Email: e.email, Contact: e.contact, Joining_Date: e.joining,
            Day_Off: e.dayOff, Blood_Group: e.blood, Address: e.address
        }));
    } else if (type === "non-mgmt") {
        fileName = "Non_Management_Manpower.xlsx";
        rows = db.nonMgmt.map((e, i) => ({
            SL: e.sl || (i + 1), Name: e.name, Designation: e.designation, Enroll: e.enroll,
            Contact: e.contact, Joining_Date: e.joining,
            Day_Off: e.dayOff, Blood_Group: e.blood, Address: e.address
        }));
    } else if (type === "overtime") {
        const m = document.getElementById("ot-month-filter").value;
        fileName = `Overtime_Records_${m || "All"}.xlsx`;
        const list = m ? db.overtime.filter(o => String(o.date || "").startsWith(m)) : db.overtime;
        rows = list.map((o, i) => {
            const emp = db.nonMgmt.find(e => String(e.id) === String(o.empId)) || {};
            return {
                SL: i + 1, Name: emp.name || o.empName, Designation: emp.designation || o.empDesignation, Enroll: emp.enroll || o.empEnroll,
                Date: o.date, Starting_Time: o.startTime, Ending_Time: o.endTime,
                Working_Hours: o.hours, Remarks: o.remarks
            };
        });
    } else if (type === "leave") {
        const m = document.getElementById("leave-month-filter").value;
        fileName = `Leave_Records_${m || "All"}.xlsx`;
        const list = m ? db.leave.filter(l => String(l.from || "").startsWith(m)) : db.leave;
        rows = list.map((l, i) => {
            const emp = db.nonMgmt.find(e => String(e.id) === String(l.empId)) || {};
            return {
                SL: i + 1, Enroll: emp.enroll || l.empEnroll, Name: emp.name || l.empName, Designation: emp.designation || l.empDesignation,
                Leave_Type: l.type, From: l.from, To: l.to, Total_Days: l.days,
                Reason: l.reason
            };
        });
    }

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Records");
    XLSX.writeFile(wb, fileName);
}

function renderAll() {
    renderEmployees();
    renderOvertime();
    renderLeave();
    renderDocs();
    updateDashboard();
}

startRealtimeSync();
