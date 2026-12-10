
const API_URL = "https://safejob-85eu.onrender.com";

const SESSION_API = API_URL + "/api/session";
const JOB_API = API_URL + "/api/admin/jobs";
const APPLICATION_API = API_URL + "/api/employer/applications";
const LOGOUT_API = API_URL + "/logout";

const jobForm = document.getElementById("jobForm");
const jobTableBody = document.getElementById("jobTableBody");
const applicationTableBody = document.getElementById("applicationTableBody");

let currentJobs = [];
let currentApplications = [];
let selectedApplication = null;


// ==========================================
// HIEN THI THONG BAO
// ==========================================
function showMessage(elementId, message, type) {
    const element = document.getElementById(elementId);

    if (!element) return;

    element.innerHTML = "";

    const alert = document.createElement("div");
    alert.className = "alert alert-" + type;
    alert.textContent = message;

    element.appendChild(alert);
}


// ==========================================
// KIEM TRA TAI KHOAN EMPLOYER
// ==========================================
async function checkEmployer() {
    try {
        const response = await fetch(SESSION_API, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        const result = await response.json();

        if (!response.ok || !result.loggedIn ||
            !result.user || result.user.role !== "employer") {

            window.location.href = "login.html";
            return false;
        }

        const name = result.user.fullName || "Nhà tuyển dụng";

        document.getElementById("employerName").textContent = name;
        document.getElementById("welcomeName").textContent = name;

        return true;

    } catch (error) {
        console.error("Lỗi kiểm tra tài khoản:", error);

        showMessage(
            "jobMessage",
            "Không thể kiểm tra phiên đăng nhập. Vui lòng thử lại!",
            "danger"
        );

        return false;
    }
}


// ==========================================
// TAI DANH SACH TIN TUYEN DUNG
// ==========================================
async function loadJobs() {
    jobTableBody.innerHTML = `
        <tr>
            <td colspan="5" class="text-center py-4">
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

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Không tải được danh sách tin!");
        }

        currentJobs = result.jobs || [];

        updateStatistics(currentJobs);
        renderJobs(currentJobs);
        populateJobFilter(currentJobs);

    } catch (error) {
        console.error("Lỗi tải danh sách:", error);

        jobTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger py-4">
                    Không thể tải danh sách tin tuyển dụng.
                </td>
            </tr>
        `;
    }
}


// ==========================================
// CAP NHAT THONG KE
// ==========================================
function updateStatistics(jobs) {
    document.getElementById("totalJobs").textContent = jobs.length;

    document.getElementById("pendingJobs").textContent =
        jobs.filter(job => job.status === "Pending").length;

    document.getElementById("approvedJobs").textContent =
        jobs.filter(job => job.status === "Approved").length;

    document.getElementById("rejectedJobs").textContent =
        jobs.filter(job => job.status === "Rejected").length;
}


// ==========================================
// HIEN THI DANH SACH TIN
// ==========================================
function renderJobs(jobs) {
    if (jobs.length === 0) {
        jobTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    <i class="bi bi-inbox fs-3 d-block mb-2"></i>
                    Bạn chưa đăng tin tuyển dụng nào.
                </td>
            </tr>
        `;
        return;
    }

    jobTableBody.innerHTML = jobs.map(job => {
        let statusClass = "secondary";
        let statusText = job.status || "Không xác định";

        if (job.status === "Pending") {
            statusClass = "warning";
            statusText = "Chờ duyệt";
        } else if (job.status === "Approved") {
            statusClass = "success";
            statusText = "Đã duyệt";
        } else if (job.status === "Rejected") {
            statusClass = "danger";
            statusText = "Bị từ chối";
        }

        const jobId = Number(job.jobid);

        return `
            <tr>
                <td>
                    <div class="fw-semibold">
                        ${escapeHTML(job.title)}
                    </div>
                    <small class="text-muted">
                        ${escapeHTML(job.jobtype)}
                    </small>
                </td>

                <td>${escapeHTML(job.companyname)}</td>

                <td>${escapeHTML(job.location)}</td>

                <td>
                    <span class="badge text-bg-${statusClass}">
                        ${escapeHTML(statusText)}
                    </span>
                </td>

                <td class="text-nowrap text-center">
                    <button class="btn btn-sm btn-outline-primary me-1"
                        onclick="editJob(${jobId})"
                        title="Chỉnh sửa">
                        <i class="bi bi-pencil"></i>
                    </button>

                    <button class="btn btn-sm btn-outline-danger"
                        onclick="deleteJob(${jobId})"
                        title="Xóa tin">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}


// ==========================================
// CHUYEN DU LIEU THANH CHU AN TOAN
// ==========================================
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];
    });
}


