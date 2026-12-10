"use strict";

/* =========================================
   API CONFIGURATION
========================================= */

const API_BASE = "https://safejob-85eu.onrender.com";

const JOBS_API = API_BASE + "/api/jobs";
const SESSION_API = API_BASE + "/api/session";
const LOGOUT_API = API_BASE + "/logout";
const RESUMES_API = API_BASE + "/api/resumes";
const RESUME_UPLOAD_API = RESUMES_API + "/upload";
const APPLICATIONS_API = API_BASE + "/api/applications";

/* =========================================
   DOM ELEMENTS
========================================= */

const authGuest = document.getElementById("authGuest");
const authUser = document.getElementById("authUser");
const userName = document.getElementById("userName");
const logoutBtn = document.getElementById("logoutBtn");

const searchForm = document.getElementById("searchForm");
const keywordInput = document.getElementById("keyword");
const locationInput = document.getElementById("location");

const filterForm = document.getElementById("filterForm");
const filterJobType = document.getElementById("filterJobType");
const filterCategoryId = document.getElementById("filterCategoryId");
const filterMinSalary = document.getElementById("filterMinSalary");
const filterMaxSalary = document.getElementById("filterMaxSalary");

const resetSearchBtn = document.getElementById("resetSearchBtn");
const pageLimitSelect = document.getElementById("pageLimit");

const jobList = document.getElementById("jobList");
const jobMessage = document.getElementById("jobMessage");
const jobCount = document.getElementById("jobCount");
const pagination = document.getElementById("pagination");

const jobDetailModalElement =
    document.getElementById("jobDetailModal");

const jobDetailTitle =
    document.getElementById("jobDetailTitle");

const jobDetailContent =
    document.getElementById("jobDetailContent");

const openApplyBtn =
    document.getElementById("openApplyBtn");

const applyModalElement =
    document.getElementById("applyModal");

const applyForm =
    document.getElementById("applyForm");

const applyJobId =
    document.getElementById("applyJobId");

const applyJobTitle =
    document.getElementById("applyJobTitle");

const applyCompanyName =
    document.getElementById("applyCompanyName");

const resumeSelect =
    document.getElementById("resumeSelect");

const resumeLinkArea =
    document.getElementById("resumeLinkArea");

const resumeFile =
    document.getElementById("resumeFile");

const uploadResumeBtn =
    document.getElementById("uploadResumeBtn");

const uploadResumeMessage =
    document.getElementById("uploadResumeMessage");

const coverLetter =
    document.getElementById("coverLetter");

const applyMessage =
    document.getElementById("applyMessage");

const submitApplyBtn =
    document.getElementById("submitApplyBtn");

/* =========================================
   APPLICATION STATE
========================================= */

let currentUser = null;
let currentPage = 1;
let currentTotalPages = 0;
let currentTotalRecords = 0;
let currentJob = null;

let detailModal = null;
let applyModal = null;

/* =========================================
   HELPER FUNCTIONS
========================================= */

// Escape HTML để tránh chèn nội dung không an toàn vào giao diện.
function escapeHTML(value) {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Hiển thị thông báo danh sách việc làm.
function showJobMessage(message, type) {
    if (!jobMessage) {
        return;
    }

    jobMessage.className = "alert alert-" + type;
    jobMessage.textContent = message;
    jobMessage.classList.remove("d-none");
}

function hideJobMessage() {
    if (!jobMessage) {
        return;
    }

    jobMessage.classList.add("d-none");
    jobMessage.textContent = "";
}

// Hiển thị thông báo trong form ứng tuyển.
function showApplyMessage(message, type) {
    if (!applyMessage) {
        return;
    }

    applyMessage.className = "alert alert-" + type;
    applyMessage.textContent = message;
    applyMessage.classList.remove("d-none");
}

function hideApplyMessage() {
    if (!applyMessage) {
        return;
    }

    applyMessage.classList.add("d-none");
    applyMessage.textContent = "";
}

// Hiển thị thông báo tải CV.
function showUploadMessage(message, type) {
    if (!uploadResumeMessage) {
        return;
    }

    uploadResumeMessage.className =
        "mt-2 small text-" + type;

    uploadResumeMessage.textContent = message;
}

function hideUploadMessage() {
    if (!uploadResumeMessage) {
        return;
    }

    uploadResumeMessage.className = "mt-2 small";
    uploadResumeMessage.textContent = "";
}

// Định dạng tiền lương.
function formatSalary(job) {
    const salaryMin = job.salary_min;
    const salaryMax = job.salary_max;

    if (salaryMin !== null && salaryMin !== undefined &&
        salaryMax !== null && salaryMax !== undefined) {

        return formatMoney(salaryMin) + " - " + formatMoney(salaryMax);
    }

    if (job.salary) {
        return job.salary;
    }

    if (salaryMin !== null && salaryMin !== undefined) {
        return "Từ " + formatMoney(salaryMin);
    }

    if (salaryMax !== null && salaryMax !== undefined) {
        return "Đến " + formatMoney(salaryMax);
    }

    return "Thỏa thuận";
}

function formatMoney(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return String(value);
    }

    return number.toLocaleString("vi-VN") + " VNĐ";
}

