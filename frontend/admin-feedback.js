"use strict";

/* ==========================================
   CIVICSPHERE - ADMIN FEEDBACK MANAGEMENT
   LOCAL SVG ICONS - NO CDN REQUIRED
========================================== */

const API_URL = "https://civicsphere-sqfd.onrender.com";

let allFeedback = [];
let filteredFeedback = [];
let departments = [];
let toastTimeout = null;


/* ==========================================
   DOM HELPERS
========================================== */

function getElement(id) {
    return document.getElementById(id);
}


function escapeHtml(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


function formatDate(value) {

    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


function normalizeRating(value) {

    const rating = Number(value);

    return Number.isFinite(rating)
        ? Math.min(5, Math.max(0, rating))
        : 0;
}


/* ==========================================
   LOCAL SVG ICON SYSTEM

   These SVGs are generated directly.
   No external library or internet required.
========================================== */

const ICON_PATHS = {

    "landmark": `
        <path d="m3 10 9-7 9 7"/>
        <path d="M4 10h16"/>
        <path d="M5 10v9"/>
        <path d="M9 10v9"/>
        <path d="M15 10v9"/>
        <path d="M19 10v9"/>
        <path d="M3 21h18"/>
        <path d="M2 19h20"/>
    `,

    "layout-dashboard": `
        <rect x="3" y="3" width="8" height="8" rx="1"/>
        <rect x="13" y="3" width="8" height="5" rx="1"/>
        <rect x="13" y="10" width="8" height="11" rx="1"/>
        <rect x="3" y="13" width="8" height="8" rx="1"/>
    `,

    "clipboard-list": `
        <rect x="5" y="4" width="14" height="17" rx="2"/>
        <path d="M9 4V3h6v1"/>
        <path d="M9 10h6"/>
        <path d="M9 14h6"/>
        <path d="M9 18h3"/>
    `,

    "building-2": `
        <path d="M3 21h18"/>
        <path d="M5 21V5l7-3 7 3v16"/>
        <path d="M9 9h1"/>
        <path d="M14 9h1"/>
        <path d="M9 13h1"/>
        <path d="M14 13h1"/>
        <path d="M10 21v-4h4v4"/>
    `,

    "chart-no-axes-combined": `
        <path d="M3 3v18h18"/>
        <path d="m7 14 4-4 4 3 6-7"/>
        <path d="M17 6h4v4"/>
    `,

    "star": `
        <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3z"/>
    `,

    "globe": `
        <circle cx="12" cy="12" r="9"/>
        <path d="M3 12h18"/>
        <path d="M12 3a15 15 0 0 1 0 18"/>
        <path d="M12 3a15 15 0 0 0 0 18"/>
    `,

    "log-out": `
        <path d="M10 17l5-5-5-5"/>
        <path d="M15 12H3"/>
        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>
    `,

    "shield-check": `
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/>
        <path d="m9 12 2 2 4-4"/>
    `,

    "menu": `
        <path d="M4 6h16"/>
        <path d="M4 12h16"/>
        <path d="M4 18h16"/>
    `,

    "user-round": `
        <circle cx="12" cy="8" r="4"/>
        <path d="M5 21v-2a7 7 0 0 1 14 0v2"/>
    `,

    "refresh-cw": `
        <path d="M20 7v5h-5"/>
        <path d="M4 17v-5h5"/>
        <path d="M5.6 9a7 7 0 0 1 11.8-2L20 12"/>
        <path d="M4 12l2.6 5a7 7 0 0 0 11.8-2"/>
    `,

    "messages-square": `
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>
    `,

    "thumbs-up": `
        <path d="M7 10v11"/>
        <path d="M15 5.9 14 10h5a2 2 0 0 1 2 2l-1 7a2 2 0 0 1-2 2H7V10l4-7a2 2 0 0 1 4 1z"/>
        <path d="M3 10h4v11H3z"/>
    `,

    "alert-circle": `
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 8v5"/>
        <path d="M12 16h.01"/>
    `,

    "search": `
        <circle cx="11" cy="11" r="7"/>
        <path d="m20 20-4-4"/>
    `,

    "info": `
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 11v5"/>
        <path d="M12 8h.01"/>
    `,

    "check-circle-2": `
        <circle cx="12" cy="12" r="9"/>
        <path d="m8 12 3 3 5-6"/>
    `
};


function initializeLucideIcons() {

    document.querySelectorAll("[data-lucide]").forEach(element => {

        const iconName = element.getAttribute("data-lucide");

        const paths = ICON_PATHS[iconName];

        if (!paths) {

            console.warn("Icon not found:", iconName);

            return;
        }

        const svg = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
        );

        svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "20");
        svg.setAttribute("height", "20");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.8");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");

        svg.classList.add("lucide", `lucide-${iconName}`);

        svg.innerHTML = paths;

        element.replaceWith(svg);
    });

    console.log(
        "Local SVG icons initialized:",
        document.querySelectorAll("svg.lucide").length
    );
}