// ==========================================
// LAY DU LIEU FORM
// ==========================================
function getFormData() {
    const formData = new URLSearchParams();

    formData.append("title",
        document.getElementById("title").value.trim());

    formData.append("companyname",
        document.getElementById("companyName").value.trim());

    formData.append("location",
        document.getElementById("location").value.trim());

    formData.append("salary",
        document.getElementById("salary").value.trim());

    formData.append("jobtype",
        document.getElementById("jobType").value);

    formData.append("contactemail",
        document.getElementById("contactEmail").value.trim());

    formData.append("description",
        document.getElementById("description").value.trim());

    formData.append("requirements",
        document.getElementById("requirements").value.trim());

    return formData;
}


// ==========================================
// DANG TIN HOAC CAP NHAT TIN
// ==========================================
jobForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!jobForm.reportValidity()) {
        return;
    }

    const jobId = document.getElementById("jobId").value;
    const formData = getFormData();

    if (jobId) {
        formData.append("jobid", jobId);
    }

    const submitButton = document.getElementById("submitJobBtn");

    submitButton.disabled = true;
    submitButton.innerHTML =
        '<span class="spinner-border spinner-border-sm"></span> Đang xử lý...';

    try {
        const response = await fetch(JOB_API, {
            method: jobId ? "PUT" : "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
            },
            body: formData.toString()
        });

        const result = await response.json();

        if (response.ok && result.success) {
            showMessage(
                "formMessage",
                result.message || (
                    jobId
                        ? "Cập nhật tin thành công! Tin đang chờ Admin duyệt."
                        : "Đăng tin thành công! Tin đang chờ Admin duyệt."
                ),
                "success"
            );

            resetForm();
            await loadJobs();

        } else {
            showMessage(
                "formMessage",
                result.message || "Không thể lưu tin tuyển dụng!",
                "danger"
            );
        }

    } catch (error) {
        console.error("Lỗi lưu tin:", error);

        showMessage(
            "formMessage",
            "Không thể kết nối máy chủ!",
            "danger"
        );

    } finally {
        submitButton.disabled = false;

        const isEditing = Boolean(
            document.getElementById("jobId").value
        );

        submitButton.innerHTML = isEditing
            ? '<i class="bi bi-save"></i> Lưu thay đổi'
            : '<i class="bi bi-send"></i> Đăng tin tuyển dụng';
    }
});


// ==========================================
// CHINH SUA TIN
// ==========================================
async function editJob(jobId) {
    try {
        const response = await fetch(JOB_API, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("Không tải được dữ liệu!");
        }

        const job = (result.jobs || []).find(item =>
            Number(item.jobid) === Number(jobId)
        );

        if (!job) {
            showMessage(
                "jobMessage",
                "Không tìm thấy tin tuyển dụng!",
                "danger"
            );
            return;
        }

        document.getElementById("jobId").value = job.jobid;
        document.getElementById("title").value = job.title || "";
        document.getElementById("companyName").value = job.companyname || "";
        document.getElementById("location").value = job.location || "";
        document.getElementById("salary").value = job.salary || "";
        document.getElementById("jobType").value = job.jobtype || "";
        document.getElementById("contactEmail").value = job.contactemail || "";
        document.getElementById("description").value = job.description || "";
        document.getElementById("requirements").value = job.requirements || "";

        document.getElementById("formTitle").textContent =
            "Chỉnh sửa tin tuyển dụng";

        document.getElementById("submitJobBtn").innerHTML =
            '<i class="bi bi-save"></i> Lưu thay đổi';

        document.getElementById("cancelEditBtn").style.display =
            "inline-block";

        document.getElementById("formMessage").innerHTML = "";

        document.getElementById("jobFormSection").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        console.error(error);

        showMessage(
            "jobMessage",
            "Không thể tải tin tuyển dụng!",
            "danger"
        );
    }
}


