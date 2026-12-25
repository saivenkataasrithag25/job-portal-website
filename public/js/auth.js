const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const authMessage = document.getElementById("authMessage");

// LOGIN FORM
if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            showMessage(authMessage, "Logging in...", "info");

            const data = await apiRequest("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password })
            });

            saveSession(data);

        } catch (error) {
            showMessage(authMessage, error.message, "error");
        }
    });
}

// REGISTRATION FORM
if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const role = document.getElementById("role").value;

        try {
            showMessage(authMessage, "Creating your account...", "info");

            await apiRequest("/auth/register", {
                method: "POST",
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    role
                })
            });

            localStorage.removeItem("jobPortalToken");
            localStorage.removeItem("jobPortalUser");

            alert("Registration successful! Please login to continue.");

            window.location.href = "/login.html";

        } catch (error) {
            showMessage(authMessage, error.message, "error");
        }
    });
}