/* ==========================================
   TOAST
========================================== */

function showToast(message, type = "success") {

    const toast = getElement("toast");
    const toastMessage = getElement("toastMessage");

    if (!toast || !toastMessage) {
        console.log(message);
        return;
    }

    toastMessage.textContent = message;

    toast.classList.remove("success", "error");
    toast.classList.add(type);
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}


/* ==========================================
   CSRF TOKEN
========================================== */

function getCsrfCookie() {

    const cookies = document.cookie.split(";");

    for (const cookie of cookies) {

        const trimmed = cookie.trim();

        if (trimmed.startsWith("XSRF-TOKEN=")) {

            return decodeURIComponent(
                trimmed.substring("XSRF-TOKEN=".length)
            );
        }
    }

    return null;
}


async function ensureCsrfToken() {

    let token = getCsrfCookie();

    if (token) return token;

    const response = await fetch(`${API_URL}/api/csrf`, {
        method: "GET",
        credentials: "include",
        headers: {
            "Accept": "application/json"
        }
    });

    if (!response.ok) {
        throw new Error("Unable to initialize CSRF protection.");
    }

    token = getCsrfCookie();

    if (!token) {
        throw new Error("CSRF token was not received.");
    }

    return token;
}


/* ==========================================
   API REQUEST
========================================== */

async function apiRequest(endpoint, options = {}) {

    const method = (options.method || "GET").toUpperCase();

    const headers = {
        "Accept": "application/json",
        ...(options.headers || {})
    };

    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {

        const csrfToken = await ensureCsrfToken();

        headers["X-XSRF-TOKEN"] = csrfToken;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        method,
        headers,
        credentials: "include"
    });

    if (response.status === 401) {

        window.location.href = "login.html";

        throw new Error("Session expired.");
    }

    if (response.status === 403) {
        throw new Error("Access denied. Check your authentication.");
    }

    const contentType =
        response.headers.get("content-type") || "";

    let data = null;

    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        data = await response.text();
    }

    if (!response.ok) {

        const message =
            data?.message ||
            data?.error ||
            (typeof data === "string" && data) ||
            `Request failed: ${response.status}`;

        throw new Error(message);
    }

    return data;
}


/* ==========================================
   ADMIN AUTHENTICATION
========================================== */

async function checkAdminAuthentication() {

    try {

        const auth = await apiRequest("/api/auth/status");

        if (!auth || !auth.authenticated) {

            window.location.href = "login.html";

            return false;
        }

        if (auth.role !== "ROLE_ADMIN") {

            window.location.href = "dashboard.html";

            return false;
        }

        const profile = await apiRequest("/api/auth/profile");

        displayAdminProfile(profile);

        return true;

    } catch (error) {

        console.error("Authentication error:", error);

        window.location.href = "login.html";

        return false;
    }
}


function displayAdminProfile(profile) {

    if (!profile) return;

    const name =
        profile.fullName ||
        profile.name ||
        profile.email ||
        "Administrator";

    const adminName = getElement("adminName");

    if (adminName) {
        adminName.textContent = name;
    }
}