// ==========================================
// XOA TIN
// ==========================================
async function deleteJob(jobId) {
    if (!confirm("Bạn có chắc chắn muốn xóa tin tuyển dụng này?")) {
        return;
    }

    try {
        const response = await fetch(
            JOB_API + "?jobid=" + encodeURIComponent(jobId),
            {
                method: "DELETE",
                credentials: "include"
            }
        );

        const result = await response.json();

        if (response.ok && result.success) {
            showMessage(
                "jobMessage",
                result.message || "Đã xóa tin tuyển dụng!",
                "success"
            );

            await loadJobs();
            await loadApplications();

        } else {
            showMessage(
                "jobMessage",
                result.message || "Xóa tin thất bại!",
                "danger"
            );
        }

    } catch (error) {
        console.error("Lỗi xóa tin:", error);

        showMessage(
            "jobMessage",
            "Không thể kết nối máy chủ!",
            "danger"
        );
    }
}


// ==========================================
// HUY CHINH SUA
// ==========================================
function resetForm() {
    jobForm.reset();

    document.getElementById("jobId").value = "";

    document.getElementById("formTitle").textContent =
        "Đăng tin tuyển dụng mới";

    document.getElementById("submitJobBtn").innerHTML =
        '<i class="bi bi-send"></i> Đăng tin tuyển dụng';

    document.getElementById("cancelEditBtn").style.display = "none";

    document.getElementById("formMessage").innerHTML = "";
}


// ==========================================
// DANG XUAT
// ==========================================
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


// ==========================================
// QUAN LY UNG VIEN
// ==========================================

// Chuyen trang thai thanh tieng Viet
function getApplicationStatus(status) {
    const statuses = {
        Submitted: {
            text: "Đã nộp",
            color: "primary"
        },
        Reviewing: {
            text: "Đang xem xét",
            color: "warning"
        },
        Shortlisted: {
            text: "Tiềm năng",
            color: "info"
        },
        Rejected: {
            text: "Từ chối",
            color: "danger"
        },
        Hired: {
            text: "Đã tuyển",
            color: "success"
        }
    };

    return statuses[status] || {
        text: status || "Không xác định",
        color: "secondary"
    };
}


// Dinh dang ngay thang
function formatDate(value) {
    if (!value) return "Không rõ";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return escapeHTML(value);
    }

    return date.toLocaleString("vi-VN");
}


// Tao danh sach loc theo tin tuyen dung
function populateJobFilter(jobs) {
    const select = document.getElementById("applicationJobFilter");
    const previousValue = select.value;

    select.innerHTML = '<option value="">Tất cả tin tuyển dụng</option>';

    jobs.forEach(job => {
        const option = document.createElement("option");

        option.value = job.jobid;
        option.textContent = job.title || "Tin tuyển dụng #" + job.jobid;

        select.appendChild(option);
    });

    if ([...select.options].some(option => option.value === previousValue)) {
        select.value = previousValue;
    }
}


