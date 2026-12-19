
"use strict";

/* =====================================================
   CONFIGURATION
===================================================== */

const API_URL = "https://civicsphere-sqfd.onrender.com";

let allDepartments = [];
let toastTimeout = null;
let isSavingDepartment = false;
let isChangingStatus = false;


/* =====================================================
   ICON LIBRARY
===================================================== */

const iconLibrary = {

    landmark: '<path d="m3 10 9-7 9 7"/><path d="M4 10h16"/><path d="M5 10v9M9 10v9M15 10v9M19 10v9"/><path d="M3 21h18"/>',

    "layout-dashboard": '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',

    "clipboard-list": '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2"/><path d="M9 10h6M9 14h6M9 18h3"/>',

    "building-2": '<path d="M6 22V3h12v19"/><path d="M3 22h18"/><path d="M10 7h1M14 7h1M10 11h1M14 11h1M10 15h1M14 15h1"/>',

    "chart-no-axes-combined": '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 4 6-7"/>',

    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20"/><path d="M12 2a15 15 0 0 0 0 20"/>',

    "log-out": '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',

    "shield-check": '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11"/><path d="m9 12 2 2 4-4"/>',

    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',

    "user-round": '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',

    plus: '<path d="M12 5v14M5 12h14"/>',

    "check-circle-2": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',

    "pause-circle": '<circle cx="12" cy="12" r="10"/><path d="M10 9v6M14 9v6"/>',

    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',

    "refresh-cw": '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12"/><path d="M18.4 15a7 7 0 0 1-11.6 2L4 12"/>',

    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',

    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',

    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/>',

    power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>',

    "alert-circle": '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>'
};


/* =====================================================
   RENDER ICONS
===================================================== */

