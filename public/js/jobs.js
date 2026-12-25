const jobsGrid=document.getElementById('jobsGrid');
const jobDetails=document.getElementById('jobDetails');
const jobSearchForm=document.getElementById('jobSearchForm');

let currentFilters={};
let currentPage=1;

function esc(v) {
    return String(v??'').replace(/[&<>"']/g,c=>({
        '&':'&amp;',
        '<':'&lt;',
        '>':'&gt;',
        '"':'&quot;',
        "'":'&#39;'
    }[c]));
}

function jobCard(j, applied = [], withdrawn = []) {
    const already = applied.includes(Number(j.id));
    const wasWithdrawn = withdrawn.includes(Number(j.id));

    return `
        <article class="job-card">
            <div class="job-card-top">
                <div class="company-icon">💼</div>
                <span class="job-type">${esc(j.job_type)}</span>
            </div>

            <h3>${esc(j.title)}</h3>
            <p class="company-name">${esc(j.company)}</p>

            <div class="job-meta">
                <span>📍 ${esc(j.location)}</span>
                <span>💰 ${esc(j.salary || 'Not specified')}</span>
            </div>

            <p class="job-description">
                ${esc((j.description || '').slice(0, 125))}
                ${(j.description || '').length > 125 ? '…' : ''}
            </p>

            <div class="job-card-actions">
                <a class="btn btn-primary"
                   href="/job-details.html?id=${j.id}">
                    View Details
                </a>

                ${currentUser?.role === 'seeker'
                    ? already
                        ? '<span class="status-pill success">Already Applied</span>'
                        : wasWithdrawn
                            ? `<a class="btn btn-primary"
                                  href="/job-details.html?id=${j.id}">
                                  Apply Again
                               </a>`
                            : `<button class="btn btn-outline"
                                  onclick="saveJob(${j.id})">
                                  ☆ Save
                               </button>`
                    : ''
                }
            </div>
        </article>
    `;
}

async function loadJobs(filters={},page=1) {
    if(!jobsGrid) return;

    currentFilters=filters;
    currentPage=page;

    jobsGrid.innerHTML='<p class="loading-message">Loading jobs…</p>';

    try {
        const p=new URLSearchParams({...filters,page,limit:9});
        const result=await apiRequest(`/jobs?${p}`);
        const jobs=result.jobs||[];

        document.getElementById('jobCount').textContent=
            `${result.pagination.total} jobs found`;

        jobsGrid.innerHTML=jobs.length
            ?jobs.map(j => jobCard(
                j,
                result.appliedJobIds || [],
                result.withdrawnJobIds || []
            )).join('')
            :'<div class="empty-state"><h3>No jobs found</h3><p>Try changing your search filters.</p></div>';

        const old=document.getElementById('pagination');
        if(old) old.remove();

        if(result.pagination.totalPages>1) {
            const nav=document.createElement('div');

            nav.id='pagination';
            nav.className='pagination';

            nav.innerHTML=`
                <button class="btn btn-outline"
                    ${page<=1?'disabled':''}
                    onclick="loadJobs(currentFilters,${page-1})">
                    Previous
                </button>

                <span>Page ${page} of ${result.pagination.totalPages}</span>

                <button class="btn btn-outline"
                    ${page>=result.pagination.totalPages?'disabled':''}
                    onclick="loadJobs(currentFilters,${page+1})">
                    Next
                </button>
            `;

            jobsGrid.after(nav);
        }

    } catch(e) {
        jobsGrid.innerHTML=`<p class="message error">${esc(e.message)}</p>`;
    }
}

async function saveJob(id) {
    try {
        await apiRequest(`/saved-jobs/${id}`,{method:'POST'});
        alert('Job saved. Find it under Saved Jobs.');
    } catch(e) {
        alert(e.message);
    }
}