/* ==========================================
   LOAD FEEDBACK
========================================== */

async function loadFeedback() {

    const tableBody = getElement("feedbackTableBody");

    if (tableBody) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="table-message">
                    Loading feedback records...
                </td>
            </tr>
        `;
    }

    try {

        const response =
            await apiRequest("/api/feedback/admin/all");

        allFeedback = Array.isArray(response)
            ? response
            : [];

        console.log("Feedback API response:", allFeedback);

        populateDepartmentFilter();

        calculateStatistics();

        renderRatingBreakdown();

        renderDepartmentRatings();

        applyFilters();

    } catch (error) {

        console.error("Feedback loading error:", error);

        if (tableBody) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-message">
                        Unable to load feedback.
                        ${escapeHtml(error.message)}
                    </td>
                </tr>
            `;
        }

        showToast("Failed to load feedback.", "error");
    }
}


/* ==========================================
   LOAD DEPARTMENTS
========================================== */

async function loadDepartments() {

    try {

        const response =
            await apiRequest("/api/admin/departments");

        if (Array.isArray(response)) {

            departments = response;

        } else if (Array.isArray(response?.departments)) {

            departments = response.departments;

        } else {

            departments = [];
        }

        populateDepartmentFilter();

    } catch (error) {

        console.error("Department loading error:", error);

        departments = [];
    }
}


/* ==========================================
   DEPARTMENT FILTER
========================================== */

function populateDepartmentFilter() {

    const select = getElement("departmentFilter");

    if (!select) return;

    const previousValue = select.value;

    const departmentNames = new Set();

    departments.forEach(department => {

        if (department.name) {
            departmentNames.add(department.name);
        }
    });

    allFeedback.forEach(feedback => {

        if (feedback.department) {
            departmentNames.add(feedback.department);
        }
    });

    select.innerHTML = `
        <option value="ALL">All Departments</option>

        ${Array.from(departmentNames)
            .sort((a, b) => a.localeCompare(b))
            .map(name => `
                <option value="${escapeHtml(name)}">
                    ${escapeHtml(name)}
                </option>
            `)
            .join("")}
    `;

    if (
        previousValue === "ALL" ||
        departmentNames.has(previousValue)
    ) {
        select.value = previousValue;
    } else {
        select.value = "ALL";
    }
}


/* ==========================================
   STATISTICS
========================================== */

function calculateStatistics() {

    const total = allFeedback.length;

    let ratingTotal = 0;
    let positive = 0;
    let low = 0;

    allFeedback.forEach(feedback => {

        const rating = normalizeRating(feedback.rating);

        ratingTotal += rating;

        if (rating >= 4) positive++;

        if (rating >= 1 && rating <= 2) low++;
    });

    const average = total > 0
        ? ratingTotal / total
        : 0;

    getElement("totalFeedback").textContent = total;

    getElement("averageRating").innerHTML =
        `${average.toFixed(1)} <small>/ 5</small>`;

    getElement("positiveFeedback").textContent = positive;

    getElement("lowFeedback").textContent = low;

    getElement("ratingOverviewAverage").textContent =
        average.toFixed(1);

    getElement("averageRatingStars").textContent =
        createStars(average);
}


/* ==========================================
   STAR DISPLAY
========================================== */

function createStars(rating) {

    const rounded = Math.round(normalizeRating(rating));

    let result = "";

    for (let i = 1; i <= 5; i++) {

        result += i <= rounded ? "★" : "☆";
    }

    return result;
}


/* ==========================================
   RATING DISTRIBUTION
========================================== */

