if (
    location.pathname.endsWith('/seeker-dashboard.html') &&
    !requireRole('seeker')
) {
    throw new Error('Job seeker access required.');
}

const profileForm = document.getElementById('profileForm');
const applicationsList = document.getElementById('applicationsList');

function escSeeker(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}

async function loadSeekerProfile() {
    if (!profileForm) return;

    try {
        const p = await apiRequest('/profile');

        for (const id of [
            'phone',
            'location',
            'skills',
            'resume_url',
            'bio',
            'education',
            'experience'
        ]) {
            const el = document.getElementById(id);
            if (el) el.value = p[id] || '';
        }

    } catch(e) {
        showMessage(
            document.getElementById('profileMessage'),
            e.message,
            'error'
        );
    }
}

async function loadApplications() {
    if (!applicationsList) return;

    try {
        const rows = await apiRequest('/applications/my-applications');

        applicationsList.innerHTML = rows.length
            ? rows.map(a => `
                <article class="application-card">
                    <h3>${escSeeker(a.title)}</h3>

                    <p>${escSeeker(a.company)} · ${escSeeker(a.location)}</p>

                    <p>Applied: ${new Date(a.applied_at).toLocaleDateString()}</p>

                    <span class="status-pill status-${String(a.status).toLowerCase()}">
                        ${escSeeker(a.status)}
                    </span>

                    <p>
                        <a href="/job-details.html?id=${a.job_id}">View Job</a>
                    </p>

                    ${!['Rejected','Accepted','Withdrawn'].includes(a.status)
                        ? `<button class="btn btn-outline"
                            onclick="withdrawApplication(${a.id})">Withdraw</button>`
                        : ''
                    }
                </article>
            `).join('')
            : '<div class="empty-state">You have not applied for any jobs yet. <a href="/jobs.html">Explore jobs</a></div>';

    } catch(e) {
        applicationsList.textContent = e.message;
    }
}

async function withdrawApplication(id) {
    if (!confirm('Withdraw this application?')) return;

    try {
        await apiRequest(`/applications/${id}/withdraw`, {
            method: 'PATCH'
        });

        loadApplications();

    } catch(e) {
        alert(e.message);
    }
}

if (profileForm) {
    profileForm.addEventListener('submit', async e => {
        e.preventDefault();

        try {
            const body = {};

            [
                'phone',
                'location',
                'skills',
                'resume_url',
                'bio',
                'education',
                'experience'
            ].forEach(id => {
                body[id] = document.getElementById(id)?.value || '';
            });

            await apiRequest('/profile', {
                method: 'PUT',
                body: JSON.stringify(body)
            });

            showMessage(
                document.getElementById('profileMessage'),
                'Profile saved.',
                'success'
            );

        } catch(e) {
            showMessage(
                document.getElementById('profileMessage'),
                e.message,
                'error'
            );
        }
    });
}

document.getElementById('uploadResumeBtn')?.addEventListener('click', async () => {
    const file = document.getElementById('resumeFile').files[0];

    if (!file) {
        return showMessage(
            document.getElementById('resumeUploadMessage'),
            'Choose a PDF file.',
            'error'
        );
    }

    const form = new FormData();
    form.append('resume', file);

    try {
        const r = await apiRequest('/profile/resume', {
            method: 'POST',
            body: form
        });

        document.getElementById('resume_url').value = r.resume_url;

        showMessage(
            document.getElementById('resumeUploadMessage'),
            r.message,
            'success'
        );

    } catch(e) {
        showMessage(
            document.getElementById('resumeUploadMessage'),
            e.message,
            'error'
        );
    }
});

async function loadRecommendations() {
    const box = document.getElementById('recommendedJobsList');

    if (!box) return;

    try {
        const rows = await apiRequest('/jobs/recommended');

        box.innerHTML = rows.length
            ? rows.map(j => `
                <article class="application-card">
                    <h3>${escSeeker(j.title)}</h3>
                    <p>${escSeeker(j.company)} · ${escSeeker(j.location)}</p>
                    <a href="/job-details.html?id=${j.id}">View job</a>
                </article>
            `).join('')
            : 'Add skills to your profile to receive job recommendations.';

    } catch(e) {
        box.textContent = e.message;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (currentUser && document.getElementById('welcomeName')) {
        document.getElementById('welcomeName').textContent = currentUser.name;
    }

    loadSeekerProfile();
    loadApplications();
    loadRecommendations();
});