function renderIcons() {

    document.querySelectorAll("[data-icon]").forEach(element => {

        const iconName = element.dataset.icon;
        const paths = iconLibrary[iconName];

        if (!paths) return;

        element.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg"
                 width="20"
                 height="20"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.8"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                ${paths}
            </svg>
        `;

    });

}


/* =====================================================
   COMMON HELPERS
===================================================== */

function escapeHtml(value) {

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


function showToast(message, type = "success") {

    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toastMessage");
    const toastIcon = toast?.querySelector(".toast-icon");

    if (!toast || !toastMessage) return;

    clearTimeout(toastTimeout);

    toastMessage.textContent = message;

    toast.classList.remove("success", "error", "warning");

    toast.classList.add(type);

    if (toastIcon) {

        toastIcon.dataset.icon =
            type === "error"
                ? "alert-circle"
                : type === "warning"
                    ? "info"
                    : "check-circle-2";

        renderIcons();

    }

    toast.classList.add("show");

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);

}


function initializeDate() {

    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

}


/* =====================================================
   CSRF TOKEN
===================================================== */

function getCsrfCookie() {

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

        throw new Error("Unable to initialize security token.");

    }

    token = getCsrfCookie();

    if (!token) {

        throw new Error("Security token was not received. Please refresh the page.");

    }

    return token;

}


/* =====================================================
   API REQUEST HANDLER
===================================================== */

async function apiRequest(url, options = {}) {

    const method = (options.method || "GET").toUpperCase();

    const headers = {
        "Accept": "application/json",
        ...(options.headers || {})
    };

    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {

        headers["X-XSRF-TOKEN"] = await ensureCsrfToken();

    }

    const response = await fetch(`${API_URL}${url}`, {

        ...options,

        method,

        credentials: "include",

        headers

    });

    if (response.status === 401 || response.status === 403) {

        let message = "Your session has expired or access is denied.";

        try {

            const data = await response.json();

            message = data.message || message;

        } catch (error) {
            // Use default message.
        }

        if (response.status === 401) {

            window.location.href = "login.html";

        }

        throw new Error(message);

    }

    if (!response.ok) {

        let message = `Request failed. HTTP ${response.status}`;

        try {

            const data = await response.json();

            message = data.message || data.error || message;

        } catch (error) {
            // Use default message.
        }

        throw new Error(message);

    }

    if (response.status === 204) {
        return null;
    }

    const responseText = await response.text();

    if (!responseText) {
        return null;
    }

    try {
        return JSON.parse(responseText);
    } catch (error) {
        return responseText;
    }

}


/* =====================================================
   ADMIN AUTHENTICATION
===================================================== */

async function checkAdminAuthentication() {

    try {

        const authData = await apiRequest("/api/auth/status");

        if (
            !authData ||
            !authData.authenticated ||
            authData.role !== "ROLE_ADMIN"
        ) {

            showToast("Administrator access required.", "error");

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

            return false;

        }

        await loadAdminProfile();

        return true;

    } catch (error) {

        console.error("Authentication error:", error);

        showToast("Please log in using an administrator account.", "error");

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1200);

        return false;

    }

}


async function loadAdminProfile() {

    try {

        const profile = await apiRequest("/api/auth/profile");

        const adminName = document.getElementById("adminName");

        if (adminName && profile) {

            adminName.textContent =
                profile.fullName ||
                profile.name ||
                profile.email ||
                "Administrator";

        }

    } catch (error) {

        console.warn("Unable to load administrator profile:", error);

    }

}


/* =====================================================
   DEPARTMENT STATISTICS
===================================================== */

async function loadDepartmentStatistics() {

    try {

        const statistics = await apiRequest(
            "/api/admin/departments/statistics"
        );

        document.getElementById("totalDepartments").textContent =
            statistics.totalDepartments ?? 0;

        document.getElementById("activeDepartments").textContent =
            statistics.activeDepartments ?? 0;

        document.getElementById("inactiveDepartments").textContent =
            statistics.inactiveDepartments ?? 0;

        const headCount = allDepartments.filter(department => {

            return department.headName &&
                department.headName.trim() !== "";

        }).length;

        document.getElementById("departmentHeads").textContent =
            headCount;

    } catch (error) {

        console.error("Statistics error:", error);

        showToast("Unable to load department statistics.", "error");

    }

}


/* =====================================================
   LOAD DEPARTMENTS
===================================================== */

async function loadDepartments() {

    const tableBody = document.getElementById("departmentTableBody");

    tableBody.innerHTML = `
        <tr>
            <td colspan="6" class="table-message">
                Loading departments...
            </td>
        </tr>
    `;

    try {

        const departments = await apiRequest(
            "/api/admin/departments"
        );

        allDepartments = Array.isArray(departments)
            ? departments
            : [];

        allDepartments.sort((a, b) => {

            return (a.name || "").localeCompare(b.name || "");

        });

        renderDepartments();

        await loadDepartmentStatistics();

    } catch (error) {

        console.error("Department loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="table-message">
                    Unable to load departments.
                </td>
            </tr>
        `;

        document.getElementById("departmentCount").textContent =
            "Unable to load departments";

        showToast(error.message, "error");

    }

}


/* =====================================================
   RENDER DEPARTMENTS
===================================================== */

function renderDepartments() {

    const tableBody = document.getElementById("departmentTableBody");

    const countElement = document.getElementById("departmentCount");

    const searchText = document
        .getElementById("departmentSearch")
        .value.trim()
        .toLowerCase();

    const selectedStatus = document
        .getElementById("departmentStatusFilter")
        .value;

    const filteredDepartments = allDepartments.filter(department => {

        const searchableText = [

            department.name,
            department.description,
            department.headName,
            department.contactEmail,
            department.contactNumber

        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchText);

        const matchesStatus =
            selectedStatus === "ALL" ||
            (selectedStatus === "ACTIVE" && department.active === true) ||
            (selectedStatus === "INACTIVE" && department.active === false);

        return matchesSearch && matchesStatus;

    });

    if (filteredDepartments.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="table-message">
                    No departments found.
                </td>
            </tr>
        `;

        countElement.textContent = "Showing 0 departments";

        return;

    }

    tableBody.innerHTML = "";

    filteredDepartments.forEach(department => {

        const row = document.createElement("tr");

        const statusBadge = department.active
            ? `<span class="status-badge active">Active</span>`
            : `<span class="status-badge inactive">Inactive</span>`;

        const toggleButton = department.active
            ? `
                <button type="button"
                    class="action-button deactivate"
                    data-action="toggle"
                    data-id="${escapeHtml(department.id)}"
                    title="Deactivate department"
                    aria-label="Deactivate department">
                    <span data-icon="power"></span>
                </button>
              `
            : `
                <button type="button"
                    class="action-button activate"
                    data-action="toggle"
                    data-id="${escapeHtml(department.id)}"
                    title="Activate department"
                    aria-label="Activate department">
                    <span data-icon="check-circle-2"></span>
                </button>
              `;

        row.innerHTML = `

            <td>
                <div class="department-name-cell">

                    <div class="department-table-icon">
                        <span data-icon="building-2"></span>
                    </div>

                    <div>
                        <strong class="department-name-text">
                            ${escapeHtml(department.name)}
                        </strong>

                        <p class="department-description-text">
                            ${escapeHtml(department.description || "No description provided")}
                        </p>
                    </div>

                </div>
            </td>

            <td class="head-cell">
                ${escapeHtml(department.headName || "Not assigned")}
            </td>

            <td class="email-cell">
                ${escapeHtml(department.contactEmail || "Not provided")}
            </td>

            <td class="phone-cell">
                ${escapeHtml(department.contactNumber || "Not provided")}
            </td>

            <td>
                ${statusBadge}
            </td>

            <td>
                <div class="action-buttons">

                    <button type="button"
                        class="action-button edit"
                        data-action="edit"
                        data-id="${escapeHtml(department.id)}"
                        title="Edit department"
                        aria-label="Edit department">
                        <span data-icon="edit"></span>
                    </button>

                    ${toggleButton}

                </div>
            </td>

        `;

        tableBody.appendChild(row);

    });

    countElement.textContent =
        `Showing ${filteredDepartments.length} of ${allDepartments.length} departments`;

    renderIcons();

}


/* =====================================================
   MODAL HELPERS
===================================================== */

function showModal(modalId) {

    const modal = document.getElementById(modalId);

    if (!modal) return;

    modal.classList.add("show");

}


function hideModal(modalId) {

    const modal = document.getElementById(modalId);

    if (!modal) return;

    modal.classList.remove("show");

}


/* =====================================================
   ADD DEPARTMENT
===================================================== */

function openAddDepartmentModal() {

    if (isSavingDepartment) return;

    document.getElementById("departmentForm").reset();

    document.getElementById("departmentId").value = "";

    document.getElementById("departmentModalTitle").textContent =
        "Add Department";

    document.getElementById("departmentModalDescription").textContent =
        "Enter the department information below.";

    document.getElementById("saveDepartmentButton").textContent =
        "Save Department";

    showModal("departmentModal");

    document.getElementById("departmentName").focus();

}


/* =====================================================
   EDIT DEPARTMENT
===================================================== */

function openEditDepartmentModal(id) {

    if (isSavingDepartment) return;

    const department = allDepartments.find(item => {

        return String(item.id) === String(id);

    });

    if (!department) {

        showToast("Department not found.", "error");

        return;

    }

    document.getElementById("departmentId").value =
        department.id;

    document.getElementById("departmentName").value =
        department.name || "";

    document.getElementById("departmentDescription").value =
        department.description || "";

    document.getElementById("departmentHead").value =
        department.headName || "";

    document.getElementById("departmentEmail").value =
        department.contactEmail || "";

    document.getElementById("departmentPhone").value =
        department.contactNumber || "";

    document.getElementById("departmentModalTitle").textContent =
        "Edit Department";

    document.getElementById("departmentModalDescription").textContent =
        "Update the department information below.";

    document.getElementById("saveDepartmentButton").textContent =
        "Update Department";

    showModal("departmentModal");

    document.getElementById("departmentName").focus();

}


function closeDepartmentModal() {

    if (isSavingDepartment) return;

    hideModal("departmentModal");

}


/* =====================================================
   FORM VALIDATION
===================================================== */

function validateDepartmentForm() {

    const name = document.getElementById("departmentName").value.trim();

    const description =
        document.getElementById("departmentDescription").value.trim();

    const headName =
        document.getElementById("departmentHead").value.trim();

    const email =
        document.getElementById("departmentEmail").value.trim();

    const phone =
        document.getElementById("departmentPhone").value.trim();

    if (!name) {

        showToast("Department name is required.", "warning");

        document.getElementById("departmentName").focus();

        return false;

    }

    if (name.length > 100) {

        showToast("Department name cannot exceed 100 characters.", "warning");

        return false;

    }

    if (description.length > 500) {

        showToast("Description cannot exceed 500 characters.", "warning");

        return false;

    }

    if (headName.length > 100) {

        showToast("Department head cannot exceed 100 characters.", "warning");

        return false;

    }

    if (
        email &&
        !/^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)
    ) {

        showToast("Please enter a valid email address.", "warning");

        document.getElementById("departmentEmail").focus();

        return false;

    }

    if (email.length > 100) {

        showToast("Email cannot exceed 100 characters.", "warning");

        return false;

    }

    if (phone && !/^[0-9+()\- ]+$/.test(phone)) {

        showToast("Please enter a valid contact number.", "warning");

        document.getElementById("departmentPhone").focus();

        return false;

    }

    if (phone.length > 20) {

        showToast("Contact number cannot exceed 20 characters.", "warning");

        return false;

    }

    return true;

}


/* =====================================================
   SAVE DEPARTMENT
===================================================== */

async function saveDepartment(event) {

    event.preventDefault();

    if (isSavingDepartment) return;

    if (!validateDepartmentForm()) return;

    const departmentId =
        document.getElementById("departmentId").value;

    const departmentData = {

        name: document.getElementById("departmentName").value.trim(),

        description:
            document.getElementById("departmentDescription").value.trim(),

        headName:
            document.getElementById("departmentHead").value.trim(),

        contactEmail:
            document.getElementById("departmentEmail").value.trim(),

        contactNumber:
            document.getElementById("departmentPhone").value.trim()

    };

    const saveButton =
        document.getElementById("saveDepartmentButton");

    isSavingDepartment = true;

    saveButton.disabled = true;

    saveButton.textContent = "Saving...";

    try {

        if (departmentId) {

            await apiRequest(
                `/api/admin/departments/${departmentId}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(departmentData)
                }
            );

            showToast("Department updated successfully.");

        } else {

            await apiRequest(
                "/api/admin/departments",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(departmentData)
                }
            );

            showToast("Department created successfully.");

        }

        hideModal("departmentModal");

        document.getElementById("departmentForm").reset();

        await loadDepartments();

    } catch (error) {

        console.error("Save department error:", error);

        showToast(error.message || "Unable to save department.", "error");

    } finally {

        isSavingDepartment = false;

        saveButton.disabled = false;

        saveButton.textContent = departmentId
            ? "Update Department"
            : "Save Department";

    }

}


