(function () {
    const STORAGE_KEY = 'akij_glass_electrical_maint_data_v2';
    const ADMIN_RECOVERY_EMAIL = 'sufal.agil@akijbashir.com';
    const ADMIN_RECOVERY_PHONE = '01756567775';

    const DEFAULT_STATE = {
        isAdmin: false,
        adminPassword: 'admin123',
        activeSection: 'dashboard',
        management: new Array(
            {
                name: 'Sufal Bairagi',
                designation: 'Manager',
                enroll: '534047',
                email: 'sufal.agil@akijbashir.com',
                contact: '01756567775',
                joining: '2026-10-18',
                dayOff: 'Saturday',
                blood: 'A+',
                address: 'Narail'
            },
            {
                name: 'Laching Marma',
                designation: 'Engineer',
                enroll: '535946',
                email: 'laching.agil@akijbashir.com',
                contact: '01648194626',
                joining: '2023-01-02',
                dayOff: 'Friday',
                blood: 'A+',
                address: 'Rangamati'
            }
        ),
        nonManagement: new Array(
            {
                name: 'Md. Rahim Uddin',
                designation: 'Sub-Assistant Engineer',
                enroll: '540112',
                contact: '01812345678',
                joining: '2024-03-15',
                dayOff: 'Friday',
                blood: 'B+',
                address: 'Habiganj'
            },
            {
                name: 'Kamrul Hasan',
                designation: 'Senior Technician',
                enroll: '540219',
                contact: '01911223344',
                joining: '2024-06-10',
                dayOff: 'Saturday',
                blood: 'O+',
                address: 'Sylhet'
            }
        ),
        overtime: new Array(),
        leaves: new Array(),
        documents: new Array()
    };

    const LEAVE_QUOTA = { CL: 10, SL: 14, EL: 18, LWP: 365 };
    let state = loadState();

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('akij_glass_electrical_maint_data_v1');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (!parsed.adminPassword || parsed.adminPassword === 'admin') {
                    parsed.adminPassword = 'admin123';
                }
                return Object.assign({}, DEFAULT_STATE, parsed);
            }
        } catch (err) {
            console.error('Error loading saved data:', err);
        }
        return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }

    function saveState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (err) {
            alert('Storage limit reached. Please remove large attached files if needed.');
        }
    }

    function el(tag, attrs, children) {
        const node = document.createElement(tag);
        if (attrs) {
            Object.keys(attrs).forEach(function (k) {
                if (k === 'className') node.className = Reflect.get(attrs, k);
                else if (k === 'text') node.textContent = Reflect.get(attrs, k);
                else if (k === 'html') node.innerHTML = Reflect.get(attrs, k);
                else node.setAttribute(k, Reflect.get(attrs, k));
            });
        }
        if (children) {
            children.forEach(function (c) {
                if (typeof c === 'string') node.appendChild(document.createTextNode(c));
                else if (c) node.appendChild(c);
            });
        }
        return node;
    }

    function buildFormGroup(labelText, controlNode) {
        return el('div', { className: 'form-group' }, new Array(
            el('label', { text: labelText }),
            controlNode
        ));
    }

    function buildSelect(id, options, required) {
        const sel = el('select', { id: id });
        if (required) sel.required = true;
        options.forEach(function (opt) {
            const val = typeof opt === 'object' ? opt.v : opt;
            const txt = typeof opt === 'object' ? opt.t : opt;
            sel.appendChild(el('option', { value: val, text: txt }));
        });
        return sel;
    }

    function buildInput(id, type, required, extra) {
        const inp = el('input', Object.assign({ id: id, type: type }, extra || {}));
        if (required) inp.required = true;
        return inp;
    }

    function buildTable(headers, tbodyId, hasAdminCol) {
        const tr = el('tr');
        headers.forEach(function (h) {
            tr.appendChild(el('th', { text: h }));
        });
        if (hasAdminCol) {
            tr.appendChild(el('th', { className: 'admin-col', style: 'display:none;', text: 'Actions' }));
        }
        const table = el('table', null, new Array(
            el('thead', null, new Array(tr)),
            el('tbody', { id: tbodyId })
        ));
        return el('div', { className: 'table-responsive' }, new Array(table));
    }
    function buildShell() {
        const app = document.getElementById('app');
        app.innerHTML = '';

        const navItems = new Array(
            { sec: 'dashboard', label: 'Dashboard & Analytics', active: true },
            { sec: 'management', label: 'Management Manpower' },
            { sec: 'non-management', label: 'Non-Management Manpower' },
            { sec: 'overtime', label: 'Overtime Management' },
            { sec: 'leave', label: 'Leave Management' },
            { sec: 'documents', label: 'Document Management' }
        );

        const navUl = el('ul', { className: 'nav-menu', id: 'navMenu' }, navItems.map(function (item) {
            return el('li', {
                'data-sec': item.sec,
                className: item.active ? 'active' : '',
                text: item.label
            });
        }));

        const sidebar = el('aside', { className: 'sidebar' }, new Array(
            el('div', { className: 'animated-visual-card' }, new Array(
                el('img', { src: 'side-banner.jpg', alt: 'Akij Bashir Group' }),
                el('div', { className: 'img-caption', text: 'Clarity Unmatched - 700 PPM Clear Glass' })
            )),
            navUl
        ));

        const header = el('header', { className: 'profile-banner' }, new Array(
            el('div', { className: 'profile-info' }, new Array(
                el('h1', { text: 'Electrical Maintenance' }),
                el('p', { text: 'Akij Glass Industries Ltd. · Madhabpur, Habiganj' })
            )),
            el('div', { className: 'header-right' }, new Array(
                el('div', { className: 'top-actions-row' }, new Array(
                    el('span', { className: 'badge-dept', text: 'Overtime and Leave Management' }),
                    el('button', { id: 'btnAuthAction', className: 'btn-admin-top', text: 'Login' }),
                    el('button', { id: 'btnChangePass', className: 'btn-admin-top', style: 'display:none;', text: 'Change Password' })
                )),
                el('div', { className: 'live-info-box' }, new Array(
                    el('div', { id: 'liveClock', text: 'Loading time...' }),
                    el('div', { text: 'Madhabpur, Habiganj: 21°C | Humidity: 68%' })
                ))
            ))
        ));

        const secDashboard = el('section', { id: 'sec-dashboard', className: 'section active' }, new Array(
            el('div', { className: 'cards-grid' }, new Array(
                el('div', { className: 'stat-card mgmt' }, new Array(
                    el('h3', { text: 'Management Employees' }),
                    el('div', { className: 'value', id: 'cardMgmtCount', text: '0' }),
                    el('div', { className: 'sub', text: 'Manager to Asst. Engineer' })
                )),
                el('div', { className: 'stat-card nonmgmt' }, new Array(
                    el('h3', { text: 'Non-Management Employees' }),
                    el('div', { className: 'value', id: 'cardNonMgmtCount', text: '0' }),
                    el('div', { className: 'sub', text: 'Sub-Asst. Engineer & Technician' })
                )),
                el('div', { className: 'stat-card ot' }, new Array(
                    el('h3', { text: 'Total Overtime Hours' }),
                    el('div', { className: 'value', id: 'cardOtHours', text: '0.0' }),
                    el('div', { className: 'sub', text: 'Non-Management Cumulative OT' })
                )),
                el('div', { className: 'stat-card leave' }, new Array(
                    el('h3', { text: 'Total Leave Days Spent' }),
                    el('div', { className: 'value', id: 'cardLeaveDays', text: '0' }),
                    el('div', { className: 'sub', text: 'SL, CL, EL & LWP Recorded' })
                )),
                el('div', { className: 'stat-card docs' }, new Array(
                    el('h3', { text: 'Attached Documents' }),
                    el('div', { className: 'value', id: 'cardDocsCount', text: '0' }),
                    el('div', { className: 'sub', text: 'Files' })
                ))
            )),
            el('div', { className: 'charts-container' }, new Array(
                el('div', { className: 'charts-header' }, new Array(
                    el('span', { text: 'Monthly Overtime & Leave Pie Charts' }),
                    el('div', null, new Array(
                        el('label', { for: 'chartMonthPicker', style: 'font-size:0.82rem; margin-right:6px;', text: 'Select Month:' }),
                        el('input', { type: 'month', id: 'chartMonthPicker', value: '2026-12' })
                    ))
                )),
                el('div', { className: 'charts-grid' }, new Array(
                    el('div', { className: 'chart-box' }, new Array(
                        el('h4', { text: 'Monthly Overtime History' }),
                        el('div', { className: 'canvas-wrapper' }, new Array(
                            el('canvas', { id: 'otPieCanvas', width: '230', height: '190' }),
                            el('div', { className: 'chart-legend', id: 'otPieLegend' })
                        ))
                    )),
                    el('div', { className: 'chart-box' }, new Array(
                        el('h4', { text: 'Monthly Leave History' }),
                        el('div', { className: 'canvas-wrapper' }, new Array(
                            el('canvas', { id: 'leavePieCanvas', width: '230', height: '190' }),
                            el('div', { className: 'chart-legend', id: 'leavePieLegend' })
                        ))
                    ))
                ))
            ))
        ));

        const daysList = new Array('Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday');
        const bloodList = new Array({ v: '', t: '-- Select --' }, 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-');
        const mgmtDesig = new Array({ v: '', t: '-- Select --' }, 'General Manager', 'Manager', 'Deputy Manager', 'Assistant Manager', 'Senior Engineer', 'Engineer', 'Assistant Engineer');

        const mgmtForm = el('form', { id: 'mgmtForm' }, new Array(
            el('input', { type: 'hidden', id: 'mgmtEditIdx', value: '-1' }),
            el('div', { className: 'form-grid' }, new Array(
                buildFormGroup('Sl', buildInput('mgmtSl', 'text', false, { readonly: 'readonly' })),
                buildFormGroup('Name *', buildInput('mgmtName', 'text', true)),
                buildFormGroup('Designation *', buildSelect('mgmtDesignation', mgmtDesig, true)),
                buildFormGroup('Enroll ID *', buildInput('mgmtEnroll', 'text', true)),
                buildFormGroup('E-mail *', buildInput('mgmtEmail', 'email', true)),
                buildFormGroup('Contact Number *', buildInput('mgmtContact', 'text', true)),
                buildFormGroup('Joining Date *', buildInput('mgmtJoining', 'date', true)),
                buildFormGroup('Day Off *', buildSelect('mgmtDayOff', daysList, true)),
                buildFormGroup('Blood Group *', buildSelect('mgmtBlood', bloodList, true)),
                buildFormGroup('Address *', buildInput('mgmtAddress', 'text', true))
            )),
            el('div', { className: 'btn-row' }, new Array(
                el('button', { type: 'submit', className: 'btn btn-primary', text: 'Save Employee' }),
                el('button', { type: 'button', id: 'btnMgmtClear', className: 'btn btn-secondary', text: 'Clear' })
            ))
        ));

        const secMgmt = el('section', { id: 'sec-management', className: 'section' }, new Array(
            el('div', { className: 'panel admin-only-panel', style: 'display:none;' }, new Array(
                el('div', { className: 'panel-title', text: 'Add Management Employee' }),
                mgmtForm
            )),
            el('div', { className: 'panel' }, new Array(
                el('div', { className: 'panel-title' }, new Array(
                    el('span', { text: 'Management Manpower List' }),
                    el('div', { className: 'export-controls' }, new Array(
                        el('button', { className: 'btn-export', 'data-export': 'management', text: 'Export Excel / CSV' })
                    ))
                )),
                buildTable(new Array('Sl', 'Name', 'Designation', 'Enroll', 'E-mail', 'Contact', 'Joining', 'Day Off', 'Blood', 'Address'), 'mgmtTableBody', true)
            ))
        ));
        const nonMgmtDesig = new Array({ v: '', t: '-- Select --' }, 'Sub-Assistant Engineer', 'Senior Technician', 'Technician', 'Junior Technician', 'Electrician', 'Helper');
        const nonMgmtForm = el('form', { id: 'nonMgmtForm' }, new Array(
            el('input', { type: 'hidden', id: 'nonMgmtEditIdx', value: '-1' }),
            el('div', { className: 'form-grid' }, new Array(
                buildFormGroup('Sl', buildInput('nonMgmtSl', 'text', false, { readonly: 'readonly' })),
                buildFormGroup('Name *', buildInput('nonMgmtName', 'text', true)),
                buildFormGroup('Designation *', buildSelect('nonMgmtDesignation', nonMgmtDesig, true)),
                buildFormGroup('Enroll ID *', buildInput('nonMgmtEnroll', 'text', true)),
                buildFormGroup('Contact Number *', buildInput('nonMgmtContact', 'text', true)),
                buildFormGroup('Joining Date *', buildInput('nonMgmtJoining', 'date', true)),
                buildFormGroup('Day Off *', buildSelect('nonMgmtDayOff', daysList, true)),
                buildFormGroup('Blood Group *', buildSelect('nonMgmtBlood', bloodList, true)),
                buildFormGroup('Address *', buildInput('nonMgmtAddress', 'text', true))
            )),
            el('div', { className: 'btn-row' }, new Array(
                el('button', { type: 'submit', className: 'btn btn-primary', text: 'Save Employee' }),
                el('button', { type: 'button', id: 'btnNonMgmtClear', className: 'btn btn-secondary', text: 'Clear' })
            ))
        ));

        const secNonMgmt = el('section', { id: 'sec-non-management', className: 'section' }, new Array(
            el('div', { className: 'panel admin-only-panel', style: 'display:none;' }, new Array(
                el('div', { className: 'panel-title', text: 'Add Non-Management Employee' }),
                nonMgmtForm
            )),
            el('div', { className: 'panel' }, new Array(
                el('div', { className: 'panel-title' }, new Array(
                    el('span', { text: 'Non-Management Manpower List' }),
                    el('div', { className: 'export-controls' }, new Array(
                        el('button', { className: 'btn-export', 'data-export': 'non-management', text: 'Export Excel / CSV' })
                    ))
                )),
                buildTable(new Array('Sl', 'Name', 'Designation', 'Enroll', 'Contact', 'Joining', 'Day Off', 'Blood', 'Address'), 'nonMgmtTableBody', true)
            ))
        ));

        const otForm = el('form', { id: 'otForm' }, new Array(
            el('div', { className: 'form-grid' }, new Array(
                buildFormGroup('Employee *', buildSelect('otEmpSelect', new Array(), true)),
                buildFormGroup('Date *', buildInput('otDate', 'date', true)),
                buildFormGroup('Hours *', buildInput('otHours', 'number', true, { step: '0.5', min: '0.5' })),
                buildFormGroup('Work Description / Reason *', buildInput('otReason', 'text', true))
            )),
            el('div', { className: 'btn-row' }, new Array(
                el('button', { type: 'submit', className: 'btn btn-primary', text: 'Save Overtime' })
            ))
        ));

        const secOvertime = el('section', { id: 'sec-overtime', className: 'section' }, new Array(
            el('div', { className: 'panel admin-only-panel', style: 'display:none;' }, new Array(
                el('div', { className: 'panel-title', text: 'Record Overtime (Non-Management Only)' }),
                otForm
            )),
            el('div', { className: 'panel' }, new Array(
                el('div', { className: 'panel-title' }, new Array(
                    el('span', { text: 'Overtime Records' }),
                    el('div', { className: 'export-controls' }, new Array(
                        el('input', { type: 'month', id: 'otFilterMonth', title: 'Filter by month' }),
                        el('button', { className: 'btn-export', 'data-export': 'overtime', text: 'Export Excel / CSV' })
                    ))
                )),
                buildTable(new Array('Sl', 'Name', 'Enroll', 'Date', 'Hours', 'Work Description'), 'otTableBody', true)
            ))
        ));

        const leaveTypes = new Array(
            { v: 'CL', t: 'Casual Leave (CL)' },
            { v: 'SL', t: 'Sick Leave (SL)' },
            { v: 'EL', t: 'Earned Leave (EL)' },
            { v: 'LWP', t: 'Leave Without Pay (LWP)' }
        );
        const leaveForm = el('form', { id: 'leaveForm' }, new Array(
            el('div', { className: 'form-grid' }, new Array(
                buildFormGroup('Employee *', buildSelect('leaveEmpSelect', new Array(), true)),
                buildFormGroup('Leave Type *', buildSelect('leaveType', leaveTypes, true)),
                buildFormGroup('From Date *', buildInput('leaveFrom', 'date', true)),
                buildFormGroup('Days *', buildInput('leaveDays', 'number', true, { min: '1', value: '1' })),
                buildFormGroup('Remarks', buildInput('leaveRemarks', 'text', false))
            )),
            el('div', { className: 'btn-row' }, new Array(
                el('button', { type: 'submit', className: 'btn btn-primary', text: 'Record Leave' })
            ))
        ));

        const secLeave = el('section', { id: 'sec-leave', className: 'section' }, new Array(
            el('div', { className: 'leave-quota-bar' }, new Array(
                el('span', { text: 'Annual Leave Policy Quota:' }),
                el('span', { className: 'quota-pill', text: 'CL: 10 Days' }),
                el('span', { className: 'quota-pill', text: 'SL: 14 Days' }),
                el('span', { className: 'quota-pill', text: 'EL: 18 Days' }),
                el('span', { className: 'quota-pill', text: 'LWP: Unpaid' })
            )),
            el('div', { className: 'panel admin-only-panel', style: 'display:none;' }, new Array(
                el('div', { className: 'panel-title', text: 'Record Leave' }),
                el('div', { className: 'balance-status', id: 'leaveBalanceText', text: 'Select an employee to view remaining leave balance.' }),
                leaveForm
            )),
            el('div', { className: 'panel' }, new Array(
                el('div', { className: 'panel-title' }, new Array(
                    el('span', { text: 'Leave History' }),
                    el('div', { className: 'export-controls' }, new Array(
                        el('input', { type: 'month', id: 'leaveFilterMonth', title: 'Filter by month' }),
                        el('button', { className: 'btn-export', 'data-export': 'leave', text: 'Export Excel / CSV' })
                    ))
                )),
                buildTable(new Array('Sl', 'Name', 'Category', 'Type', 'From Date', 'Days', 'Remarks'), 'leaveTableBody', true)
            ))
        ));

        const docCats = new Array('Shift Roster', 'Maintenance SOP', 'Monthly Report', 'Circular / Notice');
        const docForm = el('form', { id: 'docForm' }, new Array(
            el('div', { className: 'form-grid' }, new Array(
                buildFormGroup('Document Title *', buildInput('docTitle', 'text', true)),
                buildFormGroup('Category *', buildSelect('docCategory', docCats, true)),
                buildFormGroup('Choose File (PDF, Image, Excel, Word) *', buildInput('docFile', 'file', true))
            )),
            el('div', { className: 'btn-row' }, new Array(
                el('button', { type: 'submit', className: 'btn btn-primary', text: 'Upload & Attach' })
            ))
        ));

        const secDocs = el('section', { id: 'sec-documents', className: 'section' }, new Array(
            el('div', { className: 'panel admin-only-panel', style: 'display:none;' }, new Array(
                el('div', { className: 'panel-title', text: 'Attach Department Document' }),
                docForm
            )),
            el('div', { className: 'panel' }, new Array(
                el('div', { className: 'panel-title', text: 'Attached Documents' }),
                buildTable(new Array('Sl', 'Title', 'Category', 'File Name', 'Uploaded On', 'Actions'), 'docTableBody', false)
            ))
        ));

        const modal = el('div', { className: 'modal-overlay', id: 'loginModal' }, new Array(
            el('div', { className: 'modal-box' }, new Array(
                el('div', { id: 'loginStepBox' }, new Array(
                    el('h2', { text: 'Admin Login' }),
                    el('input', { type: 'password', id: 'adminPassInput', placeholder: 'Enter Admin Password (default: admin123)' }),
                    el('div', { className: 'modal-btns' }, new Array(
                        el('button', { type: 'button', className: 'btn btn-primary', id: 'btnSubmitLogin', text: 'Login' }),
                        el('button', { type: 'button', className: 'btn btn-secondary', id: 'btnCloseLogin', text: 'Cancel' })
                    )),
                    el('div', { className: 'modal-link', id: 'btnShowResetBox', text: 'Forgot Password? Reset via Phone & Email' })
                )),
                el('div', { id: 'resetStepBox', style: 'display:none;' }, new Array(
                    el('h2', { text: 'Reset Admin Password' }),
                    el('input', { type: 'email', id: 'resetEmailInput', placeholder: 'Registered Admin Email' }),
                    el('input', { type: 'text', id: 'resetPhoneInput', placeholder: 'Registered Admin Phone Number' }),
                    el('input', { type: 'password', id: 'resetNewPassInput', placeholder: 'New Password (min 4 chars)' }),
                    el('div', { className: 'modal-btns' }, new Array(
                        el('button', { type: 'button', className: 'btn btn-primary', id: 'btnConfirmReset', text: 'Verify & Reset' }),
                        el('button', { type: 'button', className: 'btn btn-secondary', id: 'btnBackToLogin', text: 'Back' })
                    ))
                ))
            ))
        ));

        const mainContent = el('div', { className: 'main-content' }, new Array(
            header,
            el('div', { className: 'container' }, new Array(secDashboard, secMgmt, secNonMgmt, secOvertime, secLeave, secDocs))
        ));

        app.appendChild(sidebar);
        app.appendChild(mainContent);
        app.appendChild(modal);
    }
    function bindEvents() {
        document.querySelectorAll('#navMenu li').forEach(function (li) {
            li.addEventListener('click', function () {
                document.querySelectorAll('#navMenu li').forEach(function (item) {
                    item.classList.remove('active');
                });
                document.querySelectorAll('.section').forEach(function (sec) {
                    sec.classList.remove('active');
                });
                li.classList.add('active');
                var secId = li.getAttribute('data-sec');
                state.activeSection = secId;
                document.getElementById('sec-' + secId).classList.add('active');
            });
        });

        document.getElementById('btnAuthAction').addEventListener('click', function () {
            if (state.isAdmin) {
                state.isAdmin = false;
                saveState();
                refreshAll();
            } else {
                document.getElementById('adminPassInput').value = '';
                document.getElementById('loginStepBox').style.display = 'block';
                document.getElementById('resetStepBox').style.display = 'none';
                document.getElementById('loginModal').classList.add('open');
                document.getElementById('adminPassInput').focus();
            }
        });

        document.getElementById('btnCloseLogin').addEventListener('click', function () {
            document.getElementById('loginModal').classList.remove('open');
        });

        document.getElementById('btnSubmitLogin').addEventListener('click', function () {
            var val = document.getElementById('adminPassInput').value.trim();
            if (val === state.adminPassword) {
                state.isAdmin = true;
                saveState();
                document.getElementById('loginModal').classList.remove('open');
                refreshAll();
            } else {
                alert('Incorrect password! Default password is: admin123');
            }
        });

        document.getElementById('adminPassInput').addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                document.getElementById('btnSubmitLogin').click();
            }
        });

        document.getElementById('btnShowResetBox').addEventListener('click', function () {
            document.getElementById('loginStepBox').style.display = 'none';
            document.getElementById('resetStepBox').style.display = 'block';
            document.getElementById('resetEmailInput').value = '';
            document.getElementById('resetPhoneInput').value = '';
            document.getElementById('resetNewPassInput').value = '';
        });

        document.getElementById('btnBackToLogin').addEventListener('click', function () {
            document.getElementById('resetStepBox').style.display = 'none';
            document.getElementById('loginStepBox').style.display = 'block';
        });

        document.getElementById('btnConfirmReset').addEventListener('click', function () {
            var email = document.getElementById('resetEmailInput').value.trim().toLowerCase();
            var phone = document.getElementById('resetPhoneInput').value.trim();
            var newPass = document.getElementById('resetNewPassInput').value.trim();

            var matchedAdmin = state.management.find(function (m) {
                return m.email.toLowerCase() === email && m.contact === phone;
            });
            var isPrimaryAdmin = (email === ADMIN_RECOVERY_EMAIL.toLowerCase() && phone === ADMIN_RECOVERY_PHONE);

            if (!matchedAdmin && !isPrimaryAdmin) {
                alert('Email or Phone Number does not match registered Admin records.');
                return;
            }
            if (newPass.length < 4) {
                alert('New password must be at least 4 characters.');
                return;
            }

            state.adminPassword = newPass;
            state.isAdmin = true;
            saveState();
            document.getElementById('loginModal').classList.remove('open');
            refreshAll();
            alert('Admin password reset successfully! You are now logged in.');
        });

        document.getElementById('btnChangePass').addEventListener('click', function () {
            var currentPass = prompt('Enter current Admin Password:');
            if (currentPass === null) return;
            if (currentPass.trim() !== state.adminPassword) {
                alert('Current password is incorrect.');
                return;
            }
            var newPass = prompt('Enter new Admin Password (min 4 characters):');
            if (newPass && newPass.trim().length >= 4) {
                state.adminPassword = newPass.trim();
                saveState();
                alert('Admin password updated successfully!');
            } else if (newPass !== null) {
                alert('Password must be at least 4 characters.');
            }
        });

        document.getElementById('mgmtForm').addEventListener('submit', function (e) {
            e.preventDefault();
            var idx = parseInt(document.getElementById('mgmtEditIdx').value, 10);
            var record = {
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
            if (idx >= 0) state.management.splice(idx, 1, record);
            else state.management.push(record);
            saveState();
            clearMgmtForm();
            refreshAll();
        });

        document.getElementById('btnMgmtClear').addEventListener('click', clearMgmtForm);

        document.getElementById('nonMgmtForm').addEventListener('submit', function (e) {
            e.preventDefault();
            var idx = parseInt(document.getElementById('nonMgmtEditIdx').value, 10);
            var record = {
                name: document.getElementById('nonMgmtName').value.trim(),
                designation: document.getElementById('nonMgmtDesignation').value,
                enroll: document.getElementById('nonMgmtEnroll').value.trim(),
                contact: document.getElementById('nonMgmtContact').value.trim(),
                joining: document.getElementById('nonMgmtJoining').value,
                dayOff: document.getElementById('nonMgmtDayOff').value,
                blood: document.getElementById('nonMgmtBlood').value,
                address: document.getElementById('nonMgmtAddress').value.trim()
            };
            if (idx >= 0) state.nonManagement.splice(idx, 1, record);
            else state.nonManagement.push(record);
            saveState();
            clearNonMgmtForm();
            refreshAll();
        });

        document.getElementById('btnNonMgmtClear').addEventListener('click', clearNonMgmtForm);

        document.getElementById('otForm').addEventListener('submit', function (e) {
            e.preventDefault();
            var idx = parseInt(document.getElementById('otEmpSelect').value, 10);
            var emp = state.nonManagement.at(idx);
            if (!emp) return alert('Please add a Non-Management employee first.');
            state.overtime.push({
                name: emp.name,
                enroll: emp.enroll,
                date: document.getElementById('otDate').value,
                hours: parseFloat(document.getElementById('otHours').value),
                reason: document.getElementById('otReason').value.trim()
            });
            e.target.reset();
            saveState();
            refreshAll();
        });

        document.getElementById('leaveEmpSelect').addEventListener('change', updateLeaveBalancePreview);
        document.getElementById('leaveForm').addEventListener('submit', function (e) {
            e.preventDefault();
            var val = document.getElementById('leaveEmpSelect').value;
            if (!val) return alert('Please add an employee first.');
            var parts = val.split(':');
            var cat = parts.at(0);
            var idx = parseInt(parts.at(1), 10);
            var emp = cat === 'mgmt' ? state.management.at(idx) : state.nonManagement.at(idx);
            state.leaves.push({
                name: emp.name,
                enroll: emp.enroll,
                category: cat === 'mgmt' ? 'Management' : 'Non-Management',
                type: document.getElementById('leaveType').value,
                from: document.getElementById('leaveFrom').value,
                days: parseInt(document.getElementById('leaveDays').value, 10),
                remarks: document.getElementById('leaveRemarks').value.trim() || '-'
            });
            e.target.reset();
            saveState();
            refreshAll();
        });

        document.getElementById('docForm').addEventListener('submit', function (e) {
            e.preventDefault();
            var fileInput = document.getElementById('docFile');
            var file = fileInput.files.item(0);
            if (!file) return;

            var reader = new FileReader();
            reader.onload = function (evt) {
                state.documents.push({
                    title: document.getElementById('docTitle').value.trim(),
                    category: document.getElementById('docCategory').value,
                    fileName: file.name,
                    dataUrl: evt.target.result,
                    uploadedOn: new Date().toISOString().split('T').at(0)
                });
                e.target.reset();
                saveState();
                refreshAll();
            };
            reader.readAsDataURL(file);
        });

        document.getElementById('chartMonthPicker').addEventListener('change', renderPieCharts);
        document.getElementById('otFilterMonth').addEventListener('change', renderTables);
        document.getElementById('leaveFilterMonth').addEventListener('change', renderTables);

        document.querySelectorAll('.btn-export').forEach(function (btn) {
            btn.addEventListener('click', function () {
                exportCSV(btn.getAttribute('data-export'));
            });
        });
    }
    function clearMgmtForm() {
        document.getElementById('mgmtForm').reset();
        document.getElementById('mgmtEditIdx').value = '-1';
        document.getElementById('mgmtSl').value = state.management.length + 1;
    }

    function clearNonMgmtForm() {
        document.getElementById('nonMgmtForm').reset();
        document.getElementById('nonMgmtEditIdx').value = '-1';
        document.getElementById('nonMgmtSl').value = state.nonManagement.length + 1;
    }

    function updateLeaveBalancePreview() {
        var val = document.getElementById('leaveEmpSelect').value;
        var box = document.getElementById('leaveBalanceText');
        if (!val) {
            box.textContent = 'No employees available.';
            return;
        }
        var parts = val.split(':');
        var emp = parts.at(0) === 'mgmt'
            ? state.management.at(parseInt(parts.at(1), 10))
            : state.nonManagement.at(parseInt(parts.at(1), 10));
        var used = { CL: 0, SL: 0, EL: 0, LWP: 0 };
        state.leaves.filter(function (l) { return l.enroll === emp.enroll; }).forEach(function (l) {
            Reflect.set(used, l.type, (Reflect.get(used, l.type) || 0) + l.days);
        });
        box.textContent = emp.name + ' Remaining Balance — CL: ' + Math.max(0, LEAVE_QUOTA.CL - used.CL) +
            ' | SL: ' + Math.max(0, LEAVE_QUOTA.SL - used.SL) +
            ' | EL: ' + Math.max(0, LEAVE_QUOTA.EL - used.EL) +
            ' | LWP Taken: ' + used.LWP;
    }

    function appendCells(tr, values) {
        values.forEach(function (v) {
            tr.appendChild(el('td', { text: String(v) }));
        });
    }

    function renderTables() {
        var isAdmin = state.isAdmin;

        document.getElementById('mgmtSl').value = state.management.length + 1;
        var mgmtBody = document.getElementById('mgmtTableBody');
        mgmtBody.innerHTML = '';
        state.management.forEach(function (emp, i) {
            var tr = el('tr');
            appendCells(tr, new Array(i + 1, emp.name, emp.designation, emp.enroll, emp.email, emp.contact, emp.joining, emp.dayOff, emp.blood, emp.address));
            if (isAdmin) {
                var editBtn = el('button', { className: 'btn btn-edit', text: 'Edit' });
                editBtn.addEventListener('click', function () { editMgmt(i); });
                var delBtn = el('button', { className: 'btn btn-delete', text: 'Remove' });
                delBtn.addEventListener('click', function () { delMgmt(i); });
                tr.appendChild(el('td', null, new Array(editBtn, delBtn)));
            }
            mgmtBody.appendChild(tr);
        });

        document.getElementById('nonMgmtSl').value = state.nonManagement.length + 1;
        var nonMgmtBody = document.getElementById('nonMgmtTableBody');
        nonMgmtBody.innerHTML = '';
        state.nonManagement.forEach(function (emp, i) {
            var tr = el('tr');
            appendCells(tr, new Array(i + 1, emp.name, emp.designation, emp.enroll, emp.contact, emp.joining, emp.dayOff, emp.blood, emp.address));
            if (isAdmin) {
                var editBtn = el('button', { className: 'btn btn-edit', text: 'Edit' });
                editBtn.addEventListener('click', function () { editNonMgmt(i); });
                var delBtn = el('button', { className: 'btn btn-delete', text: 'Remove' });
                delBtn.addEventListener('click', function () { delNonMgmt(i); });
                tr.appendChild(el('td', null, new Array(editBtn, delBtn)));
            }
            nonMgmtBody.appendChild(tr);
        });

        var otSel = document.getElementById('otEmpSelect');
        otSel.innerHTML = '';
        state.nonManagement.forEach(function (e, i) {
            otSel.appendChild(el('option', { value: String(i), text: e.name + ' (' + e.enroll + ')' }));
        });

        var lvSel = document.getElementById('leaveEmpSelect');
        lvSel.innerHTML = '';
        state.management.forEach(function (e, i) {
            lvSel.appendChild(el('option', { value: 'mgmt:' + i, text: e.name + ' [Mgmt]' }));
        });
        state.nonManagement.forEach(function (e, i) {
            lvSel.appendChild(el('option', { value: 'non:' + i, text: e.name + ' [Non-Mgmt]' }));
        });
        updateLeaveBalancePreview();

        var otMonth = document.getElementById('otFilterMonth').value;
        var otBody = document.getElementById('otTableBody');
        otBody.innerHTML = '';
        var otRowNum = 0;
        state.overtime.forEach(function (ot, i) {
            if (otMonth && !ot.date.startsWith(otMonth)) return;
            otRowNum++;
            var tr = el('tr');
            appendCells(tr, new Array(otRowNum, ot.name, ot.enroll, ot.date, ot.hours.toFixed(1), ot.reason));
            if (isAdmin) {
                var delBtn = el('button', { className: 'btn btn-delete', text: 'Remove' });
                delBtn.addEventListener('click', function () { delOt(i); });
                tr.appendChild(el('td', null, new Array(delBtn)));
            }
            otBody.appendChild(tr);
        });

        var lvMonth = document.getElementById('leaveFilterMonth').value;
        var lvBody = document.getElementById('leaveTableBody');
        lvBody.innerHTML = '';
        var lvRowNum = 0;
        state.leaves.forEach(function (lv, i) {
            if (lvMonth && !lv.from.startsWith(lvMonth)) return;
            lvRowNum++;
            var tr = el('tr');
            appendCells(tr, new Array(lvRowNum, lv.name, lv.category, lv.type, lv.from, lv.days, lv.remarks));
            if (isAdmin) {
                var delBtn = el('button', { className: 'btn btn-delete', text: 'Remove' });
                delBtn.addEventListener('click', function () { delLeave(i); });
                tr.appendChild(el('td', null, new Array(delBtn)));
            }
            lvBody.appendChild(tr);
        });

        var docBody = document.getElementById('docTableBody');
        docBody.innerHTML = '';
        state.documents.forEach(function (doc, i) {
            var tr = el('tr');
            appendCells(tr, new Array(i + 1, doc.title, doc.category, doc.fileName, doc.uploadedOn));
            var viewLink = el('a', { className: 'btn btn-view', href: doc.dataUrl, target: '_blank', text: 'View' });
            var dlLink = el('a', { className: 'btn btn-download', href: doc.dataUrl, download: doc.fileName, text: 'Download' });
            var actNodes = new Array(viewLink, dlLink);
            if (isAdmin) {
                var delBtn = el('button', { className: 'btn btn-delete', text: 'Remove' });
                delBtn.addEventListener('click', function () { delDoc(i); });
                actNodes.push(delBtn);
            }
            tr.appendChild(el('td', null, actNodes));
            docBody.appendChild(tr);
        });
    }

    function renderPieCharts() {
        var month = document.getElementById('chartMonthPicker').value;
        var palette = new Array('#0a3d62', '#e63946', '#2a9d8f', '#f4a261', '#1e6091', '#6d597a');

        var otMap = {};
        state.overtime.filter(function (o) { return !month || o.date.startsWith(month); }).forEach(function (o) {
            Reflect.set(otMap, o.name, (Reflect.get(otMap, o.name) || 0) + o.hours);
        });
        drawPie('otPieCanvas', 'otPieLegend', otMap, palette, 'hrs');

        var lvMap = {};
        state.leaves.filter(function (l) { return !month || l.from.startsWith(month); }).forEach(function (l) {
            Reflect.set(lvMap, l.type, (Reflect.get(lvMap, l.type) || 0) + l.days);
        });
        drawPie('leavePieCanvas', 'leavePieLegend', lvMap, palette, 'days');
    }

    function drawPie(canvasId, legendId, dataObj, colors, unit) {
        var canvas = document.getElementById(canvasId);
        var ctx = canvas.getContext('2d');
        var legend = document.getElementById(legendId);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        legend.innerHTML = '';

        var entries = Object.entries(dataObj);
        if (entries.length === 0) {
            ctx.fillStyle = '#051c33';
            ctx.font = 'bold 12px Segoe UI';
            ctx.textAlign = 'center';
            ctx.fillText('No records for selected month', canvas.width / 2, canvas.height / 2);
            return;
        }

        var total = entries.reduce(function (sum, pair) { return sum + pair.at(1); }, 0);
        var start = -Math.PI / 2;
        var cx = canvas.width / 2;
        var cy = canvas.height / 2;
        var r = Math.min(cx, cy) - 14;

        entries.forEach(function (pair, idx) {
            var label = pair.at(0);
            var val = pair.at(1);
            var slice = (val / total) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, start, start + slice);
            ctx.closePath();
            ctx.fillStyle = colors.at(idx % colors.length);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            start += slice;

            legend.appendChild(el('div', { className: 'legend-item' }, new Array(
                el('span', { className: 'legend-dot', style: 'background:' + colors.at(idx % colors.length) + ';' }),
                el('span', { text: label + ': ' + val + ' ' + unit })
            )));
        });
    }
    function exportCSV(type) {
        var rows = new Array();
        if (type === 'management') {
            rows.push(new Array('Sl', 'Name', 'Designation', 'Enroll', 'Email', 'Contact', 'Joining', 'Day Off', 'Blood', 'Address'));
            state.management.forEach(function (e, i) {
                rows.push(new Array(i + 1, e.name, e.designation, e.enroll, e.email, e.contact, e.joining, e.dayOff, e.blood, e.address));
            });
        } else if (type === 'non-management') {
            rows.push(new Array('Sl', 'Name', 'Designation', 'Enroll', 'Contact', 'Joining', 'Day Off', 'Blood', 'Address'));
            state.nonManagement.forEach(function (e, i) {
                rows.push(new Array(i + 1, e.name, e.designation, e.enroll, e.contact, e.joining, e.dayOff, e.blood, e.address));
            });
        } else if (type === 'overtime') {
            rows.push(new Array('Sl', 'Name', 'Enroll', 'Date', 'Hours', 'Work Description'));
            state.overtime.forEach(function (o, i) {
                rows.push(new Array(i + 1, o.name, o.enroll, o.date, o.hours, o.reason));
            });
        } else if (type === 'leave') {
            rows.push(new Array('Sl', 'Name', 'Category', 'Type', 'From Date', 'Days', 'Remarks'));
            state.leaves.forEach(function (l, i) {
                rows.push(new Array(i + 1, l.name, l.category, l.type, l.from, l.days, l.remarks));
            });
        }

        var csv = rows.map(function (r) {
            return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\n');
        var blob = new Blob(new Array(csv), { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'Akij_Electrical_' + type + '_' + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function refreshAll() {
        var authBtn = document.getElementById('btnAuthAction');
        var passBtn = document.getElementById('btnChangePass');
        if (state.isAdmin) {
            authBtn.textContent = 'Logout';
            authBtn.classList.add('btn-admin-logged');
            passBtn.style.display = 'inline-block';
        } else {
            authBtn.textContent = 'Login';
            authBtn.classList.remove('btn-admin-logged');
            passBtn.style.display = 'none';
        }

        document.querySelectorAll('.admin-only-panel').forEach(function (node) {
            node.style.display = state.isAdmin ? 'block' : 'none';
        });
        document.querySelectorAll('.admin-col').forEach(function (node) {
            node.style.display = state.isAdmin ? '' : 'none';
        });

        document.getElementById('cardMgmtCount').textContent = state.management.length;
        document.getElementById('cardNonMgmtCount').textContent = state.nonManagement.length;
        var totalOt = state.overtime.reduce(function (sum, o) { return sum + o.hours; }, 0);
        document.getElementById('cardOtHours').textContent = totalOt.toFixed(1);
        var totalLeave = state.leaves.reduce(function (sum, l) { return sum + l.days; }, 0);
        document.getElementById('cardLeaveDays').textContent = totalLeave;
        document.getElementById('cardDocsCount').textContent = state.documents.length;

        renderTables();
        renderPieCharts();
    }

    function editMgmt(i) {
        var emp = state.management.at(i);
        document.getElementById('mgmtEditIdx').value = i;
        document.getElementById('mgmtSl').value = i + 1;
        document.getElementById('mgmtName').value = emp.name;
        document.getElementById('mgmtDesignation').value = emp.designation;
        document.getElementById('mgmtEnroll').value = emp.enroll;
        document.getElementById('mgmtEmail').value = emp.email;
        document.getElementById('mgmtContact').value = emp.contact;
        document.getElementById('mgmtJoining').value = emp.joining;
        document.getElementById('mgmtDayOff').value = emp.dayOff;
        document.getElementById('mgmtBlood').value = emp.blood;
        document.getElementById('mgmtAddress').value = emp.address;
    }

    function delMgmt(i) {
        if (confirm('Remove this management employee?')) {
            state.management.splice(i, 1);
            saveState();
            refreshAll();
        }
    }

    function editNonMgmt(i) {
        var emp = state.nonManagement.at(i);
        document.getElementById('nonMgmtEditIdx').value = i;
        document.getElementById('nonMgmtSl').value = i + 1;
        document.getElementById('nonMgmtName').value = emp.name;
        document.getElementById('nonMgmtDesignation').value = emp.designation;
        document.getElementById('nonMgmtEnroll').value = emp.enroll;
        document.getElementById('nonMgmtContact').value = emp.contact;
        document.getElementById('nonMgmtJoining').value = emp.joining;
        document.getElementById('nonMgmtDayOff').value = emp.dayOff;
        document.getElementById('nonMgmtBlood').value = emp.blood;
        document.getElementById('nonMgmtAddress').value = emp.address;
    }

    function delNonMgmt(i) {
        if (confirm('Remove this non-management employee?')) {
            state.nonManagement.splice(i, 1);
            saveState();
            refreshAll();
        }
    }

    function delOt(i) {
        if (confirm('Delete this overtime entry?')) {
            state.overtime.splice(i, 1);
            saveState();
            refreshAll();
        }
    }

    function delLeave(i) {
        if (confirm('Delete this leave record?')) {
            state.leaves.splice(i, 1);
            saveState();
            refreshAll();
        }
    }

    function delDoc(i) {
        if (confirm('Remove this attached document?')) {
            state.documents.splice(i, 1);
            saveState();
            refreshAll();
        }
    }

    function startClock() {
        var update = function () {
            var now = new Date();
            var t = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
            var d = now.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' });
            var clockEl = document.getElementById('liveClock');
            if (clockEl) clockEl.textContent = t + ' | ' + d;
        };
        update();
        setInterval(update, 1000);
    }

    buildShell();
    bindEvents();
    startClock();
    refreshAll();
})();