// Định dạng ngày.
function formatDate(value) {
    if (!value) {
        return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleDateString("vi-VN");
}

// Trạng thái loading.
function showJobLoading() {
    jobList.innerHTML = `
        <div class="col-12">
            <div class="loading-box">
                <div class="spinner-border text-primary" role="status"></div>
                <p>Đang tải danh sách việc làm...</p>
            </div>
        </div>
    `;
}

// Lấy nội dung thông báo lỗi từ response.
async function getResponseMessage(response) {
    try {
        const result = await response.json();

        if (result && result.message) {
            return result.message;
        }
    } catch (error) {
        // Không có JSON hợp lệ.
    }

    return "Đã xảy ra lỗi. Vui lòng thử lại.";
}

/* =========================================
   SESSION
========================================= */

async function checkSession() {
    try {
        const response = await fetch(SESSION_API, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            currentUser = null;
            updateAuthUI();
            return;
        }

        const result = await response.json();

        if (result.loggedIn === true && result.user) {
            currentUser = result.user;
        } else {
            currentUser = null;
        }

        updateAuthUI();

    } catch (error) {
        console.error("Không thể kiểm tra phiên đăng nhập:", error);

        currentUser = null;
        updateAuthUI();
    }
}

function updateAuthUI() {
    if (currentUser) {
        authGuest.classList.add("d-none");
        authUser.classList.remove("d-none");

        userName.textContent =
            currentUser.fullName || "Tài khoản";

    } else {
        authGuest.classList.remove("d-none");
        authUser.classList.add("d-none");

        userName.textContent = "Tài khoản";
    }
}

/* =========================================
   LOGOUT
========================================= */

async function logout() {
    if (!confirm("Bạn có chắc chắn muốn đăng xuất?")) {
        return;
    }

    try {
        const response = await fetch(LOGOUT_API, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Không thể đăng xuất.");
        }

        currentUser = null;
        updateAuthUI();

        alert("Đăng xuất thành công.");

        window.location.reload();

    } catch (error) {
        console.error("Lỗi đăng xuất:", error);
        alert("Không thể đăng xuất. Vui lòng thử lại.");
    }
}

/* =========================================
   BUILD JOB API URL
========================================= */

function buildJobsURL() {
    const params = new URLSearchParams();

    const keyword = keywordInput.value.trim();
    const location = locationInput.value.trim();

    const jobType = filterJobType.value;
    const categoryId = filterCategoryId.value.trim();

    const minSalary = filterMinSalary.value.trim();
    const maxSalary = filterMaxSalary.value.trim();

    const limit = Number(pageLimitSelect.value) || 10;

    if (keyword) {
        params.append("keyword", keyword);
    }

    if (location) {
        params.append("location", location);
    }

    if (jobType) {
        params.append("jobType", jobType);
    }

    if (categoryId) {
        params.append("categoryId", categoryId);
    }

    if (minSalary !== "") {
        params.append("minSalary", minSalary);
    }

    if (maxSalary !== "") {
        params.append("maxSalary", maxSalary);
    }

    params.append("page", currentPage);
    params.append("limit", limit);

    return JOBS_API + "?" + params.toString();
}

/* =========================================
   LOAD JOBS
========================================= */

async function loadJobs() {
    hideJobMessage();
    showJobLoading();

    if (jobCount) {
        jobCount.textContent = "Đang tải việc làm...";
    }

    try {
        const url = buildJobsURL();

        const response = await fetch(url, {
            method: "GET"
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Không thể tải danh sách việc làm."
            );
        }

        const jobs = Array.isArray(result.data)
            ? result.data
            : [];

        const pageInfo = result.pagination || {};

        currentPage = Number(pageInfo.page) || currentPage;
        currentTotalPages = Number(pageInfo.totalPages) || 0;
        currentTotalRecords = Number(pageInfo.totalRecords) || 0;

        renderJobs(jobs);
        renderPagination();

        if (jobCount) {
            jobCount.textContent =
                "Tìm thấy " + currentTotalRecords + " việc làm";
        }

    } catch (error) {
        console.error("Lỗi tải việc làm:", error);

        jobList.innerHTML = `
            <div class="col-12">
                <div class="empty-state">
                    <i class="bi bi-exclamation-circle"></i>
                    <h3>Không thể tải việc làm</h3>
                    <p>${escapeHTML(error.message)}</p>
                </div>
            </div>
        `;

        if (jobCount) {
            jobCount.textContent = "Không thể tải dữ liệu";
        }

        pagination.innerHTML = "";

        showJobMessage(
            "Không thể kết nối đến máy chủ. Nếu backend đang ở chế độ ngủ, hãy chờ máy chủ khởi động rồi thử lại.",
            "warning"
        );
    }
}

/* =========================================
   RENDER JOB LIST
========================================= */

function renderJobs(jobs) {
    if (!jobs || jobs.length === 0) {
        jobList.innerHTML = `
            <div class="col-12">
                <div class="empty-state">
                    <i class="bi bi-search"></i>
                    <h3>Không tìm thấy việc làm phù hợp</h3>
                    <p>Hãy thử thay đổi từ khóa hoặc điều kiện tìm kiếm.</p>
                </div>
            </div>
        `;

        return;
    }

    let html = "";

    jobs.forEach(function (job) {
        const jobId = Number(job.jobid);

        const title = escapeHTML(job.title);
        const company = escapeHTML(job.companyname);
        const location = escapeHTML(job.location || "Chưa cập nhật");
        const jobType = escapeHTML(job.jobtype || "Chưa cập nhật");
        const category = escapeHTML(job.category_name || "");

        const description = escapeHTML(
            job.description || "Nhà tuyển dụng chưa cung cấp mô tả."
        );

        const salary = escapeHTML(formatSalary(job));

        html += `
            <div class="col-lg-4 col-md-6">
                <article class="job-card">

                    <div class="job-card-top">
                        <div class="job-company-logo">
                            <i class="bi bi-building"></i>
                        </div>

                        <span class="job-verified">
                            <i class="bi bi-patch-check-fill"></i>
                            Đã kiểm duyệt
                        </span>
                    </div>

                    <h3 class="job-card-title">${title}</h3>

                    <div class="job-card-company">
                        <i class="bi bi-building"></i>
                        ${company}
                    </div>

                    <div class="job-card-info">
                        <span class="job-info-item">
                            <i class="bi bi-geo-alt"></i>
                            ${location}
                        </span>

                        <span class="job-info-item">
                            <i class="bi bi-briefcase"></i>
                            ${jobType}
                        </span>

                        ${category ? `
                            <span class="job-info-item">
                                <i class="bi bi-grid"></i>
                                ${category}
                            </span>
                        ` : ""}
                    </div>

                    <p class="job-card-description">
                        ${description}
                    </p>

                    <div class="job-card-bottom">
                        <span class="job-card-salary">
                            <i class="bi bi-cash-stack"></i>
                            ${salary}
                        </span>

                        <span class="job-card-type">
                            ${jobType}
                        </span>
                    </div>

                    <button type="button"
                            class="job-detail-button"
                            data-job-id="${jobId}">
                        Xem chi tiết
                        <i class="bi bi-arrow-right"></i>
                    </button>

                </article>
            </div>
        `;
    });

    jobList.innerHTML = html;
}

/* =========================================
   PAGINATION
========================================= */

function renderPagination() {
    if (!pagination) {
        return;
    }

    pagination.innerHTML = "";

    if (currentTotalPages <= 1) {
        return;
    }

    let html = "";

    html += `
        <li class="page-item ${currentPage <= 1 ? "disabled" : ""}">
            <button class="page-link"
                    type="button"
                    data-page="${currentPage - 1}"
                    aria-label="Trang trước">
                <i class="bi bi-chevron-left"></i>
            </button>
        </li>
    `;

    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(currentTotalPages, currentPage + 2);

    if (currentPage <= 3) {
        endPage = Math.min(5, currentTotalPages);
    }

    if (currentPage >= currentTotalPages - 2) {
        startPage = Math.max(1, currentTotalPages - 4);
    }

    for (let page = startPage; page <= endPage; page++) {
        html += `
            <li class="page-item ${page === currentPage ? "active" : ""}">
                <button class="page-link"
                        type="button"
                        data-page="${page}">
                    ${page}
                </button>
            </li>
        `;
    }

    html += `
        <li class="page-item ${currentPage >= currentTotalPages ? "disabled" : ""}">
            <button class="page-link"
                    type="button"
                    data-page="${currentPage + 1}"
                    aria-label="Trang sau">
                <i class="bi bi-chevron-right"></i>
            </button>
        </li>
    `;

    pagination.innerHTML = html;
}

/* =========================================
   SEARCH AND FILTER
========================================= */

function validateFilters() {
    const categoryId = filterCategoryId.value.trim();
    const minSalary = filterMinSalary.value.trim();
    const maxSalary = filterMaxSalary.value.trim();

    if (categoryId !== "" &&
        (!Number.isInteger(Number(categoryId)) || Number(categoryId) < 1)) {

        alert("Mã danh mục phải là số nguyên lớn hơn 0.");
        filterCategoryId.focus();
        return false;
    }

    if (minSalary !== "" &&
        (!Number.isFinite(Number(minSalary)) || Number(minSalary) < 0)) {

        alert("Lương tối thiểu không được âm.");
        filterMinSalary.focus();
        return false;
    }

    if (maxSalary !== "" &&
        (!Number.isFinite(Number(maxSalary)) || Number(maxSalary) < 0)) {

        alert("Lương tối đa không được âm.");
        filterMaxSalary.focus();
        return false;
    }

    if (minSalary !== "" && maxSalary !== "" &&
        Number(minSalary) > Number(maxSalary)) {

        alert("Lương tối thiểu không được lớn hơn lương tối đa.");
        filterMinSalary.focus();
        return false;
    }

    return true;
}

function handleSearch(event) {
    event.preventDefault();

    currentPage = 1;
    loadJobs();

    document.getElementById("jobs").scrollIntoView({
        behavior: "smooth"
    });
}

function handleFilter(event) {
    event.preventDefault();

    if (!validateFilters()) {
        return;
    }

    currentPage = 1;
    loadJobs();
}

function resetFilters() {
    searchForm.reset();
    filterForm.reset();

    currentPage = 1;

    loadJobs();
}

/* =========================================
   JOB DETAIL
========================================= */

async function openJobDetail(jobId) {
    if (!jobId || !Number.isInteger(Number(jobId))) {
        alert("Mã công việc không hợp lệ.");
        return;
    }

    currentJob = null;

    openApplyBtn.disabled = true;

    jobDetailTitle.textContent = "Đang tải thông tin...";

    jobDetailContent.innerHTML = `
        <div class="loading-box">
            <div class="spinner-border text-primary" role="status"></div>
            <p>Đang tải thông tin công việc...</p>
        </div>
    `;

    detailModal.show();

    try {
        const response = await fetch(
            JOBS_API + "/" + encodeURIComponent(jobId),
            {
                method: "GET"
            }
        );

        const result = await response.json();

        if (!response.ok || result.success !== true || !result.data) {
            throw new Error(
                result.message || "Không tìm thấy công việc."
            );
        }

        currentJob = result.data;

        renderJobDetail(currentJob);

        openApplyBtn.disabled = false;

    } catch (error) {
        console.error("Lỗi xem chi tiết:", error);

        jobDetailTitle.textContent = "Không thể tải thông tin";

        jobDetailContent.innerHTML = `
            <div class="empty-state">
                <i class="bi bi-exclamation-circle"></i>
                <h3>Không thể tải chi tiết công việc</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}

function renderJobDetail(job) {
    jobDetailTitle.textContent = job.title || "Chi tiết việc làm";

    const company = escapeHTML(job.companyname);
    const location = escapeHTML(job.location || "Chưa cập nhật");
    const jobType = escapeHTML(job.jobtype || "Chưa cập nhật");
    const salary = escapeHTML(formatSalary(job));
    const category = escapeHTML(job.category_name || "Chưa phân loại");
    const description = escapeHTML(
        job.description || "Chưa có mô tả công việc."
    );
    const requirements = escapeHTML(
        job.requirements || "Chưa cập nhật yêu cầu."
    );
    const contactEmail = escapeHTML(job.contactemail || "");
    const createdAt = escapeHTML(formatDate(job.createdat));

    jobDetailContent.innerHTML = `
        <div class="detail-company">
            <i class="bi bi-building"></i>
            ${company}
        </div>

        <div class="detail-meta">
            <span>
                <i class="bi bi-geo-alt"></i>
                ${location}
            </span>

            <span>
                <i class="bi bi-briefcase"></i>
                ${jobType}
            </span>

            <span>
                <i class="bi bi-cash-stack"></i>
                ${salary}
            </span>

            <span>
                <i class="bi bi-grid"></i>
                ${category}
            </span>
        </div>

        <div class="detail-section">
            <h6><i class="bi bi-file-text"></i> Mô tả công việc</h6>
            <p>${description}</p>
        </div>

        <div class="detail-section">
            <h6><i class="bi bi-list-check"></i> Yêu cầu công việc</h6>
            <p>${requirements}</p>
        </div>

        ${contactEmail ? `
            <div class="detail-section">
                <h6><i class="bi bi-envelope"></i> Email liên hệ</h6>
                <p>${contactEmail}</p>
            </div>
        ` : ""}

        ${createdAt ? `
            <div class="detail-section">
                <h6><i class="bi bi-calendar3"></i> Ngày đăng</h6>
                <p>${createdAt}</p>
            </div>
        ` : ""}
    `;
}

/* =========================================
   LOAD RESUMES
========================================= */

async function loadResumes(selectedResumeId) {
    resumeSelect.innerHTML = `
        <option value="">Không đính kèm CV</option>
    `;

    resumeLinkArea.innerHTML = "";

    if (!currentUser || currentUser.role !== "candidate") {
        return;
    }

    try {
        const response = await fetch(RESUMES_API, {
            method: "GET",
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Không thể tải danh sách CV."
            );
        }

        const resumes = Array.isArray(result.data)
            ? result.data
            : [];

        if (resumes.length === 0) {
            resumeSelect.innerHTML = `
                <option value="">Bạn chưa có CV nào</option>
            `;

            resumeLinkArea.textContent =
                "Bạn có thể tiếp tục ứng tuyển mà không đính kèm CV.";

            return;
        }

        resumes.forEach(function (resume) {
            const option = document.createElement("option");

            option.value = resume.resume_id;

            option.textContent =
                resume.title +
                (resume.is_default ? " (Mặc định)" : "");

            option.dataset.fileUrl = resume.file_url || "";

            resumeSelect.appendChild(option);
        });

        if (selectedResumeId) {
            resumeSelect.value = String(selectedResumeId);
        } else {
            const defaultResume = resumes.find(function (resume) {
                return resume.is_default === true;
            });

            if (defaultResume) {
                resumeSelect.value = String(defaultResume.resume_id);
            }
        }

        updateResumeLink();

    } catch (error) {
        console.error("Lỗi tải CV:", error);

        resumeSelect.innerHTML = `
            <option value="">Không thể tải danh sách CV</option>
        `;

        resumeLinkArea.textContent =
            "Không thể tải danh sách CV. Bạn vẫn có thể ứng tuyển không kèm CV.";
    }
}

function updateResumeLink() {
    const selectedOption =
        resumeSelect.options[resumeSelect.selectedIndex];

    if (!selectedOption || !selectedOption.dataset.fileUrl) {
        resumeLinkArea.innerHTML = "";
        return;
    }

    const fileUrl = selectedOption.dataset.fileUrl;

    try {
        const parsedUrl = new URL(fileUrl);

        if (parsedUrl.protocol !== "http:" &&
            parsedUrl.protocol !== "https:") {
            resumeLinkArea.textContent = "";
            return;
        }

        const link = document.createElement("a");

        link.href = parsedUrl.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Xem CV đã chọn";

        resumeLinkArea.innerHTML = "";
        resumeLinkArea.appendChild(link);

    } catch (error) {
        resumeLinkArea.innerHTML = "";
    }
}

/* =========================================
   UPLOAD RESUME
========================================= */

async function uploadResume() {

    if (!currentUser || currentUser.role !== "candidate") {
        showUploadMessage(
            "Vui lòng đăng nhập bằng tài khoản ứng viên.",
            "danger"
        );
        return;
    }

    const file = resumeFile.files[0];

    if (!file) {
        showUploadMessage(
            "Vui lòng chọn một file CV trước khi tải lên.",
            "warning"
        );
        return;
    }

    // Giới hạn dung lượng 5 MB.
    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
        showUploadMessage(
            "File CV không được vượt quá 5 MB.",
            "danger"
        );
        resumeFile.value = "";
        return;
    }

    // Kiểm tra định dạng file.
    const allowedExtensions = [
        "pdf",
        "docx",
        "jpg",
        "jpeg",
        "png"
    ];

    const fileName = file.name;
    const extension = fileName.split(".").pop().toLowerCase();

    if (!allowedExtensions.includes(extension)) {
        showUploadMessage(
            "Định dạng không hợp lệ. Chỉ hỗ trợ PDF, DOCX, JPG và PNG.",
            "danger"
        );
        resumeFile.value = "";
        return;
    }

    // Kiểm tra loại MIME nếu trình duyệt cung cấp.
    const allowedMimeTypes = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/jpeg",
        "image/png"
    ];

    if (file.type && !allowedMimeTypes.includes(file.type)) {
        showUploadMessage(
            "Loại file không hợp lệ. Vui lòng chọn PDF, DOCX, JPG hoặc PNG.",
            "danger"
        );
        resumeFile.value = "";
        return;
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("title", fileName);

    uploadResumeBtn.disabled = true;

    uploadResumeBtn.innerHTML = `
        <span class="spinner-border spinner-border-sm"></span>
        Đang tải CV lên...
    `;

    hideUploadMessage();

    try {
        const response = await fetch(RESUME_UPLOAD_API, {
            method: "POST",
            credentials: "include",
            body: formData
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Không thể tải CV lên."
            );
        }

        // Lấy ID CV mới từ backend nếu có.
        const newResumeId =
            result.data && result.data.resume_id
                ? result.data.resume_id
                : null;

        // Xóa file đã chọn.
        resumeFile.value = "";

        // Tải lại danh sách CV và tự chọn CV mới.
        await loadResumes(newResumeId);

        showUploadMessage(
            result.message || "Tải CV lên thành công!",
            "success"
        );

    } catch (error) {
        console.error("Lỗi tải CV:", error);

        showUploadMessage(
            error.message || "Không thể tải CV lên. Vui lòng thử lại.",
            "danger"
        );

    } finally {
        uploadResumeBtn.disabled = false;

        uploadResumeBtn.innerHTML = `
            <i class="bi bi-cloud-arrow-up"></i>
            Tải CV lên
        `;
    }
}

/* =========================================
   OPEN APPLY MODAL
========================================= */

async function openApplyModal() {
    if (!currentJob) {
        return;
    }

    if (!currentUser) {
        alert("Vui lòng đăng nhập để ứng tuyển.");

        window.location.href = "login.html";
        return;
    }

    if (currentUser.role !== "candidate") {
        alert("Chỉ tài khoản ứng viên mới có quyền ứng tuyển.");
        return;
    }

    applyJobId.value = currentJob.jobid;
    applyJobTitle.textContent = currentJob.title || "";
    applyCompanyName.textContent = currentJob.companyname || "";

    coverLetter.value = "";

    if (resumeFile) {
        resumeFile.value = "";
    }

    hideApplyMessage();
    hideUploadMessage();

    detailModal.hide();

    await loadResumes();

    applyModal.show();
}

/* =========================================
   SUBMIT APPLICATION
========================================= */

async function submitApplication(event) {
    event.preventDefault();

    if (!currentUser || currentUser.role !== "candidate") {
        alert("Vui lòng đăng nhập bằng tài khoản ứng viên.");
        window.location.href = "login.html";
        return;
    }

    const jobId = applyJobId.value;
    const resumeId = resumeSelect.value;
    const message = coverLetter.value.trim();

    if (!jobId) {
        showApplyMessage(
            "Không xác định được công việc cần ứng tuyển.",
            "danger"
        );
        return;
    }

    const formData = new URLSearchParams();

    formData.append("jobId", jobId);

    if (resumeId) {
        formData.append("resumeId", resumeId);
    }

    if (message) {
        formData.append("coverLetter", message);
    }

    submitApplyBtn.disabled = true;

    submitApplyBtn.innerHTML = `
        <span class="spinner-border spinner-border-sm"></span>
        Đang gửi...
    `;

    hideApplyMessage();

    try {
        const response = await fetch(APPLICATIONS_API, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
            },
            body: formData.toString()
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Không thể gửi hồ sơ ứng tuyển."
            );
        }

        showApplyMessage(
            result.message || "Ứng tuyển thành công!",
            "success"
        );

        applyForm.reset();

        setTimeout(function () {
            applyModal.hide();
        }, 1500);

    } catch (error) {
        console.error("Lỗi ứng tuyển:", error);

        showApplyMessage(error.message, "danger");

    } finally {
        submitApplyBtn.disabled = false;

        submitApplyBtn.innerHTML = `
            Gửi ứng tuyển <i class="bi bi-send"></i>
        `;
    }
}

/* =========================================
   EVENT LISTENERS
========================================= */

searchForm.addEventListener("submit", handleSearch);

filterForm.addEventListener("submit", handleFilter);

resetSearchBtn.addEventListener("click", resetFilters);

pageLimitSelect.addEventListener("change", function () {
    currentPage = 1;
    loadJobs();
});

pagination.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-page]");

    if (!button) {
        return;
    }

    const nextPage = Number(button.dataset.page);

    if (!Number.isInteger(nextPage) ||
        nextPage < 1 ||
        nextPage > currentTotalPages ||
        nextPage === currentPage) {
        return;
    }

    currentPage = nextPage;

    loadJobs();

    document.getElementById("jobs").scrollIntoView({
        behavior: "smooth"
    });
});

jobList.addEventListener("click", function (event) {
    const button = event.target.closest("[data-job-id]");

    if (!button) {
        return;
    }

    const jobId = Number(button.dataset.jobId);

    openJobDetail(jobId);
});

openApplyBtn.addEventListener("click", openApplyModal);

applyForm.addEventListener("submit", submitApplication);

resumeSelect.addEventListener("change", updateResumeLink);

uploadResumeBtn.addEventListener("click", uploadResume);

logoutBtn.addEventListener("click", logout);

/* =========================================
   INITIALIZE
========================================= */

document.addEventListener("DOMContentLoaded", async function () {
    detailModal = new bootstrap.Modal(jobDetailModalElement);
    applyModal = new bootstrap.Modal(applyModalElement);

    await checkSession();

    await loadJobs();
});
