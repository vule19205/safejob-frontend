
"use strict";

/* =========================================
   SAFEJOB - FRONTEND CONFIGURATION
========================================= */

const API_BASE = "https://safejob-85eu.onrender.com";

const JOBS_API = `${API_BASE}/api/jobs`;
const SESSION_API = `${API_BASE}/api/session`;
const LOGOUT_API = `${API_BASE}/logout`;
const RESUMES_API = `${API_BASE}/api/resumes`;
const APPLICATIONS_API = `${API_BASE}/api/applications`;

/* =========================================
   DOM ELEMENTS
========================================= */

const searchForm = document.getElementById("searchForm");
const keywordInput = document.getElementById("keyword");
const locationInput = document.getElementById("location");

const jobList = document.getElementById("jobList");
const jobMessage = document.getElementById("jobMessage");
const resetSearchBtn = document.getElementById("resetSearchBtn");

const authGuest = document.getElementById("authGuest");
const authUser = document.getElementById("authUser");
const userNameElement = document.getElementById("userName");
const logoutBtn = document.getElementById("logoutBtn");
const employerLink = document.getElementById("employerLink");
const adminLink = document.getElementById("adminLink");

const jobDetailModalElement = document.getElementById("jobDetailModal");
const jobDetailTitle = document.getElementById("jobDetailTitle");
const jobDetailContent = document.getElementById("jobDetailContent");
const openApplyBtn = document.getElementById("openApplyBtn");

const applyModalElement = document.getElementById("applyModal");
const applyForm = document.getElementById("applyForm");
const applyJobTitle = document.getElementById("applyJobTitle");
const applyCompanyName = document.getElementById("applyCompanyName");
const applyMessage = document.getElementById("applyMessage");
const resumeSelect = document.getElementById("resumeSelect");
const resumeLinkArea = document.getElementById("resumeLinkArea");
const coverLetterInput = document.getElementById("coverLetter");
const submitApplyBtn = document.getElementById("submitApplyBtn");

/* =========================================
   APPLICATION STATE
========================================= */

let currentUser = null;
let allJobs = [];
let selectedJob = null;

let jobDetailModal = null;
let applyModal = null;

/* =========================================
   COMMON FUNCTIONS
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];
    });
}

function getResponseData(result) {
    if (result && typeof result === "object" && "data" in result) {
        return result.data;
    }

    return result;
}

function getJobId(job) {
    return job?.jobid ?? job?.jobId ?? job?.id ?? "";
}

function getJobTitle(job) {
    return job?.title ?? job?.jobtitle ?? "Chưa có tiêu đề";
}

function getCompanyName(job) {
    return job?.companyname ?? job?.companyName ?? job?.company ?? "Chưa cập nhật công ty";
}

function getJobLocation(job) {
    return job?.location ?? "Chưa cập nhật";
}

function getJobSalary(job) {
    return job?.salary ?? "Thỏa thuận";
}

function getJobType(job) {
    return job?.jobtype ?? job?.jobType ?? "Toàn thời gian";
}

function showJobMessage(message, type = "info") {
    if (!jobMessage) return;

    jobMessage.textContent = message;
    jobMessage.className = "job-message";

    if (type === "error") {
        jobMessage.classList.add("error");
    }

    if (type === "success") {
        jobMessage.classList.add("success");
    }

    jobMessage.classList.remove("d-none");
}

function hideJobMessage() {
    if (!jobMessage) return;

    jobMessage.textContent = "";
    jobMessage.className = "job-message d-none";
}

function showApplyMessage(message, type = "info") {
    if (!applyMessage) return;

    applyMessage.textContent = message;
    applyMessage.className = "job-message";

    if (type === "error") {
        applyMessage.classList.add("error");
    }

    if (type === "success") {
        applyMessage.classList.add("success");
    }

    applyMessage.classList.remove("d-none");
}

function hideApplyMessage() {
    if (!applyMessage) return;

    applyMessage.textContent = "";
    applyMessage.className = "job-message d-none";
}

async function fetchJSON(url, options = {}) {
    const response = await fetch(url, {
        credentials: "include",
        ...options
    });

    const text = await response.text();

    let result = {};

    if (text) {
        try {
            result = JSON.parse(text);
        } catch {
            throw new Error("Máy chủ trả về dữ liệu không hợp lệ.");
        }
    }

    if (!response.ok) {
        throw new Error(
            result.message ||
            result.error ||
            `Yêu cầu thất bại (${response.status}).`
        );
    }

    if (result && result.success === false) {
        throw new Error(result.message || "Không thể thực hiện yêu cầu.");
    }

    return result;
}

/* =========================================
   SESSION / LOGIN STATE
========================================= */

