if (!token) {
    location.href = '/login.html';
}

const box = document.getElementById('notificationsList');

async function loadNotifications() {
    try {
        const rows = await apiRequest('/notifications');

        box.innerHTML = rows.length
            ? rows.map(n => `
                <article class="application-card ${n.is_read ? '' : 'notification-unread'}">
                    <h3>${n.title}</h3>
                    <p>${n.message}</p>

                    <small>${new Date(n.created_at).toLocaleString()}</small>

                    ${n.link
                        ? `<p><a href="${n.link}">Open</a></p>`
                        : ''
                    }

                    <button class="btn btn-outline"
                        onclick="markRead(${n.id})">
                        Mark as read
                    </button>
                </article>
            `).join('')
            : '<p>No notifications.</p>';

    } catch(e) {
        box.textContent = e.message;
    }
}

async function markRead(id) {
    await apiRequest(`/notifications/${id}/read`, {
        method: 'PATCH'
    });

    loadNotifications();
}

document.getElementById('readAllBtn')?.addEventListener('click', async () => {
    await apiRequest('/notifications/read-all', {
        method: 'PATCH'
    });

    loadNotifications();
});

document.addEventListener('DOMContentLoaded', loadNotifications);