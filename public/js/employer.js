if (window.location.pathname.endsWith("/employer-dashboard.html")) {
    if (!requireRole("employer")) {
        throw new Error("Employer access required.");
    }
}

const employerProfileForm = document.getElementById("profileForm");
const jobForm = document.getElementById("jobForm");
const myJobsList = document.getElementById("myJobsList");
const applicantsList = document.getElementById("applicantsList");

function escapeEmployerHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

async function loadEmployerProfile() {
    if (!employerProfileForm) return;

    try {
        const profile = await apiRequest("/profile");

        document.getElementById("company_name").value =
            profile.company_name || "";

        document.getElementById("location").value =
            profile.location || "";

        document.getElementById("company_website").value =
            profile.company_website || "";

        document.getElementById("company_description").value =
            profile.company_description || "";

    } catch (error) {
        showMessage(
            document.getElementById("profileMessage"),
            error.message,
            "error"
        );
    }
}

async function loadEmployerJobs() {
    if (!myJobsList) return;

    try {
        const jobs = await apiRequest("/jobs/mine");

        if (!jobs.length) {
            myJobsList.innerHTML = "<p>You haven't posted any jobs yet.</p>";
            return;
        }

        myJobsList.innerHTML = jobs.map(job => `
            <article class="application-card">
                <h3>${escapeEmployerHTML(job.title)}</h3>
                <p>${escapeEmployerHTML(job.company)}</p>
                <p>📍 ${escapeEmployerHTML(job.location)}</p>

                <button
                    class="btn btn-danger"
                    onclick="deleteJob(${Number(job.id)})">
                    Delete Job
                </button>
            </article>
        `).join("");

    } catch (error) {
        myJobsList.innerHTML = `
            <p class="message error">${escapeEmployerHTML(error.message)}</p>
        `;
    }
}

async function deleteJob(id) {
    if (!confirm("Are you sure you want to delete this job?")) return;

    try {
        await apiRequest(`/jobs/${id}`, {
            method: "DELETE"
        });

        alert("Job deleted successfully.");

        loadEmployerJobs();
        loadApplicants();

    } catch (error) {
        alert(error.message);
    }
}

if (employerProfileForm) {
    employerProfileForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        try {
            await apiRequest("/profile", {
                method: "PUT",
                body: JSON.stringify({
                    company_name: document.getElementById("company_name").value,
                    location: document.getElementById("location").value,
                    company_website: document.getElementById("company_website").value,
                    company_description: document.getElementById("company_description").value
                })
            });

            showMessage(
                document.getElementById("profileMessage"),
                "Company profile updated successfully!",
                "success"
            );

        } catch (error) {
            showMessage(
                document.getElementById("profileMessage"),
                error.message,
                "error"
            );
        }
    });
}

if (jobForm) {
    jobForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        try {
            await apiRequest("/jobs", {
                method: "POST",
                body: JSON.stringify({
                    title: document.getElementById("title").value,
                    company: document.getElementById("company").value,
                    location: document.getElementById("jobLocation").value,
                    job_type: document.getElementById("job_type").value,
                    salary: document.getElementById("salary").value,
                    description: document.getElementById("description").value,
                    requirements: document.getElementById("requirements").value,
                    category: document.getElementById("jobCategory")?.value || "",
                    experience_level: document.getElementById("experienceLevel")?.value || "",
                    expires_at: document.getElementById("expiresAt")?.value || null
                })
            });

            showMessage(
                document.getElementById("jobMessage"),
                "Job published successfully!",
                "success"
            );

            jobForm.reset();
            loadEmployerJobs();

        } catch (error) {
            showMessage(
                document.getElementById("jobMessage"),
                error.message,
                "error"
            );
        }
    });
}

async function loadApplicants() {
    if (!applicantsList) return;

    try {
        const applicants = await apiRequest("/applications/employer");

        if (!applicants.length) {
            applicantsList.innerHTML = "<p>No applications received yet.</p>";
            return;
        }

        applicantsList.innerHTML = applicants.map(applicant => `
            <article class="application-card">
                <h3>${escapeEmployerHTML(applicant.applicant_name)}</h3>
                <p>${escapeEmployerHTML(applicant.applicant_email)}</p>
                <p>Applied for: ${escapeEmployerHTML(applicant.title)}</p>
                <p>Skills: ${escapeEmployerHTML(applicant.skills || "Not provided")}</p>
                <p>Phone: ${escapeEmployerHTML(applicant.phone || "Not provided")}</p>

                ${
                    applicant.resume_url
                        ? `<p>
                            <button
                                type="button"
                                class="btn btn-primary"
                                onclick="viewApplicantResume('${escapeEmployerHTML(applicant.resume_url)}')">
                                View Resume
                            </button>
                        </p>`
                        : '<p class="message">Resume not uploaded.</p>'
                }

                <label>Application Status</label>

                <select onchange="updateApplicationStatus(${Number(applicant.id)}, this.value)">
                    ${["Pending", "Reviewed", "Shortlisted", "Rejected", "Accepted"].map(status => `
                        <option value="${status}"
                            ${applicant.status === status ? "selected" : ""}>
                            ${status}
                        </option>
                    `).join("")}
                </select>
            </article>
        `).join("");

    } catch (error) {
        applicantsList.innerHTML = `
            <p class="message error">${escapeEmployerHTML(error.message)}</p>
        `;
    }
}

async function updateApplicationStatus(id, status) {
    try {
        await apiRequest(`/applications/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });

        alert("Application status updated.");

    } catch (error) {
        alert(error.message);
        loadApplicants();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    if (currentUser && document.getElementById("welcomeName")) {
        document.getElementById("welcomeName").textContent = currentUser.name;
    }

    loadEmployerProfile();
    loadEmployerJobs();
    loadApplicants();
    loadEmployerStats();
});

async function loadEmployerStats() {
    try {
        const s = await apiRequest('/jobs/analytics');

        document.getElementById('employerTotalJobs').textContent = s.totalJobs;
        document.getElementById('employerActiveJobs').textContent = s.activeJobs;
        document.getElementById('employerTotalApplicants').textContent = s.totalApplicants;

    } catch(e) {
        console.error(e);
    }
}

async function viewApplicantResume(resumeUrl) {
    const newTab = window.open('about:blank', '_blank');

    try {
        const token = localStorage.getItem('jobPortalToken');

        if (!token) {
            throw new Error('Please log in again.');
        }

        const response = await fetch(resumeUrl, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error(
                response.status === 401
                    ? 'Your session has expired. Please log in again.'
                    : response.status === 403
                        ? 'You are not authorized to view this resume.'
                        : 'Unable to load the resume.'
            );
        }

        const blob = await response.blob();

        const fileUrl = URL.createObjectURL(blob);

        if (newTab) {
            newTab.location.href = fileUrl;
        } else {
            const link = document.createElement('a');
            link.href = fileUrl;
            link.download = 'applicant-resume.pdf';
            link.click();
        }

        setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);

    } catch (error) {
        if (newTab) newTab.close();

        alert(error.message);
    }
}
