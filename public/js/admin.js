if (
    location.pathname.endsWith('/admin-dashboard.html') &&
    !requireRole('admin')
) {
    throw new Error('Admin access required.');
}

const usersBody = document.getElementById('usersTableBody');

function escAdmin(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}

async function loadAdminStats() {
    try {
        const s = await apiRequest('/admin/dashboard');

        for (const [id, key] of Object.entries({
            totalUsers: 'totalUsers',
            totalSeekers: 'totalSeekers',
            totalEmployers: 'totalEmployers',
            totalJobs: 'totalJobs',
            totalApplications: 'totalApplications'
        })) {
            const el = document.getElementById(id);
            if (el) el.textContent = s[key];
        }

    } catch(e) {
        alert(e.message);
    }
}

async function loadUsers() {
    if (!usersBody) return;

    try {
        const rows = await apiRequest('/admin/users');

        usersBody.innerHTML = rows.map(u => `
            <tr>
                <td>${u.id}</td>
                <td>${escAdmin(u.name)}</td>
                <td>${escAdmin(u.email)}</td>
                <td>${escAdmin(u.role)}</td>
                <td>
                    ${u.role === 'admin'
                        ? 'Protected'
                        : `
                            <button class="btn btn-outline"
                                onclick="toggleUser(${u.id},${u.is_active ? 0 : 1})">
                                ${u.is_active ? 'Deactivate' : 'Activate'}
                            </button>

                            <button class="btn btn-danger"
                                onclick="deleteUser(${u.id})">
                                Delete
                            </button>
                        `
                    }
                </td>
            </tr>
        `).join('') || '<tr><td colspan="5">No users.</td></tr>';

    } catch(e) {
        usersBody.innerHTML = `
            <tr><td colspan="5">${escAdmin(e.message)}</td></tr>
        `;
    }
}

async function toggleUser(id, is_active) {
    try {
        await apiRequest(`/admin/users/${id}/active`, {
            method: 'PATCH',
            body: JSON.stringify({ is_active })
        });

        loadUsers();

    } catch(e) {
        alert(e.message);
    }
}

async function deleteUser(id) {
    if (!confirm('Delete this user and associated data?')) return;

    try {
        await apiRequest(`/admin/users/${id}`, {
            method: 'DELETE'
        });

        loadUsers();
        loadAdminStats();

    } catch(e) {
        alert(e.message);
    }
}

async function loadModeration() {
    const box = document.getElementById('adminJobsList');

    if (!box) return;

    try {
        const jobs = await apiRequest('/admin/jobs');

        box.innerHTML = jobs.map(j => `
            <article class="application-card">
                <h3>${escAdmin(j.title)}</h3>
                <p>${escAdmin(j.company)} · ${escAdmin(j.employer_email)}</p>
                <p>Status: ${escAdmin(j.status)}</p>

                <select id="jobStatus${j.id}">
                    ${['Pending', 'Approved', 'Rejected', 'Closed'].map(s => `
                        <option ${j.status === s ? 'selected' : ''}>
                            ${s}
                        </option>
                    `).join('')}
                </select>

                <button class="btn btn-primary"
                    onclick="moderateJob(${j.id})">
                    Update
                </button>
            </article>
        `).join('') || 'No jobs.';

    } catch(e) {
        box.textContent = e.message;
    }
}

async function loadReports() {
    const box = document.getElementById('adminReportsList');

    if (!box) return;

    try {
        const rows = await apiRequest('/admin/reports');

        box.innerHTML = rows.map(x => `
            <article class="application-card">
                <h3>${escAdmin(x.title)}</h3>
                <p>Reported by ${escAdmin(x.reporter)}: ${escAdmin(x.reason)}</p>

                <select id="reportStatus${x.id}">
                    ${['Open', 'Reviewed', 'Resolved'].map(s => `
                        <option ${x.status === s ? 'selected' : ''}>
                            ${s}
                        </option>
                    `).join('')}
                </select>

                <button class="btn btn-primary"
                    onclick="updateReport(${x.id})">
                    Update report
                </button>
            </article>
        `).join('') || 'No reports.';

    } catch(e) {
        box.textContent = e.message;
    }
}

async function updateReport(id) {
    try {
        await apiRequest(`/admin/reports/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
                status: document.getElementById(`reportStatus${id}`).value
            })
        });

        loadReports();

    } catch(e) {
        alert(e.message);
    }
}

async function moderateJob(id) {
    const status = document.getElementById(`jobStatus${id}`).value;

    try {
        await apiRequest(`/admin/jobs/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });

        loadModeration();

    } catch(e) {
        alert(e.message);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadAdminStats();
    loadUsers();
    loadModeration();
    loadReports();
});