// Tai danh sach ho so ung tuyen
async function loadApplications() {
    applicationTableBody.innerHTML = `
        <tr>
            <td colspan="5" class="text-center py-4">
                <div class="spinner-border spinner-border-sm text-primary"></div>
                <span class="ms-2">Đang tải hồ sơ ứng tuyển...</span>
            </td>
        </tr>
    `;

    try {
        const response = await fetch(APPLICATION_API, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Không tải được hồ sơ ứng tuyển!");
        }

        currentApplications = result.data || [];

        renderApplications();

    } catch (error) {
        console.error("Lỗi tải hồ sơ ứng tuyển:", error);

        document.getElementById("applicationTotal").textContent = "0";

        applicationTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger py-4">
                    Không thể tải danh sách ứng viên.
                    <br>
                    <small>${escapeHTML(error.message)}</small>
                </td>
            </tr>
        `;
    }
}


// Hien thi danh sach ung vien
function renderApplications() {
    const jobFilter = document.getElementById("applicationJobFilter").value;
    const statusFilter = document.getElementById("applicationStatusFilter").value;

    let applications = currentApplications;

    if (jobFilter) {
        applications = applications.filter(application =>
            String(application.job_id) === String(jobFilter)
        );
    }

    if (statusFilter) {
        applications = applications.filter(application =>
            application.status === statusFilter
        );
    }

    document.getElementById("applicationTotal").textContent =
        applications.length;

    if (applications.length === 0) {
        applicationTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-5">
                    <i class="bi bi-people fs-2 d-block mb-2"></i>
                    Chưa có hồ sơ ứng tuyển phù hợp.
                </td>
            </tr>
        `;
        return;
    }

    applicationTableBody.innerHTML = applications.map(application => {
        const status = getApplicationStatus(application.status);

        return `
            <tr>
                <td>
                    <div class="d-flex align-items-center gap-2">
                        <div class="application-avatar">
                            <i class="bi bi-person-fill"></i>
                        </div>

                        <div>
                            <div class="fw-semibold">
                                ${escapeHTML(application.candidate_name)}
                            </div>

                            <small class="text-muted">
                                ${escapeHTML(application.candidate_email)}
                            </small>
                        </div>
                    </div>
                </td>

                <td>
                    <div class="fw-semibold">
                        ${escapeHTML(application.title)}
                    </div>

                    <small class="text-muted">
                        ${escapeHTML(application.companyname)}
                    </small>
                </td>

                <td>${formatDate(application.applied_at)}</td>

                <td>
                    <span class="badge text-bg-${status.color}">
                        ${escapeHTML(status.text)}
                    </span>
                </td>

                <td class="text-center">
                    <button type="button"
                        class="btn btn-sm btn-outline-primary"
                        onclick="viewApplication(${Number(application.application_id)})">
                        <i class="bi bi-eye"></i>
                        Chi tiết
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}


// Tai chi tiet mot ho so
async function viewApplication(applicationId) {
    const modalElement = document.getElementById("applicationDetailModal");
    const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

    document.getElementById("applicationDetailMessage").innerHTML = "";

    document.getElementById("detailCandidateName").textContent = "Đang tải...";
    document.getElementById("detailCandidateEmail").textContent = "";
    document.getElementById("detailJobTitle").textContent = "-";
    document.getElementById("detailCompanyName").textContent = "-";
    document.getElementById("detailLocation").textContent = "-";
    document.getElementById("detailSalary").textContent = "-";
    document.getElementById("detailCoverLetter").textContent = "Đang tải...";
    document.getElementById("detailResume").textContent = "Đang tải...";
    document.getElementById("detailApplicationId").value = applicationId;

    modal.show();

    try {
        const response = await fetch(
            APPLICATION_API + "/" + encodeURIComponent(applicationId),
            {
                method: "GET",
                credentials: "include",
                cache: "no-store"
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success || !result.data) {
            throw new Error(result.message || "Không tải được chi tiết hồ sơ!");
        }

        selectedApplication = result.data;

        const application = selectedApplication;

        document.getElementById("detailCandidateName").textContent =
            application.candidate_name || "Chưa cập nhật";

        document.getElementById("detailCandidateEmail").textContent =
            application.candidate_email || "Chưa có email";

        document.getElementById("detailJobTitle").textContent =
            application.title || "-";

        document.getElementById("detailCompanyName").textContent =
            application.companyname || "-";

        document.getElementById("detailLocation").textContent =
            application.location || "-";

        document.getElementById("detailSalary").textContent =
            application.salary || "-";

        document.getElementById("detailCoverLetter").textContent =
            application.cover_letter || "Ứng viên chưa có thư giới thiệu.";

        document.getElementById("detailApplicationStatus").value =
            application.status || "Submitted";

        renderResume(application);

    } catch (error) {
        console.error("Lỗi tải chi tiết hồ sơ:", error);

        showMessage(
            "applicationDetailMessage",
            error.message || "Không thể tải chi tiết hồ sơ!",
            "danger"
        );

        document.getElementById("detailCandidateName").textContent =
            "Không tải được dữ liệu";

        document.getElementById("detailCoverLetter").textContent = "-";
        document.getElementById("detailResume").textContent = "-";
    }
}


// Hien thi CV
function renderResume(application) {
    const container = document.getElementById("detailResume");

    container.innerHTML = "";

    if (!application.resume_file_url) {
        container.innerHTML = `
            <span class="text-muted">
                <i class="bi bi-file-earmark-x"></i>
                Ứng viên chưa đính kèm CV.
            </span>
        `;
        return;
    }

    let resumeUrl;

    try {
        resumeUrl = new URL(application.resume_file_url);

        if (!["http:", "https:"].includes(resumeUrl.protocol)) {
            throw new Error("Đường dẫn CV không hợp lệ");
        }

    } catch (error) {
        container.textContent = "Đường dẫn CV không hợp lệ.";
        return;
    }

    const link = document.createElement("a");

    link.href = resumeUrl.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "resume-link";

    link.innerHTML = `
        <i class="bi bi-file-earmark-pdf fs-5"></i>
        <span>${escapeHTML(application.resume_title || "Xem CV ứng viên")}</span>
        <i class="bi bi-box-arrow-up-right"></i>
    `;

    container.appendChild(link);
}


// Cap nhat trang thai ho so
document.getElementById("applicationStatusForm")
    .addEventListener("submit", async function (event) {

        event.preventDefault();

        const applicationId =
            document.getElementById("detailApplicationId").value;

        const newStatus =
            document.getElementById("detailApplicationStatus").value;

        const button =
            document.getElementById("updateApplicationStatusBtn");

        button.disabled = true;
        button.innerHTML =
            '<span class="spinner-border spinner-border-sm"></span> Đang lưu...';

        try {
            const formData = new URLSearchParams();

            formData.append("status", newStatus);

            const response = await fetch(
                APPLICATION_API + "/" + encodeURIComponent(applicationId),
                {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
                    },
                    body: formData.toString()
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Không thể cập nhật trạng thái!");
            }

            showMessage(
                "applicationDetailMessage",
                result.message || "Cập nhật trạng thái thành công!",
                "success"
            );

            await loadApplications();

            if (selectedApplication) {
                selectedApplication.status = newStatus;
            }

        } catch (error) {
            console.error("Lỗi cập nhật trạng thái:", error);

            showMessage(
                "applicationDetailMessage",
                error.message || "Không thể cập nhật trạng thái!",
                "danger"
            );

        } finally {
            button.disabled = false;
            button.innerHTML = '<i class="bi bi-save"></i> Lưu trạng thái';
        }
    });


// ==========================================
// KHOI TAO TRANG
// ==========================================
document.addEventListener("DOMContentLoaded", async function () {
    const isEmployer = await checkEmployer();

    if (!isEmployer) {
        return;
    }

    await loadJobs();
    await loadApplications();

    document.getElementById("logoutBtn")
        .addEventListener("click", logout);

    document.getElementById("refreshBtn")
        .addEventListener("click", loadJobs);

    document.getElementById("refreshApplicationsBtn")
        .addEventListener("click", loadApplications);

    document.getElementById("cancelEditBtn")
        .addEventListener("click", resetForm);

    document.getElementById("applicationJobFilter")
        .addEventListener("change", renderApplications);

    document.getElementById("applicationStatusFilter")
        .addEventListener("change", renderApplications);
});
