
const loginForm = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

const API_URL = "https://safejob-85eu.onrender.com/api/login";

// An hien mat khau
togglePassword.addEventListener("click", function () {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";

    this.innerHTML = isPassword
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';

    this.setAttribute(
        "aria-label",
        isPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
    );
});

// Dang nhap
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = passwordInput.value;

    loginMessage.innerHTML = "";

    if (!email || !password) {
        loginMessage.innerHTML =
            '<div class="alert alert-warning">Vui lòng nhập đầy đủ thông tin!</div>';
        return;
    }

    // Khoa nut trong luc dang xu ly
    loginButton.disabled = true;
    loginButton.innerHTML =
        '<span>Đang đăng nhập...</span><span class="spinner-border spinner-border-sm"></span>';

    loginMessage.innerHTML =
        '<div class="alert alert-info">Đang kiểm tra tài khoản...</div>';

    try {
        const formData = new URLSearchParams();

        formData.append("email", email);
        formData.append("password", password);

        const response = await fetch(API_URL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: formData
        });

        const result = await response.json();

        if (response.ok && result.success) {
            loginMessage.innerHTML =
                '<div class="alert alert-success">Đăng nhập thành công! Đang chuyển trang...</div>';

            const role = result.user.role;

            setTimeout(function () {
                if (role === "admin") {
                    window.location.href = "admin.html";
                } else if (role === "employer") {
                    window.location.href = "employer.html";
                } else {
                    window.location.href = "index.html";
                }
            }, 1000);

        } else {
            loginMessage.innerHTML =
                '<div class="alert alert-danger">' +
                (result.message || "Email hoặc mật khẩu không chính xác!") +
                '</div>';

            loginButton.disabled = false;
            loginButton.innerHTML =
                '<span>Đăng nhập</span><i class="bi bi-arrow-right"></i>';
        }

    } catch (error) {
        console.error("Loi dang nhap:", error);

        loginMessage.innerHTML =
            '<div class="alert alert-danger">Không thể kết nối máy chủ. Vui lòng thử lại!</div>';

        loginButton.disabled = false;
        loginButton.innerHTML =
            '<span>Đăng nhập</span><i class="bi bi-arrow-right"></i>';
    }
});