function renderRatingBreakdown() {

    const container = getElement("ratingBreakdown");

    if (!container) return;

    const total = allFeedback.length;

    const counts = {
        5: 0,
        4: 0,
        3: 0,
        2: 0,
        1: 0
    };

    allFeedback.forEach(feedback => {

        const rating = Math.round(
            normalizeRating(feedback.rating)
        );

        if (counts[rating] !== undefined) {
            counts[rating]++;
        }
    });

    container.innerHTML = [5, 4, 3, 2, 1].map(rating => {

        const count = counts[rating];

        const percentage = total > 0
            ? (count / total) * 100
            : 0;

        return `
            <div class="rating-breakdown-row">

                <div class="rating-breakdown-label">
                    <strong>${rating} ★</strong>
                </div>

                <div class="rating-bar-track">

                    <div class="rating-bar-fill"
                         style="width:${percentage}%">
                    </div>

                </div>

                <div class="rating-breakdown-count">
                    ${count}
                </div>

            </div>
        `;

    }).join("");
}


/* ==========================================
   DEPARTMENT RATINGS
========================================== */

function renderDepartmentRatings() {

    const container = getElement("departmentRatingList");

    if (!container) return;

    const departmentMap = {};

    allFeedback.forEach(feedback => {

        const department =
            feedback.department || "Unassigned Department";

        const rating = normalizeRating(feedback.rating);

        if (!departmentMap[department]) {

            departmentMap[department] = {
                totalRating: 0,
                count: 0
            };
        }

        departmentMap[department].totalRating += rating;

        departmentMap[department].count++;
    });

    const entries = Object.entries(departmentMap)
        .map(([name, data]) => ({
            name,
            count: data.count,
            average: data.totalRating / data.count
        }))
        .sort((a, b) => a.average - b.average);

    if (entries.length === 0) {

        container.innerHTML = `
            <p class="loading-message">
                No department ratings available yet.
            </p>
        `;

        return;
    }

    container.innerHTML = entries.map(item => {

        return `
            <div class="department-rating-item">

                <div class="department-rating-info">

                    <strong class="department-rating-name">
                        ${escapeHtml(item.name)}
                    </strong>

                    <p class="department-rating-count">
                        ${item.count}
                        ${item.count === 1 ? "review" : "reviews"}
                    </p>

                </div>

                <div class="department-rating-score">

                    <strong>${item.average.toFixed(1)} / 5</strong>

                    <span>${createStars(item.average)}</span>

                </div>

            </div>
        `;

    }).join("");
}


/* ==========================================
   SEARCH AND FILTERS
========================================== */

function applyFilters() {

    const searchValue =
        getElement("feedbackSearch")
            ?.value.trim().toLowerCase() || "";

    const departmentValue =
        getElement("departmentFilter")?.value || "ALL";

    const ratingValue =
        getElement("ratingFilter")?.value || "ALL";

    filteredFeedback = allFeedback.filter(feedback => {

        const searchableText = [

            feedback.citizenName,
            feedback.citizenEmail,
            feedback.complaintTitle,
            feedback.complaintId,
            feedback.category,
            feedback.department,
            feedback.comments

        ].join(" ").toLowerCase();

        const matchesSearch =
            searchableText.includes(searchValue);

        const matchesDepartment =
            departmentValue === "ALL" ||
            feedback.department === departmentValue;

        const matchesRating =
            ratingValue === "ALL" ||
            String(Math.round(normalizeRating(feedback.rating))) === ratingValue;

        return matchesSearch &&
            matchesDepartment &&
            matchesRating;
    });

    renderFeedbackTable();
}


/* ==========================================
   FEEDBACK TABLE
========================================== */