async function loadSession() {
    try {
        const result = await fetchJSON(SESSION_API);
        const data = getResponseData(result);

        if (data && data.loggedIn) {
            currentUser = data;
            showLoggedInState(data);
        } else {
            currentUser = null;
            showGuestState();
        }
    } catch (error) {
        console.error("Session error:", error);
        currentUser = null;
        showGuestState();
    }
}

function showLoggedInState(user) {
    authGuest?.classList.add("d-none");
    authUser?.classList.remove("d-none");

    if (userNameElement) {
        userNameElement.textContent =
            user.fullName ||
            user.fullname ||
            user.name ||
            "bạn";
    }

    const role = String(user.role || "").toLowerCase();

    employerLink?.classList.toggle("d-none", role !== "employer");
    adminLink?.classList.toggle("d-none", role !== "admin");
}

function showGuestState() {
    authGuest?.classList.remove("d-none");
    authUser?.classList.add("d-none");

    employerLink?.classList.add("d-none");
    adminLink?.classList.add("d-none");
}

async function logout() {
    if (!confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
        return;
    }

    try {
        await fetch(LOGOUT_API, {
            method: "POST",
            credentials: "include"
        });
    } catch (error) {
        console.error("Logout error:", error);
    }

    currentUser = null;
    window.location.href = "index.html";
}

/* =========================================
   LOAD JOBS
========================================= */

async function loadJobs() {
    hideJobMessage();

    jobList.innerHTML = `
        <div class="col-12">
            <div class="loading-box">
                <div class="spinner-border text-primary" role="status"></div>
                <p>Đang tải danh sách việc làm...</p>
            </div>
        </div>
    `;

    try {
        const result = await fetchJSON(JOBS_API);
        const data = getResponseData(result);

        allJobs = Array.isArray(data) ? data : [];

        renderJobs(allJobs);
    } catch (error) {
        console.error("Load jobs error:", error);

        jobList.innerHTML = `
            <div class="col-12">
                <div class="empty-box">
                    <i class="bi bi-exclamation-circle"></i>
                    <strong>Không thể tải danh sách việc làm</strong>
                    <p>${escapeHTML(error.message)}</p>
                    <button type="button" class="btn btn-primary-custom" onclick="loadJobs()">
                        Thử tải lại
                    </button>
                </div>
            </div>
        `;
    }
}

/* =========================================
   RENDER JOB CARDS
========================================= */

function renderJobs(jobs) {
    if (!Array.isArray(jobs) || jobs.length === 0) {
        jobList.innerHTML = `
            <div class="col-12">
                <div class="empty-box">
                    <i class="bi bi-briefcase"></i>
                    <strong>Chưa tìm thấy việc làm phù hợp</strong>
                    <p>Bạn hãy thử thay đổi từ khóa hoặc địa điểm tìm kiếm.</p>
                </div>
            </div>
        `;

        return;
    }

    jobList.innerHTML = jobs.map(function (job) {
        const id = escapeHTML(getJobId(job));
        const title = escapeHTML(getJobTitle(job));
        const company = escapeHTML(getCompanyName(job));
        const location = escapeHTML(getJobLocation(job));
        const salary = escapeHTML(getJobSalary(job));
        const type = escapeHTML(getJobType(job));
        const description = escapeHTML(job.description || "Nhà tuyển dụng chưa cập nhật mô tả công việc.");

        return `
            <div class="col-md-6 col-lg-4">
                <article class="job-card">
                    <div class="job-card-top">
                        <div class="job-company-logo">
                            <i class="bi bi-building"></i>
                        </div>
                        <span class="job-type">${type}</span>
                    </div>

                    <h3 class="job-card-title">${title}</h3>
                    <div class="job-company">${company}</div>

                    <div class="job-card-info">
                        <span><i class="bi bi-geo-alt"></i>${location}</span>
                        <span><i class="bi bi-briefcase"></i>${type}</span>
                    </div>

                    <p class="job-card-description">${description}</p>

                    <div class="job-card-bottom">
                        <span class="job-card-salary">${salary}</span>
                        <button type="button"
                                class="job-detail-button"
                                data-job-id="${id}">
                            Xem chi tiết <i class="bi bi-arrow-right"></i>
                        </button>
                    </div>
                </article>
            </div>
        `;
    }).join("");
}

/* =========================================
   SEARCH JOBS
========================================= */