/* =====================================================
   ACTIVATE / DEACTIVATE
===================================================== */

async function toggleDepartmentStatus(id) {

    if (isChangingStatus) return;

    const department = allDepartments.find(item => {

        return String(item.id) === String(id);

    });

    if (!department) {

        showToast("Department not found.", "error");

        return;

    }

    const currentlyActive = department.active === true;

    const action = currentlyActive ? "deactivate" : "activate";

    const confirmed = confirm(
        `Are you sure you want to ${action} ${department.name}?`
    );

    if (!confirmed) return;

    isChangingStatus = true;

    try {

        await apiRequest(
            `/api/admin/departments/${id}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    active: !currentlyActive
                })
            }
        );

        showToast(
            `Department ${currentlyActive ? "deactivated" : "activated"} successfully.`
        );

        await loadDepartments();

    } catch (error) {

        console.error("Department status error:", error);

        showToast(
            error.message || "Unable to update department status.",
            "error"
        );

    } finally {

        isChangingStatus = false;

    }

}


/* =====================================================
   TABLE ACTIONS
===================================================== */

function initializeDepartmentTableActions() {

    const tableBody = document.getElementById("departmentTableBody");

    tableBody.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const action = button.dataset.action;

        const id = button.dataset.id;

        if (action === "edit") {

            openEditDepartmentModal(id);

        } else if (action === "toggle") {

            toggleDepartmentStatus(id);

        }

    });

}


/* =====================================================
   SEARCH AND FILTER
===================================================== */

function initializeSearchAndFilter() {

    const searchInput =
        document.getElementById("departmentSearch");

    const statusFilter =
        document.getElementById("departmentStatusFilter");

    searchInput.addEventListener("input", renderDepartments);

    statusFilter.addEventListener("change", renderDepartments);

}


/* =====================================================
   MOBILE SIDEBAR
   Matches CSS: .sidebar.open
   Matches CSS: .sidebar-overlay.show
===================================================== */

function initializeSidebar() {

    const menuToggle = document.getElementById("menuToggle");

    const sidebar = document.getElementById("sidebar");

    const overlay = document.getElementById("sidebarOverlay");

    if (!menuToggle || !sidebar || !overlay) return;

    function closeSidebar() {

        sidebar.classList.remove("open");

        overlay.classList.remove("show");

    }

    menuToggle.addEventListener("click", () => {

        sidebar.classList.toggle("open");

        overlay.classList.toggle("show");

    });

    overlay.addEventListener("click", closeSidebar);

    document.querySelectorAll(".sidebar-navigation a").forEach(link => {

        link.addEventListener("click", closeSidebar);

    });

    document.querySelectorAll(".sidebar-navigation button").forEach(button => {

        button.addEventListener("click", closeSidebar);

    });

}


/* =====================================================
   LOGOUT
===================================================== */

function initializeLogout() {

    const logoutButton = document.getElementById("logoutButton");

    const sidebarLogout = document.getElementById("sidebarLogout");

    const cancelLogout = document.getElementById("cancelLogout");

    const confirmLogout = document.getElementById("confirmLogout");

    logoutButton?.addEventListener("click", () => {

        showModal("logoutModal");

    });

    sidebarLogout?.addEventListener("click", () => {

        showModal("logoutModal");

    });

    cancelLogout?.addEventListener("click", () => {

        hideModal("logoutModal");

    });

    confirmLogout?.addEventListener("click", performLogout);

}


async function performLogout() {

    const confirmButton = document.getElementById("confirmLogout");

    confirmButton.disabled = true;

    confirmButton.textContent = "Logging out...";

    try {

        await apiRequest("/api/auth/logout", {
            method: "POST"
        });

    } catch (error) {

        console.error("Logout error:", error);

    } finally {

        window.location.href = "login.html";

    }

}


/* =====================================================
   EVENT LISTENERS
===================================================== */

function initializeEvents() {

    document.getElementById("addDepartmentButton")
        ?.addEventListener("click", openAddDepartmentModal);

    document.getElementById("closeDepartmentModal")
        ?.addEventListener("click", closeDepartmentModal);

    document.getElementById("cancelDepartment")
        ?.addEventListener("click", closeDepartmentModal);

    document.getElementById("departmentForm")
        ?.addEventListener("submit", saveDepartment);

    document.getElementById("refreshDepartments")
        ?.addEventListener("click", async () => {

            const button = document.getElementById("refreshDepartments");

            button.disabled = true;

            try {

                await loadDepartments();

            } finally {

                button.disabled = false;

            }

        });

    document.getElementById("departmentModal")
        ?.addEventListener("click", event => {

            if (event.target.id === "departmentModal") {

                closeDepartmentModal();

            }

        });

    document.getElementById("logoutModal")
        ?.addEventListener("click", event => {

            if (event.target.id === "logoutModal") {

                hideModal("logoutModal");

            }

        });

    initializeDepartmentTableActions();

}


/* =====================================================
   INITIALIZE PAGE
===================================================== */

async function initializeDepartmentsPage() {

    renderIcons();

    initializeDate();

    initializeSidebar();

    initializeLogout();

    initializeEvents();

    initializeSearchAndFilter();

    const authenticated = await checkAdminAuthentication();

    if (!authenticated) return;

    await loadDepartments();

}


/* =====================================================
   PAGE LOAD
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    initializeDepartmentsPage();

});
