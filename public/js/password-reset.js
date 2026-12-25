const forgot = document.getElementById('forgotForm');
const reset = document.getElementById('resetForm');

if (forgot) {
    forgot.addEventListener('submit', async e => {
        e.preventDefault();

        try {
            const r = await apiRequest('/auth/forgot-password', {
                method: 'POST',
                body: JSON.stringify({
                    email: document.getElementById('email').value
                })
            });

            showMessage(
                document.getElementById('message'),
                r.resetToken
                    ? `Development reset token: ${r.resetToken}`
                    : r.message,
                'success'
            );

        } catch(e) {
            showMessage(
                document.getElementById('message'),
                e.message,
                'error'
            );
        }
    });
}

if (reset) {
    reset.addEventListener('submit', async e => {
        e.preventDefault();

        try {
            const r = await apiRequest('/auth/reset-password', {
                method: 'POST',
                body: JSON.stringify({
                    token: document.getElementById('token').value,
                    password: document.getElementById('password').value
                })
            });

            showMessage(
                document.getElementById('message'),
                r.message,
                'success'
            );

        } catch(e) {
            showMessage(
                document.getElementById('message'),
                e.message,
                'error'
            );
        }
    });
}