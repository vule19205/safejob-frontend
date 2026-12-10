// Địa chỉ API Backend Java
const API_URL = "https://safejob-85eu.onrender.com/api/jobs";
const SESSION_API = "https://safejob-85eu.onrender.com/api/session";
const LOGOUT_API = "https://safejob-85eu.onrender.com/logout";

let allJobs = [];

// Chuẩn hóa chữ để tìm kiếm không phân biệt dấu
function normalizeText(text) {
    return (text || "")
        .toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .trim();
}

// Hiển thị menu khi chưa đăng nhập
function showGuestMenu() {
    const authGuest = document.getElementById("authGuest");
    const authUser = document.getElementById("authUser");

    if (authGuest) {
        authGuest.classList.remove("d-none");
    }

    if (authUser) {
        authUser.classList.add("d-none");
    }
}

// Kiểm tra trạng thái đăng nhập
async function checkLoginSession() {
    const authGuest = document.getElementById("authGuest");
    const authUser = document.getElementById("authUser");
    const userName = document.getElementById("userName");

    try {
        const response = await fetch(SESSION_API, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        const result = await response.json();

        if (response.ok && result.success && result.loggedIn) {

            if (userName) {
                userName.textContent =
                    (result.user && result.user.fullName) || "Người dùng";
            }

            if (authGuest) {
                authGuest.classList.add("d-none");
            }

            if (authUser) {
                authUser.classList.remove("d-none");
            }

        } else {
            showGuestMenu();
        }

    } catch (error) {
        console.error("Lỗi kiểm tra đăng nhập:", error);
        showGuestMenu();
    }
}

// Đăng xuất
async function logout() {
    const logoutBtn = document.getElementById("logoutBtn");

    try {
        if (logoutBtn) {
            logoutBtn.disabled = true;
            logoutBtn.innerHTML =
                '<span class="spinner-border spinner-border-sm me-2"></span>Đang đăng xuất...';
        }

        const response = await fetch(LOGOUT_API, {
            method: "GET",
            credentials: "include"
        });

        const result = await response.json();

        if (response.ok && result.success) {
            alert("Đăng xuất thành công!");

            showGuestMenu();

            const userName = document.getElementById("userName");

            if (userName) {
                userName.textContent = "Người dùng";
            }

        } else {
            alert(result.message || "Đăng xuất không thành công.");
        }

    } catch (error) {
        console.error("Lỗi đăng xuất:", error);
        alert("Không thể kết nối Backend để đăng xuất.");

    } finally {
        if (logoutBtn) {
            logoutBtn.disabled = false;
            logoutBtn.innerHTML =
                '<i class="bi bi-box-arrow-right me-1"></i> Đăng xuất';
        }
    }
}

// Hiển thị trạng thái tải việc làm
function showJobsLoading() {
    const jobList = document.getElementById("jobList");
    const jobMessage = document.getElementById("jobMessage");

    if (jobList) {
        jobList.innerHTML = `
            <div class="col-12">
                <div class="loading-box">
                    <div class="spinner-border text-primary" role="status"></div>
                    <p>Đang tải danh sách việc làm...</p>
                </div>
            </div>
        `;
    }

    if (jobMessage) {
        jobMessage.textContent = "";
    }
}

// Hiển thị lỗi tải việc làm
function showJobsError() {
    const jobList = document.getElementById("jobList");
    const jobMessage = document.getElementById("jobMessage");

    if (jobList) {
        jobList.innerHTML = `
            <div class="col-12">
                <div class="empty-jobs">
                    <i class="bi bi-cloud-slash"></i>
                    <h5>Chưa thể tải danh sách việc làm</h5>
                    <p>Vui lòng thử tải lại trang sau ít phút.</p>
                </div>
            </div>
        `;
    }

    if (jobMessage) {
        jobMessage.textContent = "";
    }
}

// Lấy dữ liệu việc làm từ Backend
async function loadJobs() {
    showJobsLoading();

    try {
        const response = await fetch(API_URL, {
            method: "GET",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Không thể kết nối Backend");
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
            throw new Error("Dữ liệu việc làm không hợp lệ");
        }

        allJobs = result.data;
        displayJobs(allJobs);

    } catch (error) {
        console.error("Lỗi tải việc làm:", error);
        showJobsError();
    }
}

// Tạo một phần tử HTML an toàn bằng textContent
function createTextElement(tagName, className, content) {
    const element = document.createElement(tagName);

    if (className) {
        element.className = className;
    }

    element.textContent = content || "";

    return element;
}

// Tạo dòng thông tin việc làm
function createJobMeta(iconClass, text) {
    const paragraph = document.createElement("p");

    const icon = document.createElement("i");
    icon.className = iconClass;

    const content = document.createElement("span");
    content.textContent = text;

    paragraph.append(icon, content);

    return paragraph;
}

// Hiển thị danh sách việc làm
function displayJobs(jobs) {
    const jobList = document.getElementById("jobList");
    const jobMessage = document.getElementById("jobMessage");

    if (!jobList || !jobMessage) {
        return;
    }

    jobList.innerHTML = "";
    jobMessage.textContent = "";

    if (!Array.isArray(jobs) || jobs.length === 0) {
        const col = document.createElement("div");
        col.className = "col-12";

        const emptyBox = document.createElement("div");
        emptyBox.className = "empty-jobs";

        const icon = document.createElement("i");
        icon.className = "bi bi-search";

        const title = createTextElement(
            "h5",
            "",
            "Không tìm thấy việc làm phù hợp"
        );

        const description = createTextElement(
            "p",
            "",
            "Bạn hãy thử thay đổi từ khóa hoặc địa điểm tìm kiếm."
        );

        emptyBox.append(icon, title, description);
        col.appendChild(emptyBox);
        jobList.appendChild(col);

        return;
    }

    jobs.forEach(job => {
        const col = document.createElement("div");
        col.className = "col-lg-4 col-md-6";

        const card = document.createElement("div");
        card.className = "job-card";

        // Phần tiêu đề và công ty
        const top = document.createElement("div");
        top.className = "job-card-top";

        const companyLogo = document.createElement("div");
        companyLogo.className = "job-company-logo";

        const logoIcon = document.createElement("i");
        logoIcon.className = "bi bi-building";

        companyLogo.appendChild(logoIcon);

        const titleGroup = document.createElement("div");

        const title = createTextElement(
            "h5",
            "",
            job.title || "Chưa có tiêu đề"
        );

        const company = createTextElement(
            "p",
            "job-company",
            job.companyname || "Chưa cập nhật công ty"
        );

        titleGroup.append(title, company);
        top.append(companyLogo, titleGroup);

        // Thông tin việc làm
        const meta = document.createElement("div");
        meta.className = "job-meta";

        meta.append(
            createJobMeta(
                "bi bi-geo-alt",
                job.location || "Chưa cập nhật địa điểm"
            ),
            createJobMeta(
                "bi bi-cash-stack",
                job.salary || "Thỏa thuận"
            )
        );

        // Loại công việc
        const bottom = document.createElement("div");
        bottom.className = "job-card-bottom";

        const type = createTextElement(
            "span",
            "job-type",
            job.jobtype || "Chưa cập nhật"
        );

        const label = createTextElement(
            "span",
            "job-card-label",
            "Cơ hội nghề nghiệp"
        );

        bottom.append(type, label);

        card.append(top, meta, bottom);
        col.appendChild(card);
        jobList.appendChild(col);
    });
}

// Tìm kiếm việc làm
function searchJobs() {
    const keywordInput = document.getElementById("keyword");
    const locationInput = document.getElementById("location");

    if (!keywordInput || !locationInput) {
        return;
    }

    const keyword = normalizeText(keywordInput.value);
    const location = normalizeText(locationInput.value);

    const filteredJobs = allJobs.filter(job => {
        const title = normalizeText(job.title);
        const company = normalizeText(job.companyname);
        const jobLocation = normalizeText(job.location);
        const jobType = normalizeText(job.jobtype);

        const matchKeyword =
            !keyword ||
            title.includes(keyword) ||
            company.includes(keyword) ||
            jobType.includes(keyword);

        const matchLocation =
            !location ||
            jobLocation.includes(location);

        return matchKeyword && matchLocation;
    });

    displayJobs(filteredJobs);

    const jobsSection = document.getElementById("jobs");

    if (jobsSection) {
        jobsSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

// Xóa bộ lọc tìm kiếm
function resetSearch() {
    const keywordInput = document.getElementById("keyword");
    const locationInput = document.getElementById("location");

    if (keywordInput) {
        keywordInput.value = "";
    }

    if (locationInput) {
        locationInput.value = "";
    }

    displayJobs(allJobs);
}

// Khởi chạy khi trang được tải
document.addEventListener("DOMContentLoaded", function() {

    // Tải danh sách việc làm
    loadJobs();

    // Kiểm tra đăng nhập
    checkLoginSession();

    // Gắn sự kiện đăng xuất
    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", logout);
    }

    // Xử lý tìm kiếm
    const searchForm = document.getElementById("searchForm");

    if (searchForm) {
        searchForm.addEventListener("submit", function(event) {
            event.preventDefault();
            searchJobs();
        });
    }

    // Xóa bộ lọc
    const resetButton = document.getElementById("resetSearchBtn");

    if (resetButton) {
        resetButton.addEventListener("click", resetSearch);
    }

});