async function loadJobDetails() {
    if(!jobDetails) return;

    const id=new URLSearchParams(location.search).get('id');

    if(!/^\d+$/.test(id||'')) {
        jobDetails.innerHTML='<p>Invalid job ID.</p>';
        return;
    }

    try {
        const j=await apiRequest(`/jobs/${id}`);

        jobDetails.innerHTML=`
            <span class="eyebrow">JOB OPPORTUNITY</span>

            <div class="job-detail-header">
                <div>
                    <h1>${esc(j.title)}</h1>
                    <p class="company-name">${esc(j.company)}</p>
                </div>
                <span class="job-type">${esc(j.job_type)}</span>
            </div>

            <div class="job-meta">
                <span>📍 ${esc(j.location)}</span>
                <span>💰 ${esc(j.salary||'Not specified')}</span>
                <span>Experience: ${esc(j.experience_level||'Not specified')}</span>
            </div>

            <p>Category: ${esc(j.category||'General')}</p>
            <p>Apply before: ${esc(j.expires_at||'Not specified')}</p>

            <hr>

            <h2>Job Description</h2>
            <p>${esc(j.description)}</p>

            <h2>Requirements</h2>
            <p>${esc(j.requirements||'Not specified')}</p>

            <div id="applicationMessage" class="message"></div>

            ${currentUser?.role === 'seeker'
                ? (j.alreadyApplied
                    ? '<span class="status-pill success">Already Applied</span>'
                    : `<form id="applicationForm">
                        <label for="coverLetter">Cover Letter</label>
                        <textarea id="coverLetter" rows="5"
                            placeholder="Introduce yourself…"></textarea>
                        <button class="btn btn-primary">
                            ${j.applicationStatus === 'Withdrawn'
                                ? 'Apply Again'
                                : 'Apply Now'}
                        </button>
                    </form>`)
                : !currentUser
                    ? '<a href="/login.html" class="btn btn-primary">Login to Apply</a>'
                    : '<p>Only job seekers can apply.</p>'
            }

            <div class="detail-actions">
                ${currentUser?.role==='seeker'
                    ?`<button class="btn btn-outline" id="saveJobBtn">${j.isSaved?'Saved':'☆ Save Job'}</button>`
                    :''
                }

                ${currentUser
                    ?'<button class="btn btn-outline" id="reportJobBtn">Report Job</button>'
                    :''
                }
            </div>
        `;

        const form=document.getElementById('applicationForm');

        if(form) {
            form.addEventListener('submit',async e=>{
                e.preventDefault();

                try {
                    await apiRequest('/applications',{
                        method:'POST',
                        body:JSON.stringify({
                            job_id:j.id,
                            cover_letter:document.getElementById('coverLetter').value
                        })
                    });

                    showMessage(
                        document.getElementById('applicationMessage'),
                        'Application submitted successfully!',
                        'success'
                    );

                    form.remove();

                } catch(err) {
                    showMessage(
                        document.getElementById('applicationMessage'),
                        err.message,
                        'error'
                    );
                }
            });
        }

        const save=document.getElementById('saveJobBtn');

        if(save) {
            save.addEventListener('click',async()=>{
                try {
                    if(j.isSaved) {
                        await apiRequest(`/saved-jobs/${j.id}`,{method:'DELETE'});
                        save.textContent='☆ Save Job';
                        j.isSaved=false;
                    } else {
                        await apiRequest(`/saved-jobs/${j.id}`,{method:'POST'});
                        save.textContent='Saved';
                        j.isSaved=true;
                    }
                } catch(e) {
                    alert(e.message);
                }
            });
        }

        const report=document.getElementById('reportJobBtn');

        if(report) {
            report.addEventListener('click',async()=>{
                const reason=prompt('Why are you reporting this job?');

                if(!reason) return;

                try {
                    await apiRequest(`/reports/${j.id}`,{
                        method:'POST',
                        body:JSON.stringify({reason})
                    });

                    alert('Report submitted.');

                } catch(e) {
                    alert(e.message);
                }
            });
        }

    } catch(e) {
        jobDetails.innerHTML=`<p class="message error">${esc(e.message)}</p>`;
    }
}

if(jobSearchForm) {
    jobSearchForm.addEventListener('submit',e=>{
        e.preventDefault();

        loadJobs({
            search:document.getElementById('searchInput').value.trim(),
            location:document.getElementById('locationInput').value.trim(),
            type:document.getElementById('typeFilter').value,
            category:document.getElementById('categoryFilter')?.value||'',
            experience:document.getElementById('experienceFilter')?.value||'',
            sort:document.getElementById('sortFilter')?.value||'newest'
        });
    });
}

document.addEventListener('DOMContentLoaded',()=>{
    if(jobsGrid) loadJobs();
    if(jobDetails) loadJobDetails();
});