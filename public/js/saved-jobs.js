if(!requireRole('seeker')) {
    throw new Error('Job seeker access required.');
}

const list=document.getElementById('savedJobsList');

function escSaved(v) {
    return String(v??'').replace(/[&<>"']/g,c=>({
        '&':'&amp;',
        '<':'&lt;',
        '>':'&gt;',
        '"':'&quot;',
        "'":'&#39;'
    }[c]));
}

async function loadSavedJobs() {
    try {
        const jobs=await apiRequest('/saved-jobs');

        list.innerHTML=jobs.length
            ?jobs.map(j=>`
                <article class="application-card">
                    <h3>${escSaved(j.title)}</h3>

                    <p>${escSaved(j.company)} · ${escSaved(j.location)}</p>

                    <p>
                        ${escSaved(j.job_type)} ·
                        ${escSaved(j.salary||'Salary not specified')}
                    </p>

                    <a class="btn btn-primary" href="/job-details.html?id=${j.id}">
                        View Job
                    </a>

                    <button class="btn btn-danger" onclick="removeSaved(${j.id})">
                        Remove
                    </button>
                </article>
            `).join('')
            :'<div class="empty-state">No saved jobs yet. <a href="/jobs.html">Explore jobs</a></div>';

    } catch(e) {
        list.textContent=e.message;
    }
}

async function removeSaved(id) {
    await apiRequest(`/saved-jobs/${id}`,{method:'DELETE'});
    loadSavedJobs();
}

document.addEventListener('DOMContentLoaded',loadSavedJobs);