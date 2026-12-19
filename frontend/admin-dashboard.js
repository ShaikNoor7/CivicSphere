"use strict";

/* ==========================================
   CONFIGURATION
========================================== */

const API_URL = "https://civicsphere-sqfd.onrender.com";

let allRecentComplaints = [];

let toastTimeout;


/* ==========================================
   INLINE SVG ICON LIBRARY
   No external CDN required
========================================== */

const iconPaths = {

    "landmark": `
        <path d="m3 10 9-7 9 7"/>
        <path d="M4 10h16"/>
        <path d="M5 10v9"/>
        <path d="M9 10v9"/>
        <path d="M15 10v9"/>
        <path d="M19 10v9"/>
        <path d="M3 21h18"/>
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
        <path d="m7 14 4-4 4 4 6-7"/>
    `,

    "globe": `
        <circle cx="12" cy="12" r="10"/>
        <path d="M2 12h20"/>
        <path d="M12 2a15 15 0 0 1 0 20"/>
        <path d="M12 2a15 15 0 0 0 0 20"/>
    `,

    "log-out": `
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
        <path d="m16 17 5-5-5-5"/>
        <path d="M21 12H9"/>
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
        <circle cx="12" cy="8" r="5"/>
        <path d="M20 21a8 8 0 0 0-16 0"/>
    `,

    "calendar-days": `
        <rect x="3" y="4" width="18" height="17" rx="2"/>
        <path d="M16 2v4"/>
        <path d="M8 2v4"/>
        <path d="M3 10h18"/>
        <path d="M8 14h.01"/>
        <path d="M12 14h.01"/>
        <path d="M16 14h.01"/>
        <path d="M8 18h.01"/>
        <path d="M12 18h.01"/>
    `,

    "calendar": `
        <rect x="3" y="4" width="18" height="17" rx="2"/>
        <path d="M16 2v4"/>
        <path d="M8 2v4"/>
        <path d="M3 10h18"/>
    `,

    "clock-3": `
        <circle cx="12" cy="12" r="10"/>
        <path d="M12 6v6l4 2"/>
    `,

    "refresh-cw": `
        <path d="M20 7v5h-5"/>
        <path d="M4 17v-5h5"/>
        <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12"/>
        <path d="M18.4 15a7 7 0 0 1-11.6 2L4 12"/>
    `,

    "check-circle-2": `
        <circle cx="12" cy="12" r="10"/>
        <path d="m8 12 3 3 5-6"/>
    `,

    "search": `
        <circle cx="11" cy="11" r="7"/>
        <path d="m20 20-4-4"/>
    `,

    "droplets": `
        <path d="M7 16a5 5 0 0 0 10 0c0-3-5-9-5-9s-5 6-5 9z"/>
        <path d="M5 5 3 8"/>
    `,

    "zap": `
        <path d="m13 2-3 9h7l-6 11 2-9H6l7-11z"/>
    `,

    "construction": `
        <path d="m14 12 6 6"/>
        <path d="m17 15 3-3"/>
        <path d="M4 20h16"/>
        <path d="m6 16 4-4"/>
        <path d="m4 18 2 2"/>
        <path d="m10 12 2 2"/>
    `,

    "trash-2": `
        <path d="M3 6h18"/>
        <path d="M8 6V4h8v2"/>
        <path d="m19 6-1 14H6L5 6"/>
        <path d="M10 11v5"/>
        <path d="M14 11v5"/>
    `

};


