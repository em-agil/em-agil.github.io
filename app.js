let mgmtList = JSON.parse(localStorage.getItem('akij_mgmt') || '[]');
let nonMgmtList = JSON.parse(localStorage.getItem('akij_nonmgmt') || '[]');
let otList = JSON.parse(localStorage.getItem('akij_ot') || '[]');
let leaveList = JSON.parse(localStorage.getItem('akij_leave') || '[]');
let docList = JSON.parse(localStorage.getItem('akij_docs') || '[]');

const ADMIN_MOBILE = '01756567775';
const ADMIN_EMAIL = 'engr.sufal@gmail.com';
let adminPassword = localStorage.getItem('akij_admin_pass') || 'admin123';
let isAdminLoggedIn = sessionStorage.getItem('akij_admin_logged') === 'true';

const LEAVE_LIMITS = { SL: 14, CL: 10, EL: 20, LWP: Infinity };
let madhabpurWeatherText = 'Madhabpur, Habiganj: Fetching weather...';
const firebaseConfig = {
    apiKey: "AIzaSyAGVBFPt3i0xzboZjdSGroM5YESxYEGcaI",
    authDomain: "https://firebaseapp.com",
    databaseURL: "https://firebasedatabase.app",
    projectId: "akij-glass-portal",
    storageBucket: "akij-glass-portal.firebasestorage.app",
    messagingSenderId: "586962407739",
    appId: "1:586962407739:web:1d0c6f3387090fd199271e"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const dbRef = firebase.database().ref('akij_electrical_portal');

auth.onAuthStateChanged((user) => {
    isAdminLoggedIn = Boolean(user && user.email === ADMIN_EMAIL);
    updateAdminUI();
    if (document.getElementById('mgmtTableContainer')) refreshAll();
});

dbRef.on('value', (snapshot) => {
    const data = snapshot.val() || {};
    mgmtList = data.mgmt || new Array();
    nonMgmtList = data.nonMgmt || new Array();
    otList = data.ot || new Array();
    leaveList = data.leave || new Array();
    docList = data.docs || new Array();
    if (document.getElementById('mgmtTableContainer')) refreshAll();
});

function getTodayDateStr() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
}

function getCurrentMonthStr() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    return yyyy + '-' + mm;
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function makeField(labelText, inputType, id, options, readonly, required) {
    const group = el('div', 'form-group');
    group.appendChild(el('label', '', labelText));
    let input;
    if (inputType === 'select') {
        input = el('select');
        (options || new Array()).forEach(opt => {
            const o = el('option', '', opt.label);
            o.value = opt.value;
            input.appendChild(o);
        });
    } else {
        input = el('input');
        input.type = inputType;
        if (inputType === 'number') input.step = '0.01';
    }
    input.id = id;
    if (readonly) input.readOnly = true;
    if (required) input.required = true;
    group.appendChild(input);
    return group;
}

function sortByCustomSl(list) {
    list.sort((a, b) => {
        const sA = String(a.sl !== undefined ? a.sl : '');
        const sB = String(b.sl !== undefined ? b.sl : '');
        return sA.localeCompare(sB, undefined, { numeric: true, sensitivity: 'base' });
    });
}