function renderFeedbackTable() {

    const tableBody = getElement("feedbackTableBody");

    if (!tableBody) return;

    if (filteredFeedback.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="table-message">
                    No feedback records found.
                </td>
            </tr>
        `;

        updateFeedbackCount();

        return;
    }

    tableBody.innerHTML = filteredFeedback.map(feedback => {

        const rating = normalizeRating(feedback.rating);

        const citizenName =
            feedback.citizenName || "Unknown Citizen";

        const citizenEmail =
            feedback.citizenEmail || "Email unavailable";

        const complaintTitle =
            feedback.complaintTitle || "Untitled Complaint";

        const complaintId =
            feedback.complaintId ?? "N/A";

        const department =
            feedback.department || "Not assigned";

        const comments =
            feedback.comments || "No comments provided.";

        return `
            <tr>

                <td>
                    <strong>
                        ${escapeHtml(citizenName)}
                    </strong>

                    <span class="feedback-secondary">
                        ${escapeHtml(citizenEmail)}
                    </span>
                </td>

                <td>
                    <strong>
                        ${escapeHtml(complaintTitle)}
                    </strong>

                    <span class="feedback-secondary">
                        Complaint #${escapeHtml(complaintId)}
                    </span>
                </td>

                <td>
                    ${escapeHtml(department)}
                </td>

                <td>
                    <span class="star-display">
                        ${createStars(rating)}
                    </span>

                    <strong class="rating-value">
                        ${rating.toFixed(1)}
                    </strong>
                </td>

                <td>
                    <div class="feedback-comment-preview"
                         title="${escapeHtml(comments)}">
                        ${escapeHtml(comments)}
                    </div>
                </td>

                <td>
                    ${escapeHtml(formatDate(feedback.createdAt))}
                </td>

                <td>
                    <button
                        type="button"
                        class="view-feedback-button"
                        data-feedback-id="${escapeHtml(feedback.id)}">
                        View Details
                    </button>
                </td>

            </tr>
        `;

    }).join("");

    updateFeedbackCount();
}


/* ==========================================
   FEEDBACK COUNT
========================================== */

function updateFeedbackCount() {

    const count = filteredFeedback.length;

    const badge = getElement("feedbackCountBadge");

    if (badge) {

        badge.textContent =
            `${count} ${count === 1 ? "Feedback" : "Feedback Records"}`;
    }

    const footerCount = getElement("feedbackCount");

    if (footerCount) {

        footerCount.textContent =
            `Showing ${count} of ${allFeedback.length} feedback records`;
    }
}


/* ==========================================
   FEEDBACK DETAILS MODAL
========================================== */

function openFeedbackModal(feedbackId) {

    const feedback = allFeedback.find(item =>
        String(item.id) === String(feedbackId)
    );

    if (!feedback) {

        showToast("Feedback record not found.", "error");

        return;
    }

    const rating = normalizeRating(feedback.rating);

    const values = {

        modalCitizenName:
            feedback.citizenName || "Not available",

        modalCitizenEmail:
            feedback.citizenEmail || "Not available",

        modalComplaintId:
            feedback.complaintId ?? "Not available",

        modalComplaintStatus:
            feedback.complaintStatus || "Not available",

        modalComplaintTitle:
            feedback.complaintTitle || "Not available",

        modalCategory:
            feedback.category || "Not available",

        modalDepartment:
            feedback.department || "Not assigned",

        modalRatingValue:
            `${rating.toFixed(1)} / 5`,

        modalComments:
            feedback.comments || "No comments provided.",

        modalCreatedAt:
            formatDate(feedback.createdAt)
    };

    Object.entries(values).forEach(([id, value]) => {

        const element = getElement(id);

        if (element) {
            element.textContent = value;
        }
    });

    const stars = getElement("modalRatingStars");

    if (stars) {
        stars.textContent = createStars(rating);
    }

    const statusElement = getElement("modalComplaintStatus");

    if (statusElement) {

        statusElement.textContent =
            feedback.complaintStatus || "UNKNOWN";

        statusElement.className = "status-badge";

        statusElement.classList.add(
            String(feedback.complaintStatus || "")
                .toLowerCase()
        );
    }

    getElement("feedbackModal")?.classList.add("show");

    document.body.style.overflow = "hidden";
}


function closeFeedbackModal() {

    getElement("feedbackModal")?.classList.remove("show");

    document.body.style.overflow = "";
}


/* ==========================================
   LOGOUT
========================================== */

function openLogoutModal() {

    getElement("logoutModal")?.classList.add("show");

    document.body.style.overflow = "hidden";
}


function closeLogoutModal() {

    getElement("logoutModal")?.classList.remove("show");

    document.body.style.overflow = "";
}


async function logoutAdmin() {

    const button = getElement("confirmLogout");

    try {

        if (button) {
            button.disabled = true;
            button.textContent = "Logging out...";
        }

        await apiRequest("/api/auth/logout", {
            method: "POST"
        });

        window.location.href = "login.html";

    } catch (error) {

        console.error("Logout error:", error);

        showToast("Unable to logout. Please try again.", "error");

        if (button) {
            button.disabled = false;
            button.textContent = "Logout";
        }
    }
}


/* ==========================================
   SIDEBAR
========================================== */

function toggleSidebar() {

    const sidebar = getElement("sidebar");

    const overlay = getElement("sidebarOverlay");

    sidebar?.classList.toggle("open");

    overlay?.classList.toggle(
        "show",
        sidebar?.classList.contains("open")
    );
}


function closeSidebar() {

    getElement("sidebar")?.classList.remove("open");

    getElement("sidebarOverlay")?.classList.remove("show");
}


/* ==========================================
   REFRESH
========================================== */

async function refreshFeedback() {

    const button = getElement("refreshFeedback");

    if (button) {
        button.disabled = true;
    }

    try {

        await loadFeedback();

        showToast("Feedback data refreshed successfully.");

    } finally {

        if (button) {
            button.disabled = false;
        }
    }
}


/* ==========================================
   EVENT LISTENERS
========================================== */

function initializeEventListeners() {

    getElement("feedbackSearch")
        ?.addEventListener("input", applyFilters);

    getElement("departmentFilter")
        ?.addEventListener("change", applyFilters);

    getElement("ratingFilter")
        ?.addEventListener("change", applyFilters);


    // Table details button
    getElement("feedbackTableBody")
        ?.addEventListener("click", event => {

            const button = event.target.closest(
                "[data-feedback-id]"
            );

            if (!button) return;

            openFeedbackModal(button.dataset.feedbackId);
        });


    // Feedback modal
    getElement("closeFeedbackModal")
        ?.addEventListener("click", closeFeedbackModal);

    getElement("closeFeedbackDetails")
        ?.addEventListener("click", closeFeedbackModal);

    getElement("feedbackModal")
        ?.addEventListener("click", event => {

            if (event.target.id === "feedbackModal") {
                closeFeedbackModal();
            }
        });


    // Logout
    getElement("logoutButton")
        ?.addEventListener("click", openLogoutModal);

    getElement("sidebarLogout")
        ?.addEventListener("click", openLogoutModal);

    getElement("cancelLogout")
        ?.addEventListener("click", closeLogoutModal);

    getElement("confirmLogout")
        ?.addEventListener("click", logoutAdmin);

    getElement("logoutModal")
        ?.addEventListener("click", event => {

            if (event.target.id === "logoutModal") {
                closeLogoutModal();
            }
        });


    // Sidebar
    getElement("menuToggle")
        ?.addEventListener("click", toggleSidebar);

    getElement("sidebarOverlay")
        ?.addEventListener("click", closeSidebar);

    document.querySelectorAll(".sidebar-navigation a")
        .forEach(link => {

            link.addEventListener("click", closeSidebar);
        });


    // Refresh
    getElement("refreshFeedback")
        ?.addEventListener("click", refreshFeedback);


    // Escape key
    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeFeedbackModal();

            closeLogoutModal();

            closeSidebar();
        }
    });


    // Footer year
    const year = getElement("currentYear");

    if (year) {
        year.textContent = new Date().getFullYear();
    }
}


/* ==========================================
   INITIALIZE PAGE
========================================== */

async function initializeFeedbackPage() {

    initializeEventListeners();

    const authenticated = await checkAdminAuthentication();

    if (!authenticated) return;

    await loadDepartments();

    await loadFeedback();

    console.log(
        "CivicSphere Admin Feedback initialized successfully."
    );
}


/* ==========================================
   START APPLICATION
========================================== */

document.addEventListener("DOMContentLoaded", async function () {

    // Generate local SVG icons
    initializeLucideIcons();

    // Initialize feedback management
    await initializeFeedbackPage();

});