function searchJobs() {
    const keyword = (keywordInput?.value || "").trim().toLowerCase();
    const location = (locationInput?.value || "").trim().toLowerCase();

    const filteredJobs = allJobs.filter(function (job) {
        const title = getJobTitle(job).toLowerCase();
        const company = getCompanyName(job).toLowerCase();
        const jobLocation = getJobLocation(job).toLowerCase();

        const matchesKeyword =
            !keyword ||
            title.includes(keyword) ||
            company.includes(keyword);

        const matchesLocation =
            !location ||
            jobLocation.includes(location);

        return matchesKeyword && matchesLocation;
    });

    renderJobs(filteredJobs);

    if (filteredJobs.length > 0) {
        showJobMessage(`Tìm thấy ${filteredJobs.length} công việc phù hợp.`, "success");
    } else {
        showJobMessage("Không tìm thấy công việc phù hợp với thông tin tìm kiếm.", "info");
    }
}

function resetSearch() {
    if (keywordInput) keywordInput.value = "";
    if (locationInput) locationInput.value = "";

    hideJobMessage();
    renderJobs(allJobs);
}

/* =========================================
   JOB DETAIL
========================================= */

async function openJobDetail(jobId) {
    selectedJob = allJobs.find(function (job) {
        return String(getJobId(job)) === String(jobId);
    }) || null;

    if (!selectedJob) {
        alert("Không tìm thấy công việc này.");
        return;
    }

    jobDetailTitle.textContent = getJobTitle(selectedJob);

    jobDetailContent.innerHTML = `
        <div class="loading-box">
            <div class="spinner-border text-primary" role="status"></div>
            <p>Đang tải thông tin công việc...</p>
        </div>
    `;

    openApplyBtn.disabled = true;

    jobDetailModal.show();

    try {
        const result = await fetchJSON(`${JOBS_API}/${encodeURIComponent(jobId)}`);
        const data = getResponseData(result);

        const detail = data && !Array.isArray(data) ? data : selectedJob;

        selectedJob = detail;
        renderJobDetail(detail);

        openApplyBtn.disabled = false;
    } catch (error) {
        console.error("Job detail error:", error);

        // Nếu API chi tiết chưa phản hồi, vẫn hiển thị thông tin có trong danh sách.
        renderJobDetail(selectedJob);
        openApplyBtn.disabled = false;
    }
}

function renderJobDetail(job) {
    const title = escapeHTML(getJobTitle(job));
    const company = escapeHTML(getCompanyName(job));
    const location = escapeHTML(getJobLocation(job));
    const salary = escapeHTML(getJobSalary(job));
    const type = escapeHTML(getJobType(job));
    const description = escapeHTML(job.description || "Chưa cập nhật.");
    const requirements = escapeHTML(job.requirements || "Chưa cập nhật.");
    const contactEmail = escapeHTML(job.contactemail || job.contactEmail || "Chưa cập nhật.");

    jobDetailTitle.textContent = getJobTitle(job);

    jobDetailContent.innerHTML = `
        <div class="job-detail-summary">
            <h4 class="mb-2">${title}</h4>
            <p class="text-secondary mb-3">${company}</p>
        </div>

        <div class="safejob-detail-row">
            <div class="safejob-detail-label">Địa điểm</div>
            <div class="safejob-detail-value">${location}</div>
        </div>

        <div class="safejob-detail-row">
            <div class="safejob-detail-label">Mức lương</div>
            <div class="safejob-detail-value">${salary}</div>
        </div>

        <div class="safejob-detail-row">
            <div class="safejob-detail-label">Hình thức</div>
            <div class="safejob-detail-value">${type}</div>
        </div>

        <div class="safejob-detail-row">
            <div class="safejob-detail-label">Email liên hệ</div>
            <div class="safejob-detail-value">${contactEmail}</div>
        </div>

        <div class="safejob-detail-section">
            <h6><i class="bi bi-card-text me-2"></i>Mô tả công việc</h6>
            <p>${description}</p>
        </div>

        <div class="safejob-detail-section">
            <h6><i class="bi bi-list-check me-2"></i>Yêu cầu công việc</h6>
            <p>${requirements}</p>
        </div>
    `;
}

/* =========================================
   OPEN APPLY MODAL
========================================= */