function renderIcons() {

    document.querySelectorAll("[data-icon]").forEach(element => {

        const iconName = element.dataset.icon;

        const paths = iconPaths[iconName];

        if (!paths) {
            return;
        }

        element.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg"
                 viewBox="0 0 24 24"
                 aria-hidden="true">
                ${paths}
            </svg>
        `;

    });

}


/* ==========================================
   COMMON HELPERS
========================================== */

function showToast(message) {

    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toastMessage");

    if (!toast || !toastMessage) {
        return;
    }

    toastMessage.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);

}


function getCsrfToken() {

    const cookies = document.cookie.split(";");

    for (let cookie of cookies) {

        cookie = cookie.trim();

        if (cookie.startsWith("XSRF-TOKEN=")) {

            return decodeURIComponent(
                cookie.substring("XSRF-TOKEN=".length)
            );

        }

    }

    return null;

}


async function apiRequest(endpoint, options = {}) {

    const url = API_URL + endpoint;

    const headers = {
        ...(options.headers || {})
    };

    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(url, {
        ...options,
        headers,
        credentials: "include"
    });

    if (response.status === 401 || response.status === 403) {

        throw new Error(
            "Your session may have expired or you do not have permission."
        );

    }

    if (!response.ok) {

        throw new Error(
            `Request failed with status ${response.status}`
        );

    }

    if (response.status === 204) {
        return null;
    }

    return response.json();

}


/* ==========================================
   DATE
========================================== */

function initializeDate() {

    const dateElement = document.getElementById("currentDate");
    const yearElement = document.getElementById("currentYear");

    const today = new Date();

    if (dateElement) {

        dateElement.textContent = today.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    }

    if (yearElement) {
        yearElement.textContent = today.getFullYear();
    }

}


/* ==========================================
   AUTHENTICATION
========================================== */

async function checkAdminAuthentication() {

    try {

        const auth = await apiRequest("/api/auth/status");

        if (!auth.authenticated || auth.role !== "ROLE_ADMIN") {

            window.location.replace("login.html");

            return false;

        }

        const adminName = document.getElementById("adminName");

        if (adminName) {

            adminName.textContent =
                auth.email || "Administrator";

        }

        return true;

    } catch (error) {

        console.error("Authentication error:", error);

        window.location.replace("login.html");

        return false;

    }

}


/* ==========================================
   DASHBOARD STATISTICS
========================================== */

async function loadDashboardStatistics() {

    try {

        const data = await apiRequest(
            "/api/admin/dashboard/stats"
        );

        const total = Number(data.totalComplaints || 0);
        const pending = Number(data.pendingComplaints || 0);
        const progress = Number(data.inProgressComplaints || 0);
        const resolved = Number(data.resolvedComplaints || 0);
        const rejected = Number(data.rejectedComplaints || 0);

        const totalElement = document.getElementById("totalComplaints");
        const pendingElement = document.getElementById("pendingComplaints");
        const progressElement = document.getElementById("inProgressComplaints");
        const resolvedElement = document.getElementById("resolvedComplaints");
        const rejectedElement = document.getElementById("rejectedComplaints");

        if (totalElement) totalElement.textContent = total;
        if (pendingElement) pendingElement.textContent = pending;
        if (progressElement) progressElement.textContent = progress;
        if (resolvedElement) resolvedElement.textContent = resolved;
        if (rejectedElement) rejectedElement.textContent = rejected;

        updateStatusChart(
            total,
            pending,
            progress,
            resolved,
            rejected
        );

        console.log("Dashboard statistics loaded:", data);

    } catch (error) {

        console.error("Dashboard statistics error:", error);

        showToast("Unable to load dashboard statistics.");

    }

}


/* ==========================================
   STATUS DONUT CHART
========================================== */

function updateStatusChart(total, pending, progress, resolved, rejected) {

    const donut = document.getElementById("donutChart");
    const donutTotal = document.getElementById("donutTotal");

    if (!donut || !donutTotal) {
        return;
    }

    donutTotal.textContent = total;

    let resolvedPercentage = 0;
    let progressPercentage = 0;
    let pendingPercentage = 0;
    let rejectedPercentage = 0;

    if (total > 0) {

        resolvedPercentage = (resolved / total) * 100;
        progressPercentage = (progress / total) * 100;
        pendingPercentage = (pending / total) * 100;
        rejectedPercentage = (rejected / total) * 100;

    }

    // Convert percentages into cumulative chart angles.

    const resolvedDegrees = resolvedPercentage * 3.6;

    const progressDegrees =
        resolvedDegrees + progressPercentage * 3.6;

    const pendingDegrees =
        progressDegrees + pendingPercentage * 3.6;

    donut.style.background = `
        conic-gradient(
            #16816A 0deg ${resolvedDegrees}deg,
            #6B8FC9 ${resolvedDegrees}deg ${progressDegrees}deg,
            #E5A65D ${progressDegrees}deg ${pendingDegrees}deg,
            #D45B64 ${pendingDegrees}deg 360deg
        )
    `;

    const resolvedElement = document.getElementById("resolvedPercentage");
    const progressElement = document.getElementById("progressPercentage");
    const pendingElement = document.getElementById("pendingPercentage");
    const rejectedElement = document.getElementById("rejectedPercentage");

    if (resolvedElement) {
        resolvedElement.textContent =
            Math.round(resolvedPercentage) + "%";
    }

    if (progressElement) {
        progressElement.textContent =
            Math.round(progressPercentage) + "%";
    }

    if (pendingElement) {
        pendingElement.textContent =
            Math.round(pendingPercentage) + "%";
    }

    if (rejectedElement) {
        rejectedElement.textContent =
            Math.round(rejectedPercentage) + "%";
    }

}


/* ==========================================
   YEAR SELECTOR
========================================== */

function initializeYearSelector() {

    const selector = document.getElementById("yearSelector");

    if (!selector) {
        return;
    }

    const currentYear = new Date().getFullYear();

    selector.innerHTML = "";

    for (let year = currentYear; year >= 2020; year--) {

        const option = document.createElement("option");

        option.value = year;

        option.textContent = year;

        selector.appendChild(option);

    }

    selector.value = currentYear;

    selector.addEventListener("change", () => {

        loadMonthlyAnalytics(selector.value);

    });

}


/* ==========================================
   MONTHLY ANALYTICS
========================================== */

async function loadMonthlyAnalytics(year) {

    const chart = document.getElementById("monthlyChart");

    if (!chart) {
        return;
    }

    chart.innerHTML = `
        <div class="chart-loading">
            Loading monthly analytics...
        </div>
    `;

    try {

        const data = await apiRequest(
            `/api/admin/dashboard/monthly-complaints?year=${encodeURIComponent(year)}`
        );

        renderMonthlyChart(data);

        console.log("Monthly analytics loaded:", data);

    } catch (error) {

        console.error("Monthly analytics error:", error);

        chart.innerHTML = `
            <div class="chart-loading">
                Unable to load monthly analytics.
            </div>
        `;

    }

}


function renderMonthlyChart(data) {

    const chart = document.getElementById("monthlyChart");

    if (!chart) {
        return;
    }

    const monthNames = [
        "Jan", "Feb", "Mar", "Apr",
        "May", "Jun", "Jul", "Aug",
        "Sep", "Oct", "Nov", "Dec"
    ];

    const monthlyCounts = Array(12).fill(0);

    if (Array.isArray(data)) {

        data.forEach(item => {

            const monthNumber = Number(item.monthNumber);
            const monthIndex = monthNumber - 1;

            if (monthIndex >= 0 && monthIndex < 12) {

                monthlyCounts[monthIndex] =
                    Number(item.count || 0);

            }

        });

    }

    const maxValue = Math.max(...monthlyCounts, 0);

    const axisMaximum = maxValue === 0
        ? 5
        : Math.ceil(maxValue / 5) * 5 || maxValue;

    const yAxis = document.createElement("div");

    yAxis.className = "chart-y-axis";

    for (let i = 4; i >= 0; i--) {

        const label = document.createElement("span");

        label.textContent = Math.round(axisMaximum * i / 4);

        yAxis.appendChild(label);

    }

    const barsArea = document.createElement("div");

    barsArea.className = "chart-bars-area";

    monthlyCounts.forEach((count, index) => {

        const column = document.createElement("div");

        column.className = "chart-column";

        const barArea = document.createElement("div");

        barArea.className = "chart-bar-area";

        const bar = document.createElement("div");

        bar.className = "chart-bar";

        const height = count === 0
            ? 2
            : Math.max((count / axisMaximum) * 100, 4);

        bar.style.height = `${height}%`;

        bar.dataset.value = count;

        bar.title = `${monthNames[index]}: ${count} complaints`;

        const month = document.createElement("div");

        month.className = "chart-month";

        month.textContent = monthNames[index];

        barArea.appendChild(bar);

        column.appendChild(barArea);

        column.appendChild(month);

        barsArea.appendChild(column);

    });

    chart.innerHTML = "";

    chart.appendChild(yAxis);

    chart.appendChild(barsArea);

}


/* ==========================================
   RECENT COMPLAINTS
========================================== */

async function loadRecentComplaints() {

    const tbody = document.getElementById("recentComplaintsBody");

    if (!tbody) {
        return;
    }

    tbody.innerHTML = `
        <tr>
            <td colspan="5" class="table-message">
                Loading recent complaints...
            </td>
        </tr>
    `;

    try {

        const data = await apiRequest(
            "/api/admin/dashboard/recent-complaints"
        );

        allRecentComplaints = Array.isArray(data) ? data : [];

        renderRecentComplaints(allRecentComplaints);

        console.log("Recent complaints loaded:", allRecentComplaints);

    } catch (error) {

        console.error("Recent complaints error:", error);

        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="table-message">
                    Unable to load recent complaints.
                </td>
            </tr>
        `;

    }

}


function getComplaintStatus(status) {

    const normalized = String(status || "")
        .trim()
        .toUpperCase();

    if (normalized === "PENDING") {

        return {
            text: "Pending",
            className: "pending"
        };

    }

    if (normalized === "IN_PROGRESS") {

        return {
            text: "In Progress",
            className: "in-progress"
        };

    }

    if (normalized === "RESOLVED") {

        return {
            text: "Resolved",
            className: "resolved"
        };

    }

    // NEW: REJECTED STATUS

    if (normalized === "REJECTED") {

        return {
            text: "Rejected",
            className: "rejected"
        };

    }

    return {
        text: status || "Unknown",
        className: "unknown"
    };

}


function formatComplaintDate(dateValue) {

    if (!dateValue) {
        return "N/A";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return String(dateValue);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


function renderRecentComplaints(complaints) {

    const tbody = document.getElementById("recentComplaintsBody");

    const countElement = document.getElementById("complaintCount");

    if (!tbody) {
        return;
    }

    tbody.innerHTML = "";

    if (countElement) {

        countElement.textContent =
            `Showing ${complaints.length} complaint(s)`;

    }

    if (!complaints.length) {

        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="table-message">
                    No complaints found.
                </td>
            </tr>
        `;

        return;

    }

    complaints.forEach(complaint => {

        const row = document.createElement("tr");

        const idCell = document.createElement("td");

        idCell.className = "complaint-id";

        idCell.textContent =
            complaint.id ? `#CS-${complaint.id}` : "N/A";


        const titleCell = document.createElement("td");

        const title = document.createElement("div");

        title.className = "complaint-title";

        title.textContent = complaint.title || "Untitled complaint";

        const subtitle = document.createElement("div");

        subtitle.className = "complaint-subtitle";

        subtitle.textContent = complaint.category || "General";

        titleCell.appendChild(title);

        titleCell.appendChild(subtitle);


        const departmentCell = document.createElement("td");

        departmentCell.textContent =
            complaint.department || "Unassigned";


        const dateCell = document.createElement("td");

        dateCell.textContent =
            formatComplaintDate(complaint.createdAt);


        const statusCell = document.createElement("td");

        const status = getComplaintStatus(complaint.status);

        const badge = document.createElement("span");

        badge.className = `status-badge ${status.className}`;

        badge.textContent = status.text;

        statusCell.appendChild(badge);


        row.appendChild(idCell);

        row.appendChild(titleCell);

        row.appendChild(departmentCell);

        row.appendChild(dateCell);

        row.appendChild(statusCell);

        tbody.appendChild(row);

    });

}


/* ==========================================
   COMPLAINT SEARCH
========================================== */

function initializeComplaintSearch() {

    const searchInput = document.getElementById("complaintSearch");

    if (!searchInput) {
        return;
    }

    searchInput.addEventListener("input", () => {

        const searchValue = searchInput.value
            .toLowerCase()
            .trim();

        const filteredComplaints = allRecentComplaints.filter(complaint => {

            const searchableText = [

                complaint.id,
                complaint.title,
                complaint.category,
                complaint.department,
                complaint.status

            ].join(" ").toLowerCase();

            return searchableText.includes(searchValue);

        });

        renderRecentComplaints(filteredComplaints);

    });

}


/* ==========================================
   DEPARTMENT PERFORMANCE
========================================== */

function getDepartmentIcon(departmentName) {

    const name = String(departmentName || "").toLowerCase();

    if (name.includes("road") || name.includes("transport")) {

        return {
            icon: "construction",
            className: "road"
        };

    }

    if (name.includes("water")) {

        return {
            icon: "droplets",
            className: "water"
        };

    }

    if (name.includes("electric")) {

        return {
            icon: "zap",
            className: "electricity"
        };

    }

    if (name.includes("sanitation") || name.includes("waste")) {

        return {
            icon: "trash-2",
            className: "sanitation"
        };

    }

    return {
        icon: "building-2",
        className: "general"
    };

}


async function loadDepartmentPerformance() {

    const departmentList = document.getElementById("departmentList");

    if (!departmentList) {
        return;
    }

    departmentList.innerHTML = `
        <div class="department-loading">
            Loading department performance...
        </div>
    `;

    try {

        const data = await apiRequest(
            "/api/admin/dashboard/department-complaints"
        );

        renderDepartmentPerformance(data);

        console.log("Department performance loaded:", data);

    } catch (error) {

        console.error("Department performance error:", error);

        departmentList.innerHTML = `
            <div class="department-empty">
                Unable to load department performance.
            </div>
        `;

    }

}


function renderDepartmentPerformance(data) {

    const departmentList = document.getElementById("departmentList");

    if (!departmentList) {
        return;
    }

    departmentList.innerHTML = "";

    if (!Array.isArray(data) || data.length === 0) {

        departmentList.innerHTML = `
            <div class="department-empty">
                No department complaints available.
            </div>
        `;

        return;

    }

    const highestCount = Math.max(
        ...data.map(item => Number(item.complaintCount || 0))
    );

    const totalCount = data.reduce(
        (sum, item) => sum + Number(item.complaintCount || 0),
        0
    );

    data.forEach(item => {

        const departmentName = item.department || "Unassigned";

        const count = Number(item.complaintCount || 0);

        const percentage = totalCount > 0
            ? (count / totalCount) * 100
            : 0;

        const iconInfo = getDepartmentIcon(departmentName);

        const card = document.createElement("article");

        card.className = "department-card";


        const top = document.createElement("div");

        top.className = "department-top";


        const info = document.createElement("div");

        info.className = "department-info";


        const icon = document.createElement("div");

        icon.className =
            `department-icon ${iconInfo.className}`;

        icon.dataset.icon = iconInfo.icon;


        const textContainer = document.createElement("div");

        const heading = document.createElement("h4");

        heading.textContent = departmentName;

        const subtitle = document.createElement("p");

        subtitle.textContent = "Complaint distribution";

        textContainer.appendChild(heading);

        textContainer.appendChild(subtitle);

        info.appendChild(icon);

        info.appendChild(textContainer);


        const countElement = document.createElement("div");

        countElement.className = "department-count";

        countElement.textContent = `${count} complaints`;


        top.appendChild(info);

        top.appendChild(countElement);


        const track = document.createElement("div");

        track.className = "department-progress-track";


        const progress = document.createElement("div");

        progress.className = "department-progress";

        progress.style.width = `${percentage}%`;


        track.appendChild(progress);


        const bottom = document.createElement("div");

        bottom.className = "department-bottom";


        const percentageText = document.createElement("span");

        percentageText.textContent =
            `${Math.round(percentage)}% of total complaints`;


        bottom.appendChild(percentageText);


        if (count === highestCount && count > 0) {

            const highest = document.createElement("span");

            highest.className = "highest-badge";

            highest.textContent = "HIGHEST";

            bottom.appendChild(highest);

        }


        card.appendChild(top);

        card.appendChild(track);

        card.appendChild(bottom);

        departmentList.appendChild(card);

        renderIcons();

    });

}


/* ==========================================
   MOBILE SIDEBAR
========================================== */

function initializeSidebar() {

    const sidebar = document.getElementById("sidebar");
    const toggle = document.getElementById("menuToggle");
    const overlay = document.getElementById("sidebarOverlay");

    if (!sidebar || !toggle || !overlay) {
        return;
    }

    function closeSidebar() {

        sidebar.classList.remove("open");

        overlay.classList.remove("show");

    }

    toggle.addEventListener("click", () => {

        sidebar.classList.toggle("open");

        overlay.classList.toggle("show");

    });

    overlay.addEventListener("click", closeSidebar);

    document.querySelectorAll(".sidebar .nav-link").forEach(link => {

        link.addEventListener("click", () => {

            if (window.innerWidth <= 900) {

                closeSidebar();

            }

        });

    });

}


/* ==========================================
   SECURE LOGOUT
========================================== */

function openLogoutModal() {

    document.getElementById("logoutModal")
        ?.classList.add("show");

}


function closeLogoutModal() {

    document.getElementById("logoutModal")
        ?.classList.remove("show");

}


async function logoutAdmin() {

    const csrfToken = getCsrfToken();

    if (!csrfToken) {

        showToast("Security token missing. Please refresh and try again.");

        return;

    }

    const logoutButton = document.getElementById("confirmLogout");

    if (!logoutButton) {
        return;
    }

    logoutButton.disabled = true;

    logoutButton.textContent = "Logging out...";

    try {

        await apiRequest("/api/auth/logout", {
            method: "POST",
            headers: {
                "X-XSRF-TOKEN": csrfToken
            }
        });

        window.location.replace("login.html");

    } catch (error) {

        console.error("Logout error:", error);

        showToast("Unable to logout. Please try again.");

        logoutButton.disabled = false;

        logoutButton.textContent = "Logout";

    }

}


function initializeLogout() {

    document.getElementById("logoutButton")
        ?.addEventListener("click", openLogoutModal);

    document.getElementById("sidebarLogout")
        ?.addEventListener("click", openLogoutModal);

    document.getElementById("cancelLogout")
        ?.addEventListener("click", closeLogoutModal);

    document.getElementById("confirmLogout")
        ?.addEventListener("click", logoutAdmin);

    document.getElementById("logoutModal")
        ?.addEventListener("click", event => {

            if (event.target.id === "logoutModal") {

                closeLogoutModal();

            }

        });

}


/* ==========================================
   REFRESH BUTTON
========================================== */

function initializeRefresh() {

    document.getElementById("refreshComplaints")
        ?.addEventListener("click", async () => {

            await loadRecentComplaints();

            await loadDashboardStatistics();

            await loadDepartmentPerformance();

            showToast("Dashboard data refreshed.");

        });

}


/* ==========================================
   INITIALIZE DASHBOARD
========================================== */

async function initializeDashboard() {

    renderIcons();

    initializeDate();

    initializeYearSelector();

    initializeComplaintSearch();

    initializeSidebar();

    initializeLogout();

    initializeRefresh();

    const authenticated = await checkAdminAuthentication();

    if (!authenticated) {
        return;
    }

    await loadDashboardStatistics();

    const yearSelector = document.getElementById("yearSelector");

    if (yearSelector) {

        await loadMonthlyAnalytics(yearSelector.value);

    }

    await loadRecentComplaints();

    await loadDepartmentPerformance();

    console.log("CivicSphere Admin Dashboard initialized.");

}


/* ==========================================
   START APPLICATION
========================================== */

document.addEventListener("DOMContentLoaded", initializeDashboard);