function downloadCsvFile(filename, headers, rows) {
    if (!rows || rows.length === 0) {
        return alert('No records available to export for this selection.');
    }
    const escapeCsv = val => '"' + String(val !== undefined && val !== null ? val : '').replace(/"/g, '""') + '"';
    const lines = new Array(headers.map(escapeCsv).join(','));
    rows.forEach(r => lines.push(r.map(escapeCsv).join(',')));
    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
function buildLayout() {
    const root = document.getElementById('app');

    const sidebar = el('aside', 'sidebar');
    const animCard = el('div', 'animated-visual-card');
    const sideImg = el('img');
    sideImg.src = 'side-banner.jpg';
    sideImg.alt = 'AkijBashir Glass';
    animCard.appendChild(sideImg);
    animCard.appendChild(el('div', 'img-caption', 'Clarity Unmatched - 700 PPM Clear Glass'));
    sidebar.appendChild(animCard);

    const nav = el('ul', 'nav-menu');
    const tabs = new Array(
        { id: 'dashboard', label: 'Dashboard & Analytics' },
        { id: 'management', label: 'Management Manpower' },
        { id: 'nonmanagement', label: 'Non-Management Manpower' },
        { id: 'overtime', label: 'Overtime Management' },
        { id: 'leave', label: 'Leave Management' },
        { id: 'documents', label: 'Document Management' }
    );
    tabs.forEach((t, i) => {
        const li = el('li', i === 0 ? 'active' : '', t.label);
        li.onclick = () => switchTab(t.id, li);
        nav.appendChild(li);
    });
    sidebar.appendChild(nav);
    root.appendChild(sidebar);

    const main = el('main', 'main-content');
    const banner = el('header', 'profile-banner');

    const pInfo = el('div', 'profile-info');
    pInfo.appendChild(el('h1', '', 'Electrical Maintenance'));
    pInfo.appendChild(el('p', '', 'Akij Glass Industries Ltd. - Madhabpur, Habiganj'));
    banner.appendChild(pInfo);

    const hRight = el('div', 'header-right');
    const topRow = el('div', 'top-actions-row');
    topRow.appendChild(el('div', 'badge-dept', 'Overtime and Leave Management'));

    const adminBtn = el('button', 'btn-admin-top', 'Login');
    adminBtn.id = 'adminHeaderBtn';
    adminBtn.onclick = handleAdminHeaderClick;
    topRow.appendChild(adminBtn);

    const changePassBtn = el('button', 'btn-admin-top', 'Change Password');
    changePassBtn.id = 'adminChangePassBtn';
    changePassBtn.style.display = 'none';
    changePassBtn.onclick = () => openAdminModal('change');
    topRow.appendChild(changePassBtn);

    hRight.appendChild(topRow);

    const liveBox = el('div', 'live-info-box');
    const clockLine = el('div', '', '');
    clockLine.id = 'liveClockLine';
    const weatherLine = el('div', '', madhabpurWeatherText);
    weatherLine.id = 'liveWeatherLine';
    liveBox.appendChild(clockLine);
    liveBox.appendChild(weatherLine);
    hRight.appendChild(liveBox);

    banner.appendChild(hRight);
    main.appendChild(banner);

    const container = el('div', 'container');
    container.appendChild(buildDashboardSection());
    container.appendChild(buildMgmtSection());
    container.appendChild(buildNonMgmtSection());
    container.appendChild(buildOvertimeSection());
    container.appendChild(buildLeaveSection());
    container.appendChild(buildDocumentsSection());
    main.appendChild(container);
    root.appendChild(main);

    root.appendChild(buildAdminModal());
}
function buildAdminModal() {
    const overlay = el('div', 'modal-overlay');
    overlay.id = 'adminModalOverlay';
    const box = el('div', 'modal-box');
    const title = el('h2', '', 'Admin Access');
    title.id = 'adminModalTitle';
    box.appendChild(title);
    const bodyArea = el('div');
    bodyArea.id = 'adminModalBody';
    box.appendChild(bodyArea);
    overlay.appendChild(box);
    return overlay;
}

function openAdminModal(mode) {
    const overlay = document.getElementById('adminModalOverlay');
    const title = document.getElementById('adminModalTitle');
    const body = document.getElementById('adminModalBody');
    body.innerHTML = '';

    if (mode === 'login') {
        title.textContent = 'Admin Access';
        const passInp = el('input');
        passInp.type = 'password';
        passInp.id = 'adminLoginInput';
        passInp.placeholder = 'Enter Admin Password';
        body.appendChild(passInp);

        const btns = el('div', 'modal-btns');
        const loginBtn = el('button', 'btn btn-primary', 'Login');
        loginBtn.onclick = submitAdminLogin;
        const cancelBtn = el('button', 'btn btn-secondary', 'Cancel');
        cancelBtn.onclick = closeAdminModal;
        btns.appendChild(loginBtn);
        btns.appendChild(cancelBtn);
        body.appendChild(btns);

        const forgot = el('div', 'modal-link', 'Forgot Password? Reset via Mobile / Email');
        forgot.onclick = () => openAdminModal('reset');
        body.appendChild(forgot);
    } else if (mode === 'reset') {
        title.textContent = 'Reset Admin Password';
        const verifyInp = el('input');
        verifyInp.type = 'text';
        verifyInp.id = 'adminVerifyInput';
        verifyInp.placeholder = 'Enter Contact Number or Email';
        body.appendChild(verifyInp);

        const newPassInp = el('input');
        newPassInp.type = 'password';
        newPassInp.id = 'adminResetNewPass';
        newPassInp.placeholder = 'Enter New Password';
        body.appendChild(newPassInp);

        const btns = el('div', 'modal-btns');
        const saveBtn = el('button', 'btn btn-primary', 'Reset Password');
        saveBtn.onclick = submitPasswordReset;
        const backBtn = el('button', 'btn btn-secondary', 'Back');
        backBtn.onclick = () => openAdminModal('login');
        btns.appendChild(saveBtn);
        btns.appendChild(backBtn);
        body.appendChild(btns);
    } else if (mode === 'change') {
        title.textContent = 'Change Admin Password';
        const oldInp = el('input');
        oldInp.type = 'password';
        oldInp.id = 'adminOldPass';
        oldInp.placeholder = 'Current Password';
        body.appendChild(oldInp);

        const newInp = el('input');
        newInp.type = 'password';
        newInp.id = 'adminNewPass';
        newInp.placeholder = 'New Password';
        body.appendChild(newInp);

        const btns = el('div', 'modal-btns');
        const updBtn = el('button', 'btn btn-primary', 'Update Password');
        updBtn.onclick = submitPasswordChange;
        const cancelBtn = el('button', 'btn btn-secondary', 'Cancel');
        cancelBtn.onclick = closeAdminModal;
        btns.appendChild(updBtn);
        btns.appendChild(cancelBtn);
        body.appendChild(btns);
    }
    overlay.classList.add('open');
}

function closeAdminModal() { document.getElementById('adminModalOverlay').classList.remove('open'); }

function handleAdminHeaderClick() {
    if (isAdminLoggedIn) {
        if (confirm('Logout from Admin Mode?')) {
            auth.signOut();
        }
    } else {
        openAdminModal('login');
    }
}

function submitAdminLogin() {
    const pass = document.getElementById('adminLoginInput').value;
    auth.signInWithEmailAndPassword(ADMIN_EMAIL, pass)
        .then(() => {
            closeAdminModal();
        })
        .catch((err) => {
            alert('Admin Login Failed: ' + err.message);
        });
}

function submitPasswordReset() {
    const contactOrEmail = document.getElementById('adminVerifyInput').value.trim();
    const newPass = document.getElementById('adminResetNewPass').value.trim();
    if (contactOrEmail !== ADMIN_MOBILE && contactOrEmail.toLowerCase() !== ADMIN_EMAIL) {
        return alert('Verification failed! Enter the registered Mobile Number or Email.');
    }
    if (newPass.length < 4) return alert('Please enter a new password (at least 4 characters).');
    adminPassword = newPass;
    localStorage.setItem('akij_admin_pass', adminPassword);
    alert('Password reset successful! You can now log in with your new password.');
    openAdminModal('login');
}

function submitPasswordChange() {
    const oldP = document.getElementById('adminOldPass').value;
    const newP = document.getElementById('adminNewPass').value.trim();
    if (oldP !== adminPassword) return alert('Current password is incorrect.');
    if (newP.length < 4) return alert('New password must be at least 4 characters.');
    adminPassword = newP;
    localStorage.setItem('akij_admin_pass', adminPassword);
    alert('Password updated successfully!');
    closeAdminModal();
}

function updateAdminUI() {
    const btn = document.getElementById('adminHeaderBtn');
    const chgBtn = document.getElementById('adminChangePassBtn');
    if (isAdminLoggedIn) {
        btn.textContent = 'Logout';
        btn.classList.add('btn-admin-logged');
        chgBtn.style.display = 'inline-block';
    } else {
        btn.textContent = 'Login';
        btn.classList.remove('btn-admin-logged');
        chgBtn.style.display = 'none';
    }
}

function requireAdmin() {
    if (!isAdminLoggedIn) {
        alert('Admin Access Required! Please click "Login" at the top-right corner first.');
        openAdminModal('login');
        return false;
    }
    return true;
}

function startLiveClockAndWeather() {
    function tick() {
        const now = new Date();
        const dayStr = now.toLocaleDateString('en-US', { weekday: 'long' });
        const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const clockEl = document.getElementById('liveClockLine');
        if (clockEl) clockEl.textContent = timeStr + ' | ' + dayStr + ', ' + dateStr;
    }
    tick();
    setInterval(tick, 1000);

    const wEl = document.getElementById('liveWeatherLine');
    fetch('https://open-meteo.com')
        .then(res => res.json())
        .then(data => {
            if (data && data.current && wEl) {
                wEl.textContent = 'Madhabpur, Habiganj: ' + data.current.temperature_2m + '°C | Humidity: ' + data.current.relative_humidity_2m + '%';
            }
        })
        .catch(() => {
            if (wEl) wEl.textContent = 'Madhabpur, Habiganj: 21°C | Humidity: 68%';
        });
}
function buildDashboardSection() {
    const sec = el('section', 'section active');
    sec.id = 'dashboard';

    const grid = el('div', 'cards-grid');
    const cards = new Array(
        { cls: 'mgmt', title: 'Management Employees', id: 'dashMgmtCount', sub: 'Manager to Asst. Engineer' },
        { cls: 'nonmgmt', title: 'Non-Management Employees', id: 'dashNonMgmtCount', sub: 'Sub-Asst. Engineer & Technician' },
        { cls: 'ot', title: 'Total Overtime Hours', id: 'dashOtHours', sub: 'Non-Management Cumulative OT' },
        { cls: 'leave', title: 'Total Leave Days Spent', id: 'dashLeaveDays', sub: 'SL, CL, EL & LWP Recorded' },
        { cls: 'docs', title: 'Attached Documents', id: 'dashDocCount', sub: 'Files' }
    );
    cards.forEach(c => {
        const card = el('div', 'stat-card ' + c.cls);
        card.appendChild(el('h3', '', c.title));
        const val = el('div', 'value', '0');
        val.id = c.id;
        card.appendChild(val);
        card.appendChild(el('div', 'sub', c.sub));
        grid.appendChild(card);
    });
    sec.appendChild(grid);

    const chartsBox = el('div', 'charts-container');
    const header = el('div', 'charts-header');
    header.appendChild(el('h3', '', 'Monthly Overtime & Leave Pie Charts'));
    const pickerWrap = el('div');
    pickerWrap.appendChild(el('label', '', 'Select Month: '));
    const monthInp = el('input');
    monthInp.type = 'month';
    monthInp.id = 'chartMonthFilter';
    monthInp.onchange = renderCharts;
    pickerWrap.appendChild(monthInp);
    header.appendChild(pickerWrap);
    chartsBox.appendChild(header);

    const cGrid = el('div', 'charts-grid');
    const b1 = el('div', 'chart-box');
    b1.appendChild(el('h4', '', 'Monthly Overtime History'));
    const w1 = el('div', 'canvas-wrapper');
    const c1 = el('canvas');
    c1.id = 'otPieChart';
    c1.width = 185;
    c1.height = 185;
    const leg1 = el('div', 'chart-legend');
    leg1.id = 'otPieLegend';
    w1.appendChild(c1);
    w1.appendChild(leg1);
    b1.appendChild(w1);

    const b2 = el('div', 'chart-box');
    b2.appendChild(el('h4', '', 'Monthly Leave History'));
    const w2 = el('div', 'canvas-wrapper');
    const c2 = el('canvas');
    c2.id = 'leavePieChart';
    c2.width = 185;
    c2.height = 185;
    const leg2 = el('div', 'chart-legend');
    leg2.id = 'leavePieLegend';
    w2.appendChild(c2);
    w2.appendChild(leg2);
    b2.appendChild(w2);

    cGrid.appendChild(b1);
    cGrid.appendChild(b2);
    chartsBox.appendChild(cGrid);
    sec.appendChild(chartsBox);
    return sec;
}

const DAYS_OPTS = new Array('Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday').map(d => ({ label: d, value: d }));
const BLOOD_OPTS = new Array({ label: '-- Select --', value: '' }).concat(new Array('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-').map(b => ({ label: b, value: b })));

function buildMgmtSection() {
    const sec = el('section', 'section');
    sec.id = 'management';

    const panel = el('div', 'panel admin-only-panel');
    const title = el('div', 'panel-title');
    const span = el('span', '', 'Add Management Employee');
    span.id = 'mgmtFormTitle';
    title.appendChild(span);
    panel.appendChild(title);

    const form = el('form');
    form.id = 'mgmtForm';
    form.onsubmit = saveManagement;
    const hid = el('input');
    hid.type = 'hidden';
    hid.id = 'mgmtEditIndex';
    hid.value = '-1';
    form.appendChild(hid);

    const grid = el('div', 'form-grid');
    const mgmtDesig = new Array({ label: '-- Select --', value: '' }).concat(new Array('Manager', 'Deputy Manager', 'Asst. Manager', 'Sr. Engineer', 'Engineer', 'Asst. Engineer').map(d => ({ label: d, value: d })));
    grid.appendChild(makeField('Sl *', 'text', 'mgmtSl', null, false, true));
    grid.appendChild(makeField('Name *', 'text', 'mgmtName', null, false, true));
    grid.appendChild(makeField('Designation *', 'select', 'mgmtDesignation', mgmtDesig, false, true));
    grid.appendChild(makeField('Enroll ID *', 'text', 'mgmtEnroll', null, false, true));
    grid.appendChild(makeField('E-mail *', 'email', 'mgmtEmail', null, false, true));
    grid.appendChild(makeField('Contact Number *', 'text', 'mgmtContact', null, false, true));
    grid.appendChild(makeField('Joining Date *', 'date', 'mgmtJoining', null, false, true));
    grid.appendChild(makeField('Day Off *', 'select', 'mgmtDayOff', DAYS_OPTS, false, true));
    grid.appendChild(makeField('Blood Group *', 'select', 'mgmtBlood', BLOOD_OPTS, false, true));
    grid.appendChild(makeField('Address *', 'text', 'mgmtAddress', null, false, true));
    form.appendChild(grid);

    const btns = el('div', 'btn-row');
    const subBtn = el('button', 'btn btn-primary', 'Save Employee');
    subBtn.type = 'submit';
    subBtn.id = 'mgmtSubmitBtn';
    const clrBtn = el('button', 'btn btn-secondary', 'Clear');
    clrBtn.type = 'button';
    clrBtn.onclick = resetMgmtForm;
    btns.appendChild(subBtn);
    btns.appendChild(clrBtn);
    form.appendChild(btns);
    panel.appendChild(form);
    sec.appendChild(panel);

    const listPanel = el('div', 'panel');
    const listHead = el('div', 'panel-title');
    listHead.appendChild(el('span', '', 'Management Manpower List'));
    const expBtn = el('button', 'btn-export', 'Export Excel / CSV');
    expBtn.type = 'button';
    expBtn.onclick = exportMgmtCsv;
    listHead.appendChild(expBtn);
    listPanel.appendChild(listHead);

    const tblWrap = el('div', 'table-responsive');
    tblWrap.id = 'mgmtTableContainer';
    listPanel.appendChild(tblWrap);
    sec.appendChild(listPanel);
    return sec;
}
function buildNonMgmtSection() {
    const sec = el('section', 'section');
    sec.id = 'nonmanagement';

    const panel = el('div', 'panel admin-only-panel');
    const title = el('div', 'panel-title');
    const span = el('span', '', 'Add Non-Management Employee');
    span.id = 'nonMgmtFormTitle';
    title.appendChild(span);
    panel.appendChild(title);

    const form = el('form');
    form.id = 'nonMgmtForm';
    form.onsubmit = saveNonManagement;
    const hid = el('input');
    hid.type = 'hidden';
    hid.id = 'nonMgmtEditIndex';
    hid.value = '-1';
    form.appendChild(hid);

    const grid = el('div', 'form-grid');
    const nonMgmtDesig = new Array(
        { label: '-- Select --', value: '' },
        { label: 'Sub-assistant Engineer', value: 'Sub-assistant Engineer' },
        { label: 'Technician', value: 'Technician' }
    );
    grid.appendChild(makeField('Sl *', 'text', 'nonMgmtSl', null, false, true));
    grid.appendChild(makeField('Name *', 'text', 'nonMgmtName', null, false, true));
    grid.appendChild(makeField('Designation *', 'select', 'nonMgmtDesignation', nonMgmtDesig, false, true));
    grid.appendChild(makeField('Enroll ID *', 'text', 'nonMgmtEnroll', null, false, true));
    grid.appendChild(makeField('Contact Number *', 'text', 'nonMgmtContact', null, false, true));
    grid.appendChild(makeField('Joining Date *', 'date', 'nonMgmtJoining', null, false, true));
    grid.appendChild(makeField('Day Off *', 'select', 'nonMgmtDayOff', DAYS_OPTS, false, true));
    grid.appendChild(makeField('Blood Group *', 'select', 'nonMgmtBlood', BLOOD_OPTS, false, true));
    grid.appendChild(makeField('Address *', 'text', 'nonMgmtAddress', null, false, true));
    form.appendChild(grid);

    const btns = el('div', 'btn-row');
    const subBtn = el('button', 'btn btn-primary', 'Save Employee');
    subBtn.type = 'submit';
    subBtn.id = 'nonMgmtSubmitBtn';
    const clrBtn = el('button', 'btn btn-secondary', 'Clear');
    clrBtn.type = 'button';
    clrBtn.onclick = resetNonMgmtForm;
    btns.appendChild(subBtn);
    btns.appendChild(clrBtn);
    form.appendChild(btns);
    panel.appendChild(form);
    sec.appendChild(panel);

    const listPanel = el('div', 'panel');
    const listHead = el('div', 'panel-title');
    listHead.appendChild(el('span', '', 'Non-Management Manpower List'));
    const expBtn = el('button', 'btn-export', 'Export Excel / CSV');
    expBtn.type = 'button';
    expBtn.onclick = exportNonMgmtCsv;
    listHead.appendChild(expBtn);
    listPanel.appendChild(listHead);

    const tblWrap = el('div', 'table-responsive');
    tblWrap.id = 'nonMgmtTableContainer';
    listPanel.appendChild(tblWrap);
    sec.appendChild(listPanel);
    return sec;
}

function buildOvertimeSection() {
    const sec = el('section', 'section');
    sec.id = 'overtime';

    const panel = el('div', 'panel admin-only-panel');
    const title = el('div', 'panel-title');
    const span = el('span', '', 'Record Overtime (Non-Management Only)');
    span.id = 'otFormTitle';
    title.appendChild(span);
    panel.appendChild(title);

    const form = el('form');
    form.id = 'otForm';
    form.onsubmit = saveOvertime;
    const hid = el('input');
    hid.type = 'hidden';
    hid.id = 'otEditIndex';
    hid.value = '-1';
    form.appendChild(hid);

    const grid = el('div', 'form-grid');
    grid.appendChild(makeField('Sl *', 'text', 'otSl', null, false, true));
    grid.appendChild(makeField('Name *', 'select', 'otEmployeeSelect', new Array(), false, true));
    grid.appendChild(makeField('Designation', 'text', 'otDesignation', null, true, false));
    grid.appendChild(makeField('Enroll', 'text', 'otEnroll', null, true, false));
    grid.appendChild(makeField('Date *', 'date', 'otDate', null, false, true));
    grid.appendChild(makeField('Starting Time *', 'time', 'otStart', null, false, true));
    grid.appendChild(makeField('Ending Time *', 'time', 'otEnd', null, false, true));
    grid.appendChild(makeField('Total Hour *', 'number', 'otHours', null, false, true));
    grid.appendChild(makeField('Remarks *', 'text', 'otRemarks', null, false, true));
    form.appendChild(grid);

    const btns = el('div', 'btn-row');
    const subBtn = el('button', 'btn btn-primary', 'Post Overtime');
    subBtn.type = 'submit';
    subBtn.id = 'otSubmitBtn';
    const clrBtn = el('button', 'btn btn-secondary', 'Clear');
    clrBtn.type = 'button';
    clrBtn.onclick = resetOtForm;
    btns.appendChild(subBtn);
    btns.appendChild(clrBtn);
    form.appendChild(btns);
    panel.appendChild(form);
    sec.appendChild(panel);

    const listPanel = el('div', 'panel');
    const listHead = el('div', 'panel-title');
    listHead.appendChild(el('span', '', 'Overtime Records'));
    const expWrap = el('div', 'export-controls');
    const mInp = el('input');
    mInp.type = 'month';
    mInp.id = 'otExportMonth';
    const expBtn = el('button', 'btn-export', 'Export Excel / CSV');
    expBtn.type = 'button';
    expBtn.onclick = exportOtCsv;
    expWrap.appendChild(el('span', '', 'Month:'));
    expWrap.appendChild(mInp);
    expWrap.appendChild(expBtn);
    listHead.appendChild(expWrap);
    listPanel.appendChild(listHead);

    const tblWrap = el('div', 'table-responsive');
    tblWrap.id = 'otTableContainer';
    listPanel.appendChild(tblWrap);
    sec.appendChild(listPanel);
    return sec;
}
function buildLeaveSection() {
    const sec = el('section', 'section');
    sec.id = 'leave';

    const panel = el('div', 'panel admin-only-panel');
    const title = el('div', 'panel-title');
    const span = el('span', '', 'Post Leave Record (Non-Management Only)');
    span.id = 'leaveFormTitle';
    title.appendChild(span);
    panel.appendChild(title);

    const bar = el('div', 'leave-quota-bar');
    bar.appendChild(el('span', '', 'Max Leave Limit:'));
    bar.appendChild(el('span', 'quota-pill', 'SL: 14'));
    bar.appendChild(el('span', 'quota-pill', 'CL: 10'));
    bar.appendChild(el('span', 'quota-pill', 'EL: 20'));
    bar.appendChild(el('span', 'quota-pill', 'LWP: Not Fixed'));
    panel.appendChild(bar);

    const bal = el('div', 'balance-status');
    bal.id = 'employeeLeaveBalanceBox';
    panel.appendChild(bal);

    const form = el('form');
    form.id = 'leaveForm';
    form.onsubmit = saveLeave;
    const hid = el('input');
    hid.type = 'hidden';
    hid.id = 'leaveEditIndex';
    hid.value = '-1';
    form.appendChild(hid);

    const grid = el('div', 'form-grid');
    const leaveTypes = new Array(
        { label: '-- Select Type --', value: '' },
        { label: 'SL', value: 'SL' },
        { label: 'CL', value: 'CL' },
        { label: 'EL', value: 'EL' },
        { label: 'LWP', value: 'LWP' }
    );
    grid.appendChild(makeField('Sl *', 'text', 'leaveSl', null, false, true));
    grid.appendChild(makeField('Name *', 'select', 'leaveEmployeeSelect', new Array(), false, true));
    grid.appendChild(makeField('Designation', 'text', 'leaveDesignation', null, true, false));
    grid.appendChild(makeField('Enroll', 'text', 'leaveEnroll', null, true, false));
    grid.appendChild(makeField('Type of Leave *', 'select', 'leaveType', leaveTypes, false, true));
    grid.appendChild(makeField('Starting Date *', 'date', 'leaveStart', null, false, true));
    grid.appendChild(makeField('Ending Date *', 'date', 'leaveEnd', null, false, true));
    grid.appendChild(makeField('Total Days *', 'number', 'leaveDays', null, true, true));
    grid.appendChild(makeField('Total Leaves (Spent)', 'text', 'leaveTotalSpentDisplay', null, true, false));
    form.appendChild(grid);

    const btns = el('div', 'btn-row');
    const subBtn = el('button', 'btn btn-primary', 'Submit Leave');
    subBtn.type = 'submit';
    subBtn.id = 'leaveSubmitBtn';
    const clrBtn = el('button', 'btn btn-secondary', 'Clear');
    clrBtn.type = 'button';
    clrBtn.onclick = resetLeaveForm;
    btns.appendChild(subBtn);
    btns.appendChild(clrBtn);
    form.appendChild(btns);
    panel.appendChild(form);
    sec.appendChild(panel);

    const listPanel = el('div', 'panel');
    const listHead = el('div', 'panel-title');
    listHead.appendChild(el('span', '', 'Leave Records'));
    const expWrap = el('div', 'export-controls');
    const mInp = el('input');
    mInp.type = 'month';
    mInp.id = 'leaveExportMonth';
    const expBtn = el('button', 'btn-export', 'Export Excel / CSV');
    expBtn.type = 'button';
    expBtn.onclick = exportLeaveCsv;
    expWrap.appendChild(el('span', '', 'Month:'));
    expWrap.appendChild(mInp);
    expWrap.appendChild(expBtn);
    listHead.appendChild(expWrap);
    listPanel.appendChild(listHead);

    const tblWrap = el('div', 'table-responsive');
    tblWrap.id = 'leaveTableContainer';
    listPanel.appendChild(tblWrap);
    sec.appendChild(listPanel);
    return sec;
}

function buildDocumentsSection() {
    const sec = el('section', 'section');
    sec.id = 'documents';

    const panel = el('div', 'panel admin-only-panel');
    panel.appendChild(el('div', 'panel-title', 'Attach Document (Size must be < 10MB)'));

    const form = el('form');
    form.id = 'docForm';
    form.onsubmit = saveDocument;
    const grid = el('div', 'form-grid');
    grid.appendChild(makeField('Sl *', 'text', 'docSl', null, false, true));
    grid.appendChild(makeField('Document Title *', 'text', 'docTitle', null, false, true));
    grid.appendChild(makeField('Browse File (<10MB) *', 'file', 'docFile', null, false, true));
    form.appendChild(grid);

    const btns = el('div', 'btn-row');
    const subBtn = el('button', 'btn btn-primary', 'Attach Document');
    subBtn.type = 'submit';
    btns.appendChild(subBtn);
    form.appendChild(btns);
    panel.appendChild(form);
    sec.appendChild(panel);

    const listPanel = el('div', 'panel');
    const listHead = el('div', 'panel-title');
    listHead.appendChild(el('span', '', 'Attached Documents'));
    const expBtn = el('button', 'btn-export', 'Export Excel / CSV');
    expBtn.type = 'button';
    expBtn.onclick = exportDocCsv;
    listHead.appendChild(expBtn);
    listPanel.appendChild(listHead);

    const tblWrap = el('div', 'table-responsive');
    tblWrap.id = 'docTableContainer';
    listPanel.appendChild(tblWrap);
    sec.appendChild(listPanel);
    return sec;
}
window.onload = function () {
    buildLayout();
    updateAdminUI();
    startLiveClockAndWeather();

    document.getElementById('otEmployeeSelect').onchange = fillOtEmployeeDetails;
    document.getElementById('otStart').onchange = calculateOtHours;
    document.getElementById('otEnd').onchange = calculateOtHours;
    document.getElementById('leaveEmployeeSelect').onchange = fillLeaveEmployeeDetails;
    document.getElementById('leaveType').onchange = updateLeaveBalancePreview;
    document.getElementById('leaveStart').onchange = calculateLeaveDays;
    document.getElementById('leaveEnd').onchange = calculateLeaveDays;

    const currentMonth = getCurrentMonthStr();
    document.getElementById('chartMonthFilter').value = currentMonth;

    const otMonthEl = document.getElementById('otExportMonth');
    otMonthEl.value = currentMonth;
    otMonthEl.onchange = renderOtTable;

    const leaveMonthEl = document.getElementById('leaveExportMonth');
    leaveMonthEl.value = currentMonth;
    leaveMonthEl.onchange = renderLeaveTable;

    refreshAll();
    setAllDefaultFormValues();
};

function setAllDefaultFormValues() {
    const today = getTodayDateStr();
    if (document.getElementById('mgmtEditIndex').value === '-1') {
        document.getElementById('mgmtSl').value = mgmtList.length + 1;
        if (!document.getElementById('mgmtJoining').value) document.getElementById('mgmtJoining').value = today;
    }
    if (document.getElementById('nonMgmtEditIndex').value === '-1') {
        document.getElementById('nonMgmtSl').value = nonMgmtList.length + 1;
        if (!document.getElementById('nonMgmtJoining').value) document.getElementById('nonMgmtJoining').value = today;
    }
    if (document.getElementById('otEditIndex').value === '-1') {
        document.getElementById('otSl').value = otList.length + 1;
        if (!document.getElementById('otDate').value) document.getElementById('otDate').value = today;
    }
    if (document.getElementById('leaveEditIndex').value === '-1') {
        document.getElementById('leaveSl').value = leaveList.length + 1;
        if (!document.getElementById('leaveStart').value) document.getElementById('leaveStart').value = today;
        if (!document.getElementById('leaveEnd').value) document.getElementById('leaveEnd').value = today;
    }
    document.getElementById('docSl').value = docList.length + 1;
}

function saveToStorage() {
    dbRef.set({
        mgmt: mgmtList,
        nonMgmt: nonMgmtList,
        ot: otList,
        leave: leaveList,
        docs: docList
    }).catch((err) => {
        alert('Database sync error: ' + err.message);
    });
}

function refreshAll() {
    sortByCustomSl(mgmtList);
    sortByCustomSl(nonMgmtList);
    sortByCustomSl(otList);
    sortByCustomSl(leaveList);
    sortByCustomSl(docList);

    document.querySelectorAll('.admin-only-panel').forEach(p => {
        p.style.display = isAdminLoggedIn ? 'block' : 'none';
    });

    renderMgmtTable();
    renderNonMgmtTable();
    populateNonMgmtDropdowns();
    renderOtTable();
    renderLeaveTable();
    renderDocTable();
    updateDashboard();
    renderCharts();
    setAllDefaultFormValues();
}

function switchTab(sectionId, navItem) {
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.nav-menu li').forEach(li => li.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    navItem.classList.add('active');
    if (sectionId === 'dashboard') {
        updateDashboard();
        renderCharts();
    }
}

function buildTable(containerId, headers) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    const table = el('table');
    const thead = el('thead');
    const headRow = el('tr');
    headers.forEach(h => headRow.appendChild(el('th', '', h)));
    thead.appendChild(headRow);
    const tbody = el('tbody');
    table.appendChild(thead);
    table.appendChild(tbody);
    container.appendChild(table);
    return tbody;
}

function addCell(row, text, bold) {
    const td = el('td');
    if (bold) td.appendChild(el('strong', '', text));
    else td.textContent = text;
    row.appendChild(td);
}

function addActionButtons(row, onEdit, onDelete) {
    if (!isAdminLoggedIn) return;
    const td = el('td');
    td.style.whiteSpace = 'nowrap';
    if (onEdit) {
        const editBtn = el('button', 'btn btn-edit', 'Edit');
        editBtn.onclick = onEdit;
        td.appendChild(editBtn);
    }
    const delBtn = el('button', 'btn btn-delete', 'Remove');
    delBtn.onclick = onDelete;
    td.appendChild(delBtn);
    row.appendChild(td);
}
function saveManagement(e) {
    e.preventDefault();
    if (!requireAdmin()) return;
    const editIdx = parseInt(document.getElementById('mgmtEditIndex').value);
    const record = {
        sl: document.getElementById('mgmtSl').value.trim(),
        name: document.getElementById('mgmtName').value.trim(),
        designation: document.getElementById('mgmtDesignation').value,
        enroll: document.getElementById('mgmtEnroll').value.trim(),
        email: document.getElementById('mgmtEmail').value.trim(),
        contact: document.getElementById('mgmtContact').value.trim(),
        joining: document.getElementById('mgmtJoining').value,
        dayOff: document.getElementById('mgmtDayOff').value,
        blood: document.getElementById('mgmtBlood').value,
        address: document.getElementById('mgmtAddress').value.trim()
    };
    if (editIdx === -1) mgmtList.push(record);
    else mgmtList.splice(editIdx, 1, record);
    sortByCustomSl(mgmtList);
    saveToStorage();
    resetMgmtForm();
    refreshAll();
}

function renderMgmtTable() {
    const headers = new Array('Sl', 'Name', 'Designation', 'Enroll', 'E-mail', 'Contact', 'Joining', 'Day Off', 'Blood', 'Address');
    if (isAdminLoggedIn) headers.push('Actions');
    const tbody = buildTable('mgmtTableContainer', headers);
    mgmtList.forEach((emp, index) => {
        const tr = el('tr');
        addCell(tr, emp.sl !== undefined ? emp.sl : (index + 1));
        addCell(tr, emp.name, true);
        addCell(tr, emp.designation);
        addCell(tr, emp.enroll);
        addCell(tr, emp.email);
        addCell(tr, emp.contact);
        addCell(tr, emp.joining);
        addCell(tr, emp.dayOff);
        addCell(tr, emp.blood);
        addCell(tr, emp.address);
        addActionButtons(tr, () => editMgmt(index), () => deleteMgmt(index));
        tbody.appendChild(tr);
    });
}

function editMgmt(index) {
    if (!requireAdmin()) return;
    const emp = mgmtList.at(index);
    document.getElementById('mgmtEditIndex').value = index;
    document.getElementById('mgmtSl').value = emp.sl !== undefined ? emp.sl : (index + 1);
    document.getElementById('mgmtName').value = emp.name;
    document.getElementById('mgmtDesignation').value = emp.designation;
    document.getElementById('mgmtEnroll').value = emp.enroll;
    document.getElementById('mgmtEmail').value = emp.email;
    document.getElementById('mgmtContact').value = emp.contact;
    document.getElementById('mgmtJoining').value = emp.joining;
    document.getElementById('mgmtDayOff').value = emp.dayOff;
    document.getElementById('mgmtBlood').value = emp.blood;
    document.getElementById('mgmtAddress').value = emp.address;
    document.getElementById('mgmtFormTitle').innerText = 'Edit Management Employee';
    document.getElementById('mgmtSubmitBtn').innerText = 'Update Employee';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteMgmt(index) {
    if (!requireAdmin()) return;
    if (confirm('Remove this management employee?')) {
        mgmtList.splice(index, 1);
        saveToStorage();
        refreshAll();
    }
}

function resetMgmtForm() {
    document.getElementById('mgmtForm').reset();
    document.getElementById('mgmtEditIndex').value = -1;
    document.getElementById('mgmtSl').value = mgmtList.length + 1;
    document.getElementById('mgmtJoining').value = getTodayDateStr();
    document.getElementById('mgmtFormTitle').innerText = 'Add Management Employee';
    document.getElementById('mgmtSubmitBtn').innerText = 'Save Employee';
}

function exportMgmtCsv() {
    const headers = new Array('Sl', 'Name', 'Designation', 'Enroll', 'E-mail', 'Contact', 'Joining', 'Day Off', 'Blood', 'Address');
    const rows = mgmtList.map((e, i) => new Array(e.sl !== undefined ? e.sl : (i + 1), e.name, e.designation, e.enroll, e.email, e.contact, e.joining, e.dayOff, e.blood, e.address));
    downloadCsvFile('Management_Manpower_AkijGlass.csv', headers, rows);
}

function saveNonManagement(e) {
    e.preventDefault();
    if (!requireAdmin()) return;
    const editIdx = parseInt(document.getElementById('nonMgmtEditIndex').value);
    const record = {
        sl: document.getElementById('nonMgmtSl').value.trim(),
        name: document.getElementById('nonMgmtName').value.trim(),
        designation: document.getElementById('nonMgmtDesignation').value,
        enroll: document.getElementById('nonMgmtEnroll').value.trim(),
        contact: document.getElementById('nonMgmtContact').value.trim(),
        joining: document.getElementById('nonMgmtJoining').value,
        dayOff: document.getElementById('nonMgmtDayOff').value,
        blood: document.getElementById('nonMgmtBlood').value,
        address: document.getElementById('nonMgmtAddress').value.trim()
    };
    if (editIdx === -1) nonMgmtList.push(record);
    else nonMgmtList.splice(editIdx, 1, record);
    sortByCustomSl(nonMgmtList);
    saveToStorage();
    resetNonMgmtForm();
    refreshAll();
}

function renderNonMgmtTable() {
    const headers = new Array('Sl', 'Name', 'Designation', 'Enroll', 'Contact', 'Joining', 'Day Off', 'Blood', 'Address');
    if (isAdminLoggedIn) headers.push('Actions');
    const tbody = buildTable('nonMgmtTableContainer', headers);
    nonMgmtList.forEach((emp, index) => {
        const tr = el('tr');
        addCell(tr, emp.sl !== undefined ? emp.sl : (index + 1));
        addCell(tr, emp.name, true);
        addCell(tr, emp.designation);
        addCell(tr, emp.enroll);
        addCell(tr, emp.contact);
        addCell(tr, emp.joining);
        addCell(tr, emp.dayOff);
        addCell(tr, emp.blood);
        addCell(tr, emp.address);
        addActionButtons(tr, () => editNonMgmt(index), () => deleteNonMgmt(index));
        tbody.appendChild(tr);
    });
}

function editNonMgmt(index) {
    if (!requireAdmin()) return;
    const emp = nonMgmtList.at(index);
    document.getElementById('nonMgmtEditIndex').value = index;
    document.getElementById('nonMgmtSl').value = emp.sl !== undefined ? emp.sl : (index + 1);
    document.getElementById('nonMgmtName').value = emp.name;
    document.getElementById('nonMgmtDesignation').value = emp.designation;
    document.getElementById('nonMgmtEnroll').value = emp.enroll;
    document.getElementById('nonMgmtContact').value = emp.contact;
    document.getElementById('nonMgmtJoining').value = emp.joining;
    document.getElementById('nonMgmtDayOff').value = emp.dayOff;
    document.getElementById('nonMgmtBlood').value = emp.blood;
    document.getElementById('nonMgmtAddress').value = emp.address;
    document.getElementById('nonMgmtFormTitle').innerText = 'Edit Non-Management Employee';
    document.getElementById('nonMgmtSubmitBtn').innerText = 'Update Employee';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteNonMgmt(index) {
    if (!requireAdmin()) return;
    if (confirm('Remove this non-management employee?')) {
        nonMgmtList.splice(index, 1);
        saveToStorage();
        refreshAll();
    }
}

function resetNonMgmtForm() {
    document.getElementById('nonMgmtForm').reset();
    document.getElementById('nonMgmtEditIndex').value = -1;
    document.getElementById('nonMgmtSl').value = nonMgmtList.length + 1;
    document.getElementById('nonMgmtJoining').value = getTodayDateStr();
    document.getElementById('nonMgmtFormTitle').innerText = 'Add Non-Management Employee';
    document.getElementById('nonMgmtSubmitBtn').innerText = 'Save Employee';
}

function exportNonMgmtCsv() {
    const headers = new Array('Sl', 'Name', 'Designation', 'Enroll', 'Contact', 'Joining', 'Day Off', 'Blood', 'Address');
    const rows = nonMgmtList.map((e, i) => new Array(e.sl !== undefined ? e.sl : (i + 1), e.name, e.designation, e.enroll, e.contact, e.joining, e.dayOff, e.blood, e.address));
    downloadCsvFile('NonManagement_Manpower_AkijGlass.csv', headers, rows);
}
function populateNonMgmtDropdowns() {
    const otSelect = document.getElementById('otEmployeeSelect');
    const leaveSelect = document.getElementById('leaveEmployeeSelect');
    const otVal = otSelect.value;
    const leaveVal = leaveSelect.value;

    otSelect.innerHTML = '';
    leaveSelect.innerHTML = '';
    otSelect.appendChild(el('option', '', '-- Select Employee --')).value = '';
    leaveSelect.appendChild(el('option', '', '-- Select Employee --')).value = '';

    nonMgmtList.forEach((emp, idx) => {
        const o1 = el('option', '', emp.name);
        o1.value = idx;
        otSelect.appendChild(o1);

        const o2 = el('option', '', emp.name);
        o2.value = idx;
        leaveSelect.appendChild(o2);
    });

    otSelect.value = otVal;
    leaveSelect.value = leaveVal;
}

function fillOtEmployeeDetails() {
    const idx = document.getElementById('otEmployeeSelect').value;
    if (idx === '') {
        document.getElementById('otDesignation').value = '';
        document.getElementById('otEnroll').value = '';
        return;
    }
    const emp = nonMgmtList.at(Number(idx));
    document.getElementById('otDesignation').value = emp.designation;
    document.getElementById('otEnroll').value = emp.enroll;
}

function calculateOtHours() {
    const start = document.getElementById('otStart').value;
    const end = document.getElementById('otEnd').value;
    if (!start || !end) return;
    const sParts = start.split(':').map(Number);
    const eParts = end.split(':').map(Number);
    let startMins = sParts.at(0) * 60 + sParts.at(1);
    let endMins = eParts.at(0) * 60 + eParts.at(1);
    if (endMins < startMins) endMins += 24 * 60;
    document.getElementById('otHours').value = ((endMins - startMins) / 60).toFixed(2);
}

function saveOvertime(e) {
    e.preventDefault();
    if (!requireAdmin()) return;
    const empIdx = document.getElementById('otEmployeeSelect').value;
    if (empIdx === '') return alert('Select a Non-Management employee.');
    const emp = nonMgmtList.at(Number(empIdx));
    const editIdx = parseInt(document.getElementById('otEditIndex').value);
    const record = {
        sl: document.getElementById('otSl').value.trim(),
        name: emp.name,
        designation: emp.designation,
        enroll: emp.enroll,
        date: document.getElementById('otDate').value,
        start: document.getElementById('otStart').value,
        end: document.getElementById('otEnd').value,
        hours: parseFloat(document.getElementById('otHours').value),
        remarks: document.getElementById('otRemarks').value.trim()
    };
    if (editIdx === -1) otList.push(record);
    else otList.splice(editIdx, 1, record);
    sortByCustomSl(otList);
    saveToStorage();
    resetOtForm();
    refreshAll();
}

function renderOtTable() {
    const headers = new Array('Sl', 'Date', 'Name', 'Designation', 'Enroll', 'Start', 'End', 'Total Hour', 'Remarks');
    if (isAdminLoggedIn) headers.push('Actions');
    const tbody = buildTable('otTableContainer', headers);
    const monthFilter = document.getElementById('otExportMonth').value;
    otList.forEach((ot, index) => {
        if (monthFilter && (!ot.date || !ot.date.startsWith(monthFilter))) return;
        const tr = el('tr');
        addCell(tr, ot.sl !== undefined ? ot.sl : (index + 1));
        addCell(tr, ot.date);
        addCell(tr, ot.name, true);
        addCell(tr, ot.designation);
        addCell(tr, ot.enroll);
        addCell(tr, ot.start);
        addCell(tr, ot.end);
        addCell(tr, ot.hours + ' hrs', true);
        addCell(tr, ot.remarks);
        addActionButtons(tr, () => editOt(index), () => deleteOt(index));
        tbody.appendChild(tr);
    });
}

function editOt(index) {
    if (!requireAdmin()) return;
    const ot = otList.at(index);
    const empIndex = nonMgmtList.findIndex(e => e.enroll === ot.enroll);
    document.getElementById('otEditIndex').value = index;
    document.getElementById('otSl').value = ot.sl !== undefined ? ot.sl : (index + 1);
    document.getElementById('otEmployeeSelect').value = empIndex !== -1 ? empIndex : '';
    document.getElementById('otDesignation').value = ot.designation;
    document.getElementById('otEnroll').value = ot.enroll;
    document.getElementById('otDate').value = ot.date;
    document.getElementById('otStart').value = ot.start;
    document.getElementById('otEnd').value = ot.end;
    document.getElementById('otHours').value = ot.hours;
    document.getElementById('otRemarks').value = ot.remarks;
    document.getElementById('otFormTitle').innerText = 'Edit Overtime Record';
    document.getElementById('otSubmitBtn').innerText = 'Update Overtime';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteOt(index) {
    if (!requireAdmin()) return;
    if (confirm('Delete this overtime record?')) {
        otList.splice(index, 1);
        saveToStorage();
        refreshAll();
    }
}

function resetOtForm() {
    document.getElementById('otForm').reset();
    document.getElementById('otEditIndex').value = -1;
    document.getElementById('otSl').value = otList.length + 1;
    document.getElementById('otDate').value = getTodayDateStr();
    document.getElementById('otFormTitle').innerText = 'Record Overtime (Non-Management Only)';
    document.getElementById('otSubmitBtn').innerText = 'Post Overtime';
}

function exportOtCsv() {
    const monthFilter = document.getElementById('otExportMonth').value;
    const filtered = monthFilter ? otList.filter(o => o.date && o.date.startsWith(monthFilter)) : otList;
    const headers = new Array('Sl', 'Date', 'Name', 'Designation', 'Enroll', 'Start', 'End', 'Total Hour', 'Remarks');
    const rows = filtered.map((o, i) => new Array(o.sl !== undefined ? o.sl : (i + 1), o.date, o.name, o.designation, o.enroll, o.start, o.end, o.hours, o.remarks));
    downloadCsvFile(monthFilter ? 'Overtime_Report_' + monthFilter + '.csv' : 'Overtime_Report_All.csv', headers, rows);
}
function getSpentLeaves(enroll, leaveType, excludeIndex = -1) {
    return leaveList.reduce((sum, item, idx) => (idx !== excludeIndex && item.enroll === enroll && item.type === leaveType) ? sum + Number(item.days) : sum, 0);
}

function fillLeaveEmployeeDetails() {
    const idx = document.getElementById('leaveEmployeeSelect').value;
    const balBox = document.getElementById('employeeLeaveBalanceBox');
    if (idx === '') {
        document.getElementById('leaveDesignation').value = '';
        document.getElementById('leaveEnroll').value = '';
        balBox.innerText = '';
        return;
    }
    const emp = nonMgmtList.at(Number(idx));
    document.getElementById('leaveDesignation').value = emp.designation;
    document.getElementById('leaveEnroll').value = emp.enroll;
    const sl = getSpentLeaves(emp.enroll, 'SL');
    const cl = getSpentLeaves(emp.enroll, 'CL');
    const elCount = getSpentLeaves(emp.enroll, 'EL');
    const lwp = getSpentLeaves(emp.enroll, 'LWP');
    balBox.innerText = 'Spent Leave (' + emp.name + '): SL = ' + sl + '/14 | CL = ' + cl + '/10 | EL = ' + elCount + '/20 | LWP = ' + lwp;
    updateLeaveBalancePreview();
}

function calculateLeaveDays() {
    const start = document.getElementById('leaveStart').value;
    const end = document.getElementById('leaveEnd').value;
    if (!start || !end) return;
    const d1 = new Date(start);
    const d2 = new Date(end);
    if (d2 < d1) {
        alert('Ending date cannot be before starting date.');
        document.getElementById('leaveEnd').value = '';
        document.getElementById('leaveDays').value = '';
        return;
    }
    document.getElementById('leaveDays').value = Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24)) + 1;
    updateLeaveBalancePreview();
}

function updateLeaveBalancePreview() {
    const enroll = document.getElementById('leaveEnroll').value;
    const type = document.getElementById('leaveType').value;
    const reqDays = Number(document.getElementById('leaveDays').value) || 0;
    const editIdx = parseInt(document.getElementById('leaveEditIndex').value);
    if (!enroll || !type) {
        document.getElementById('leaveTotalSpentDisplay').value = '';
        return;
    }
    const newTotal = getSpentLeaves(enroll, type, editIdx) + reqDays;
    const maxAllowed = LEAVE_LIMITS[type];
    document.getElementById('leaveTotalSpentDisplay').value = maxAllowed === Infinity ? newTotal + ' Days (Unfixed)' : newTotal + ' / ' + maxAllowed + ' Days';
}

function saveLeave(e) {
    e.preventDefault();
    if (!requireAdmin()) return;
    const empIdx = document.getElementById('leaveEmployeeSelect').value;
    if (empIdx === '') return alert('Select a Non-Management employee.');
    const emp = nonMgmtList.at(Number(empIdx));
    const editIdx = parseInt(document.getElementById('leaveEditIndex').value);
    const leaveType = document.getElementById('leaveType').value;
    const days = Number(document.getElementById('leaveDays').value);
    if (days <= 0) return alert('Enter valid dates.');

    const totalAfter = getSpentLeaves(emp.enroll, leaveType, editIdx) + days;
    const maxLimit = LEAVE_LIMITS[leaveType];
    if (totalAfter > maxLimit) return alert('Rejected! Spent ' + leaveType + ' (' + totalAfter + ' days) exceeds maximum limit of ' + maxLimit + ' days.');

    const record = {
        sl: document.getElementById('leaveSl').value.trim(),
        name: emp.name,
        designation: emp.designation,
        enroll: emp.enroll,
        type: leaveType,
        start: document.getElementById('leaveStart').value,
        end: document.getElementById('leaveEnd').value,
        days: days
    };
    if (editIdx === -1) leaveList.push(record);
    else leaveList.splice(editIdx, 1, record);
    sortByCustomSl(leaveList);
    saveToStorage();
    resetLeaveForm();
    refreshAll();
}

function renderLeaveTable() {
    const headers = new Array('Sl', 'Name', 'Designation', 'Enroll', 'Type', 'Start Date', 'End Date', 'Total Days', 'Total Leaves');
    if (isAdminLoggedIn) headers.push('Actions');
    const tbody = buildTable('leaveTableContainer', headers);
    const monthFilter = document.getElementById('leaveExportMonth').value;
    leaveList.forEach((lv, index) => {
        if (monthFilter && (!lv.start || !lv.start.startsWith(monthFilter))) return;
        const spent = getSpentLeaves(lv.enroll, lv.type);
        const maxText = LEAVE_LIMITS[lv.type] === Infinity ? 'Unfixed' : LEAVE_LIMITS[lv.type];
        const tr = el('tr');
        addCell(tr, lv.sl !== undefined ? lv.sl : (index + 1));
        addCell(tr, lv.name, true);
        addCell(tr, lv.designation);
        addCell(tr, lv.enroll);
        addCell(tr, lv.type, true);
        addCell(tr, lv.start);
        addCell(tr, lv.end);
        addCell(tr, lv.days);
        addCell(tr, spent + ' / ' + maxText);
        addActionButtons(tr, () => editLeave(index), () => deleteLeave(index));
        tbody.appendChild(tr);
    });
}

function editLeave(index) {
    if (!requireAdmin()) return;
    const lv = leaveList.at(index);
    const empIndex = nonMgmtList.findIndex(e => e.enroll === lv.enroll);
    document.getElementById('leaveEditIndex').value = index;
    document.getElementById('leaveSl').value = lv.sl !== undefined ? lv.sl : (index + 1);
    document.getElementById('leaveEmployeeSelect').value = empIndex !== -1 ? empIndex : '';
    document.getElementById('leaveDesignation').value = lv.designation;
    document.getElementById('leaveEnroll').value = lv.enroll;
    document.getElementById('leaveType').value = lv.type;
    document.getElementById('leaveStart').value = lv.start;
    document.getElementById('leaveEnd').value = lv.end;
    document.getElementById('leaveDays').value = lv.days;
    updateLeaveBalancePreview();
    document.getElementById('leaveFormTitle').innerText = 'Edit Leave Record';
    document.getElementById('leaveSubmitBtn').innerText = 'Update Leave';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteLeave(index) {
    if (!requireAdmin()) return;
    if (confirm('Delete this leave record?')) {
        leaveList.splice(index, 1);
        saveToStorage();
        refreshAll();
    }
}

function resetLeaveForm() {
    document.getElementById('leaveForm').reset();
    document.getElementById('leaveEditIndex').value = -1;
    document.getElementById('leaveSl').value = leaveList.length + 1;
    const today = getTodayDateStr();
    document.getElementById('leaveStart').value = today;
    document.getElementById('leaveEnd').value = today;
    document.getElementById('employeeLeaveBalanceBox').innerText = '';
    document.getElementById('leaveFormTitle').innerText = 'Post Leave Record (Non-Management Only)';
    document.getElementById('leaveSubmitBtn').innerText = 'Submit Leave';
}

function exportLeaveCsv() {
    const monthFilter = document.getElementById('leaveExportMonth').value;
    const filtered = monthFilter ? leaveList.filter(l => l.start && l.start.startsWith(monthFilter)) : leaveList;
    const headers = new Array('Sl', 'Name', 'Designation', 'Enroll', 'Type', 'Start Date', 'End Date', 'Total Days', 'Total Leaves Spent');
    const rows = filtered.map((lv, i) => {
        const spent = getSpentLeaves(lv.enroll, lv.type);
        const maxText = LEAVE_LIMITS[lv.type] === Infinity ? 'Unfixed' : LEAVE_LIMITS[lv.type];
        return new Array(lv.sl !== undefined ? lv.sl : (i + 1), lv.name, lv.designation, lv.enroll, lv.type, lv.start, lv.end, lv.days, spent + ' / ' + maxText);
    });
    downloadCsvFile(monthFilter ? 'Leave_Report_' + monthFilter + '.csv' : 'Leave_Report_All.csv', headers, rows);
}
function saveDocument(e) {
    e.preventDefault();
    if (!requireAdmin()) return;
    const slVal = document.getElementById('docSl').value.trim();
    const title = document.getElementById('docTitle').value.trim();
    const fileInput = document.getElementById('docFile');
    const file = fileInput.files.item(0);
    if (!file) return;
    if (file.size >= 10 * 1024 * 1024) {
        alert('File rejected! Document size must be less than 10MB.');
        fileInput.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = function (event) {
        docList.push({
            sl: slVal,
            title: title,
            fileName: file.name,
            size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
            date: new Date().toLocaleDateString(),
            dataUrl: event.target.result
        });
        sortByCustomSl(docList);
        saveToStorage();
        document.getElementById('docForm').reset();
        refreshAll();
    };
    reader.readAsDataURL(file);
}

function openDocumentInNewTab(doc) {
    try {
        const parts = doc.dataUrl.split(',');
        const mimeMatch = parts.at(0).match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch.at(1) : 'application/octet-stream';
        const byteString = atob(parts.at(1));
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
            ia.set(new Array(byteString.charCodeAt(i)), i);
        }
        const blob = new Blob(new Array(ab), { type: mime });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank');
    } catch (err) {
        window.open(doc.dataUrl, '_blank');
    }
}

function renderDocTable() {
    const headers = new Array('Sl', 'Title', 'File Name', 'Size', 'Date', 'Actions');
    const tbody = buildTable('docTableContainer', headers);
    docList.forEach((doc, index) => {
        const tr = el('tr');
        addCell(tr, doc.sl !== undefined ? doc.sl : (index + 1));
        addCell(tr, doc.title, true);
        addCell(tr, doc.fileName);
        addCell(tr, doc.size);
        addCell(tr, doc.date);

        const actionTd = el('td');
        actionTd.style.whiteSpace = 'nowrap';

        const viewBtn = el('button', 'btn btn-view', 'View');
        viewBtn.type = 'button';
        viewBtn.onclick = () => openDocumentInNewTab(doc);
        actionTd.appendChild(viewBtn);

        const dlLink = el('a', 'btn btn-download', 'Download');
        dlLink.href = doc.dataUrl;
        dlLink.download = doc.fileName;
        actionTd.appendChild(dlLink);

        if (isAdminLoggedIn) {
            const delBtn = el('button', 'btn btn-delete', 'Remove');
            delBtn.onclick = () => deleteDoc(index);
            actionTd.appendChild(delBtn);
        }

        tr.appendChild(actionTd);
        tbody.appendChild(tr);
    });
}

function deleteDoc(index) {
    if (!requireAdmin()) return;
    if (confirm('Remove this document?')) {
        docList.splice(index, 1);
        saveToStorage();
        refreshAll();
    }
}

function exportDocCsv() {
    const headers = new Array('Sl', 'Title', 'File Name', 'Size', 'Date');
    const rows = docList.map((d, i) => new Array(d.sl !== undefined ? d.sl : (i + 1), d.title, d.fileName, d.size, d.date));
    downloadCsvFile('Attached_Documents_List.csv', headers, rows);
}

function updateDashboard() {
    document.getElementById('dashMgmtCount').innerText = mgmtList.length;
    document.getElementById('dashNonMgmtCount').innerText = nonMgmtList.length;
    document.getElementById('dashOtHours').innerText = otList.reduce((acc, item) => acc + Number(item.hours), 0).toFixed(1);
    document.getElementById('dashLeaveDays').innerText = leaveList.reduce((acc, item) => acc + Number(item.days), 0);
    document.getElementById('dashDocCount').innerText = docList.length;
}

function drawCustomPieChart(canvasId, legendId, labels, values, colors, unit) {
    const canvas = document.getElementById(canvasId);
    const legend = document.getElementById(legendId);
    if (!canvas || !legend) return;

    const ctx = canvas.getContext('2d');
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = Math.min(cx, cy) - 8;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    legend.innerHTML = '';

    const total = values.reduce((a, b) => a + b, 0);
    let startAngle = -Math.PI / 2;

    values.forEach((val, idx) => {
        const sliceAngle = total > 0 ? (val / total) * 2 * Math.PI : 2 * Math.PI;
        const color = colors.at(idx % colors.length);

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.stroke();

        const pct = total > 0 ? Math.round((val / total) * 100) : 0;
        if (pct >= 6 && total > 0) {
            const midAngle = startAngle + sliceAngle / 2;
            const tx = cx + Math.cos(midAngle) * (radius * 0.62);
            const ty = cy + Math.sin(midAngle) * (radius * 0.62);
            ctx.fillStyle = '#051c33';
            ctx.font = 'bold 11px Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pct + '%', tx, ty);
        }

        startAngle += sliceAngle;

        const item = el('div', 'legend-item');
        const dot = el('span', 'legend-dot');
        dot.style.backgroundColor = color;
        item.appendChild(dot);
        const text = total > 0 ? labels.at(idx) + ' (' + val + ' ' + unit + ')' : labels.at(idx);
        item.appendChild(el('span', '', text));
        legend.appendChild(item);
    });
}

function renderCharts() {
    const selectedMonth = document.getElementById('chartMonthFilter').value;

    const monthlyOt = otList.filter(ot => ot.date && ot.date.startsWith(selectedMonth));
    const otMap = {};
    monthlyOt.forEach(ot => { otMap[ot.name] = (otMap[ot.name] || 0) + Number(ot.hours); });
    const hasOt = Object.keys(otMap).length > 0;

    drawCustomPieChart(
        'otPieChart',
        'otPieLegend',
        hasOt ? Object.keys(otMap) : new Array('No Overtime Recorded'),
        hasOt ? Object.values(otMap) : new Array(1),
        hasOt
            ? new Array(
                'rgba(255, 89, 94, 0.22)',
                'rgba(255, 202, 58, 0.22)',
                'rgba(138, 201, 38, 0.22)',
                'rgba(25, 130, 196, 0.22)',
                'rgba(106, 76, 147, 0.22)',
                'rgba(255, 146, 76, 0.22)',
                'rgba(0, 187, 249, 0.22)',
                'rgba(241, 91, 181, 0.22)'
            )
            : new Array('rgba(180, 195, 210, 0.22)'),
        'hrs'
    );

    const monthlyLeave = leaveList.filter(lv => lv.start && lv.start.startsWith(selectedMonth));
    const leaveMap = { SL: 0, CL: 0, EL: 0, LWP: 0 };
    monthlyLeave.forEach(lv => { leaveMap[lv.type] = (leaveMap[lv.type] || 0) + Number(lv.days); });
    const hasLeave = Object.values(leaveMap).some(v => v > 0);

    drawCustomPieChart(
        'leavePieChart',
        'leavePieLegend',
        hasLeave ? new Array('SL', 'CL', 'EL', 'LWP') : new Array('No Leave Recorded'),
        hasLeave ? new Array(leaveMap.SL, leaveMap.CL, leaveMap.EL, leaveMap.LWP) : new Array(1),
        hasLeave
            ? new Array(
                'rgba(255, 89, 94, 0.22)',
                'rgba(255, 202, 58, 0.22)',
                'rgba(46, 196, 182, 0.22)',
                'rgba(131, 56, 236, 0.22)'
            )
            : new Array('rgba(180, 195, 210, 0.22)'),
        'days'
    );
}