async function openApplyModal() {
    if (!selectedJob) {
        alert("Không tìm thấy thông tin công việc.");
        return;
    }

    if (!currentUser) {
        alert("Bạn cần đăng nhập để ứng tuyển.");
        window.location.href = "login.html";
        return;
    }

    const role = String(currentUser.role || "").toLowerCase();

    if (role !== "candidate") {
        alert("Chỉ tài khoản ứng viên mới có thể ứng tuyển.");
        return;
    }

    applyJobTitle.textContent = getJobTitle(selectedJob);
    applyCompanyName.textContent = getCompanyName(selectedJob);

    coverLetterInput.value = "";
    hideApplyMessage();

    resumeSelect.innerHTML = `<option value="">Không sử dụng CV đã lưu</option>`;
    resumeLinkArea.textContent = "Đang tải danh sách CV...";

    jobDetailModal.hide();

    applyModal.show();

    await loadResumes();
}

/* =========================================
   LOAD RESUMES
========================================= */

async function loadResumes() {
    try {
        const result = await fetchJSON(RESUMES_API);
        const data = getResponseData(result);

        const resumes = Array.isArray(data) ? data : [];

        resumeSelect.innerHTML = `
            <option value="">Không sử dụng CV đã lưu</option>
        `;

        if (resumes.length === 0) {
            resumeLinkArea.textContent =
                "Bạn chưa có CV được lưu trong tài khoản.";
            return;
        }

        resumes.forEach(function (resume) {
            const resumeId =
                resume.resume_id ??
                resume.resumeId ??
                resume.id;

            const resumeTitle =
                resume.title ??
                resume.name ??
                "CV chưa đặt tên";

            if (resumeId === undefined || resumeId === null) {
                return;
            }

            const option = document.createElement("option");
            option.value = resumeId;
            option.textContent = resume.is_default
                ? `${resumeTitle} (Mặc định)`
                : resumeTitle;

            if (resume.isDefault) {
                option.textContent = `${resumeTitle} (Mặc định)`;
            }

            resumeSelect.appendChild(option);
        });

        resumeLinkArea.textContent =
            "Chọn một CV đã lưu để gửi cùng hồ sơ ứng tuyển.";
    } catch (error) {
        console.error("Load resumes error:", error);

        resumeLinkArea.textContent =
            "Không thể tải danh sách CV. Bạn vẫn có thể gửi ứng tuyển mà không chọn CV.";
    }
}

/* =========================================
   SUBMIT APPLICATION
========================================= */

async function submitApplication(event) {
    event.preventDefault();

    if (!selectedJob) {
        showApplyMessage("Không tìm thấy thông tin công việc.", "error");
        return;
    }

    if (!currentUser) {
        alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        window.location.href = "login.html";
        return;
    }

    const jobId = getJobId(selectedJob);
    const resumeId = resumeSelect.value;
    const coverLetter = coverLetterInput.value.trim();

    const formData = new URLSearchParams();

    formData.append("jobId", jobId);

    if (resumeId) {
        formData.append("resumeId", resumeId);
    }

    if (coverLetter) {
        formData.append("coverLetter", coverLetter);
    }

    submitApplyBtn.disabled = true;
    submitApplyBtn.innerHTML = `
        <span class="spinner-border spinner-border-sm me-2"></span>
        Đang gửi...
    `;

    hideApplyMessage();

    try {
        await fetchJSON(APPLICATIONS_API, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
            },
            body: formData.toString()
        });

        showApplyMessage("Ứng tuyển thành công! Hồ sơ của bạn đã được gửi.", "success");

        applyForm.reset();

        setTimeout(function () {
            applyModal.hide();
        }, 1800);

    } catch (error) {
        console.error("Apply error:", error);
        showApplyMessage(error.message || "Không thể gửi ứng tuyển. Vui lòng thử lại.", "error");
    } finally {
        submitApplyBtn.disabled = false;
        submitApplyBtn.innerHTML = `Gửi ứng tuyển <i class="bi bi-send"></i>`;
    }
}

/* =========================================
   EVENT LISTENERS
========================================= */

function registerEvents() {
    searchForm?.addEventListener("submit", function (event) {
        event.preventDefault();
        searchJobs();
    });

    resetSearchBtn?.addEventListener("click", resetSearch);

    logoutBtn?.addEventListener("click", logout);

    jobList?.addEventListener("click", function (event) {
        const button = event.target.closest(".job-detail-button");

        if (!button) return;

        const jobId = button.dataset.jobId;

        if (jobId) {
            openJobDetail(jobId);
        }
    });

    openApplyBtn?.addEventListener("click", openApplyModal);

    applyForm?.addEventListener("submit", submitApplication);
}

/* =========================================
   INITIALIZE
========================================= */

document.addEventListener("DOMContentLoaded", async function () {
    jobDetailModal = new bootstrap.Modal(jobDetailModalElement);
    applyModal = new bootstrap.Modal(applyModalElement);

    registerEvents();

    await loadSession();
    await loadJobs();
});
