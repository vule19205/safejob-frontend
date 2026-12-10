
const API_URL = "https://safejob-85eu.onrender.com";

const SESSION_API = API_URL + "/api/session";
const JOB_API = API_URL + "/api/admin/jobs";
const LOGOUT_API = API_URL + "/logout";

let allJobs = [];

// Hien thi thong bao an toan
function showMessage(message, type) {
    const element = document.getElementById("message");

    if (!element) return;

    element.innerHTML = "";

    const alert = document.createElement("div");
    alert.className = "alert alert-" + type;
    alert.textContent = message;

    element.appendChild(alert);
}

// Kiem tra quyen Admin
async function checkAdmin() {
    try {
        const response = await fetch(SESSION_API, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        const data = await response.json();

        if (!response.ok || !data.loggedIn || !data.user) {
            alert("Vui lòng đăng nhập bằng tài khoản Admin!");
            window.location.href = "login.html";
            return false;
        }

        if (data.user.role !== "admin") {
            alert("Bạn không có quyền truy cập trang Admin!");
            window.location.href = "index.html";
            return false;
        }

        document.getElementById("adminName").textContent =
            data.user.fullName || "Admin";

        return true;

    } catch (error) {
        console.error("Lỗi kiểm tra Admin:", error);

        showMessage(
            "Không thể kiểm tra phiên đăng nhập. Vui lòng thử lại!",
            "danger"
        );

        return false;
    }
}

// Tai danh sach tin tuyen dung
async function loadJobs() {
    const table = document.getElementById("jobTable");

    table.innerHTML = `
        <tr>
            <td colspan="6" class="text-center py-5">
                <div class="spinner-border spinner-border-sm text-primary"></div>
                Đang tải dữ liệu...
            </td>
        </tr>
    `;

    try {
        const response = await fetch(JOB_API, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Không tải được dữ liệu!");
        }

        allJobs = data.jobs || [];

        updateStatistics();
        renderJobs();

    } catch (error) {
        console.error("Lỗi tải danh sách:", error);

        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger py-4">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

// Cap nhat thong ke
function updateStatistics() {
    document.getElementById("totalJobs").textContent =
        allJobs.length;

    document.getElementById("pendingJobs").textContent =
        allJobs.filter(job => job.status === "Pending").length;

    document.getElementById("approvedJobs").textContent =
        allJobs.filter(job => job.status === "Approved").length;
}

// Hien thi danh sach tin
function renderJobs() {
    const table = document.getElementById("jobTable");

    const keyword = document.getElementById("searchInput")
        .value.trim().toLowerCase();

    const status = document.getElementById("statusFilter").value;

    const filteredJobs = allJobs.filter(job => {
        const title = (job.title || "").toLowerCase();
        const company = (job.companyname || "").toLowerCase();
        const location = (job.location || "").toLowerCase();

        const matchesKeyword =
            title.includes(keyword) ||
            company.includes(keyword) ||
            location.includes(keyword);

        const matchesStatus =
            !status || job.status === status;

        return matchesKeyword && matchesStatus;
    });

    if (filteredJobs.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-secondary py-5">
                    <i class="bi bi-inbox fs-3 d-block mb-2"></i>
                    Không có tin tuyển dụng nào.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = filteredJobs.map(job => {
        let statusBadge = "secondary";
        let statusText = job.status || "Không xác định";

        if (job.status === "Pending") {
            statusBadge = "warning";
            statusText = "Chờ duyệt";
        } else if (job.status === "Approved") {
            statusBadge = "success";
            statusText = "Đã duyệt";
        } else if (job.status === "Rejected") {
            statusBadge = "danger";
            statusText = "Từ chối";
        }

        const jobId = Number(job.jobid);

        let actionButtons = `
            <span class="text-secondary small">
                Không có thao tác
            </span>
        `;

        if (job.status === "Pending" && Number.isInteger(jobId)) {
            actionButtons = `
                <button class="btn btn-success btn-sm mb-1"
                    onclick="updateJob(${jobId}, 'approve')">
                    <i class="bi bi-check-lg"></i> Duyệt
                </button>

                <button class="btn btn-outline-danger btn-sm mb-1"
                    onclick="updateJob(${jobId}, 'reject')">
                    <i class="bi bi-x-lg"></i> Từ chối
                </button>
            `;
        }

        return `
            <tr>
                <td>
                    <span class="fw-semibold">#${escapeHTML(job.jobid)}</span>
                </td>

                <td>
                    <div class="fw-semibold text-dark">
                        ${escapeHTML(job.title)}
                    </div>
                    <small class="text-secondary">
                        ${escapeHTML(job.jobtype)}
                    </small>
                </td>

                <td>${escapeHTML(job.companyname)}</td>

                <td>${escapeHTML(job.location)}</td>

                <td>
                    <span class="badge text-bg-${statusBadge}">
                        ${escapeHTML(statusText)}
                    </span>
                </td>

                <td class="text-nowrap">
                    ${actionButtons}
                </td>
            </tr>
        `;
    }).join("");
}

// Duyet hoac tu choi tin tuyen dung
async function updateJob(jobId, action) {
    if (!Number.isInteger(Number(jobId))) {
        showMessage("Mã tin tuyển dụng không hợp lệ!", "danger");
        return;
    }

    if (action !== "approve" && action !== "reject") {
        showMessage("Thao tác không hợp lệ!", "danger");
        return;
    }

    const confirmMessage = action === "approve"
        ? "Bạn có chắc muốn duyệt tin tuyển dụng này?"
        : "Bạn có chắc muốn từ chối tin tuyển dụng này?";

    if (!confirm(confirmMessage)) return;

    try {
        const params = new URLSearchParams();

        params.append("jobid", jobId);
        params.append("action", action);

        const response = await fetch(JOB_API, {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
            },
            body: params.toString()
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Không thể cập nhật tin!");
        }

        showMessage(
            data.message || "Cập nhật trạng thái tin thành công!",
            "success"
        );

        await loadJobs();

    } catch (error) {
        console.error("Lỗi cập nhật tin:", error);

        showMessage(error.message, "danger");
    }
}

// Dang xuat
async function logout() {
    try {
        await fetch(LOGOUT_API, {
            method: "GET",
            credentials: "include"
        });

    } catch (error) {
        console.error("Lỗi đăng xuất:", error);
    }

    window.location.href = "login.html";
}

// Lam sach du lieu truoc khi hien thi
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Khoi chay trang Admin
document.addEventListener("DOMContentLoaded", async function () {

    document.getElementById("searchInput")
        .addEventListener("input", renderJobs);

    document.getElementById("statusFilter")
        .addEventListener("change", renderJobs);

    document.getElementById("logoutBtn")
        .addEventListener("click", logout);

    const isAdmin = await checkAdmin();

    if (isAdmin) {
        await loadJobs();
    }
});
