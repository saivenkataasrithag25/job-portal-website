if(!requireRole('seeker')) {
    throw new Error('Job seeker access required.');
}

const list=document.getElementById('applicationsList');

function escApp(v) {
    return String(v??'').replace(/[&<>"']/g,c=>({
        '&':'&amp;',
        '<':'&lt;',
        '>':'&gt;',
        '"':'&quot;',
        "'":'&#39;'
    }[c]));
}

async function loadMyApplications() {
    try {
        const rows=await apiRequest('/applications/my-applications');

        list.innerHTML=rows.length
            ?rows.map(a=>`
                <article class="application-card">
                    <h3>${escApp(a.title)}</h3>

                    <p><strong>Company:</strong> ${escApp(a.company)}</p>
                    <p><strong>Location:</strong> ${escApp(a.location)}</p>

                    <p>
                        <strong>Applied on:</strong>
                        ${new Date(a.applied_at).toLocaleDateString()}
                    </p>

                    <span class="status-pill status-${String(a.status).toLowerCase()}">
                        ${escApp(a.status)}
                    </span>

                    <p>
                        <a class="btn btn-outline" href="/job-details.html?id=${a.job_id}">
                            View Job
                        </a>

                        ${!['Rejected','Accepted','Withdrawn'].includes(a.status)
                            ?`<button class="btn btn-danger" onclick="withdrawMyApplication(${a.id})">Withdraw</button>`
                            :''
                        }
                    </p>
                </article>
            `).join('')
            :`
                <div class="empty-state">
                    <h3>No Applications Yet</h3>
                    <p>You have not applied for any jobs.</p>
                    <a class="btn btn-primary" href="/jobs.html">Explore Jobs</a>
                </div>
            `;

    } catch(e) {
        list.innerHTML=`<p class="message error">${escApp(e.message)}</p>`;
    }
}

async function withdrawMyApplication(id) {
    if(!confirm('Withdraw this application?')) return;

    try {
        await apiRequest(`/applications/${id}/withdraw`,{method:'PATCH'});
        loadMyApplications();
    } catch(e) {
        alert(e.message);
    }
}

document.addEventListener('DOMContentLoaded',loadMyApplications);