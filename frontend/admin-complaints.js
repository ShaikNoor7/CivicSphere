"use strict";

/* ==========================================
   CIVICSPHERE - ADMIN COMPLAINT MANAGEMENT
========================================== */

const API_URL = "https://civicsphere-sqfd.onrender.com";

let allComplaints = [];
let activeDepartments = [];
let selectedComplaint = null;

let currentPage = 1;
let pageSize = 10;

let toastTimeout;


/* ==========================================
   DOM ELEMENTS
========================================== */

const complaintsTableBody =
    document.getElementById("complaintsTableBody");

const searchInput =
    document.getElementById("searchInput");

const statusFilter =
    document.getElementById("statusFilter");

const departmentFilter =
    document.getElementById("departmentFilter");

const categoryFilter =
    document.getElementById("categoryFilter");

const fromDateFilter =
    document.getElementById("fromDateFilter");

const toDateFilter =
    document.getElementById("toDateFilter");

const pageSizeSelect =
    document.getElementById("pageSize");


/* ==========================================
   INITIALIZATION
========================================== */

document.addEventListener("DOMContentLoaded", async () => {

    const authorized = await checkAdminAccess();

    if (!authorized) return;

    setupEventListeners();

    setupRejectionReasonField();

    await loadActiveDepartments();

    await loadComplaints();

});


/* ==========================================
   AUTHENTICATION CHECK
========================================== */

async function checkAdminAccess() {

    try {

        const response = await fetch(
            `${API_URL}/api/auth/status`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {

            window.location.href = "login.html";

            return false;
        }

        const data = await response.json();

        if (
            !data.authenticated ||
            data.role !== "ROLE_ADMIN"
        ) {

            window.location.href = "login.html";

            return false;
        }

        const adminName =
            document.getElementById("adminName");

        if (adminName) {

            adminName.textContent =
                data.email || "Administrator";
        }

        return true;

    } catch (error) {

        console.error("Authentication error:", error);

        window.location.href = "login.html";

        return false;
    }
}


/* ==========================================
   EVENT LISTENERS
========================================== */

function setupEventListeners() {

    searchInput?.addEventListener(
        "input",
        handleFilterChange
    );

    statusFilter?.addEventListener(
        "change",
        handleFilterChange
    );

    departmentFilter?.addEventListener(
        "change",
        handleFilterChange
    );

    categoryFilter?.addEventListener(
        "change",
        handleFilterChange
    );

    fromDateFilter?.addEventListener(
        "change",
        handleFilterChange
    );

    toDateFilter?.addEventListener(
        "change",
        handleFilterChange
    );

    pageSizeSelect?.addEventListener(
        "change",
        function () {

            pageSize = Number(this.value) || 10;

            currentPage = 1;

            filterComplaints();

        }
    );

    document.getElementById("previousPage")
        ?.addEventListener("click", () => {

            if (currentPage > 1) {

                currentPage--;

                filterComplaints();
            }

        });

    document.getElementById("nextPage")
        ?.addEventListener("click", () => {

            const totalPages = getTotalPages();

            if (currentPage < totalPages) {

                currentPage++;

                filterComplaints();
            }

        });

    document.getElementById("refreshButton")
        ?.addEventListener("click", async () => {

            currentPage = 1;

            await loadActiveDepartments();

            await loadComplaints();

        });

    document.getElementById("clearFilters")
        ?.addEventListener("click", clearFilters);

    document.getElementById("closeComplaintModal")
        ?.addEventListener("click", closeComplaintModal);

    document.getElementById("cancelLogout")
        ?.addEventListener("click", closeLogoutModal);

    document.getElementById("confirmLogout")
        ?.addEventListener("click", logoutAdmin);

    document.getElementById("logoutButton")
        ?.addEventListener("click", openLogoutModal);

    /*
       Use the form submit event only.

       This avoids duplicate API requests that can occur
       when both the button click and form submit events
       call updateComplaint().
    */

    document.getElementById("updateComplaintForm")
        ?.addEventListener("submit", function (event) {

            event.preventDefault();

            updateComplaint();

        });

    document.getElementById("complaintModal")
        ?.addEventListener("click", function (event) {

            if (event.target === this) {

                closeComplaintModal();
            }

        });

    document.getElementById("logoutModal")
        ?.addEventListener("click", function (event) {

            if (event.target === this) {

                closeLogoutModal();
            }

        });

    document.getElementById("menuToggle")
        ?.addEventListener("click", toggleSidebar);

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            closeComplaintModal();

            closeLogoutModal();

            closeSidebar();
        }

    });

}


/* ==========================================
   HANDLE FILTER CHANGE
========================================== */

function handleFilterChange() {

    currentPage = 1;

    filterComplaints();

}


/* ==========================================
   SIDEBAR
========================================== */

function toggleSidebar() {

    document.getElementById("sidebar")
        ?.classList.toggle("open");

}


function closeSidebar() {

    document.getElementById("sidebar")
        ?.classList.remove("open");

}


/* ==========================================
   REJECTION REASON FIELD
========================================== */

function setupRejectionReasonField() {

    const statusSelect =
        document.getElementById("updateStatus");

    if (!statusSelect) return;

    statusSelect.addEventListener(
        "change",
        updateRejectionFieldDisplay
    );

    updateRejectionFieldDisplay();

}


function updateRejectionFieldDisplay() {

    const statusSelect =
        document.getElementById("updateStatus");

    const remarksLabel =
        document.querySelector(
            'label[for="updateRemarks"]'
        );

    const remarksInput =
        document.getElementById("updateRemarks");

    const remarksHelp =
        remarksInput?.parentElement?.querySelector("small");

    if (
        !statusSelect ||
        !remarksLabel ||
        !remarksInput
    ) return;

    const isRejected =
        statusSelect.value === "REJECTED";

    remarksLabel.textContent = isRejected
        ? "Rejection Reason *"
        : "Admin Remarks";

    remarksInput.placeholder = isRejected
        ? "Explain clearly why this complaint is being rejected..."
        : "Enter remarks about the complaint update...";

    remarksInput.required = isRejected;

    if (remarksHelp) {

        remarksHelp.textContent = isRejected
            ? "A rejection reason is mandatory. Maximum 1000 characters."
            : "Optional. Maximum 1000 characters.";

    }

    remarksInput.style.borderColor =
        isRejected ? "#D96B5F" : "";

}


/* ==========================================
   LOAD ACTIVE DEPARTMENTS
========================================== */

async function loadActiveDepartments() {

    try {

        const response = await fetch(
            `${API_URL}/api/admin/departments/active`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {

            throw new Error(
                "Unable to load active departments."
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {

            throw new Error(
                "Invalid department response."
            );
        }

        activeDepartments = data
            .filter(department =>
                department &&
                department.name &&
                department.active !== false
            )
            .sort((a, b) =>
                a.name.localeCompare(b.name)
            );

        populateDepartmentFilter();

        if (selectedComplaint) {

            populateAssignmentDropdown(
                selectedComplaint.department
            );
        }

        console.log(
            "Active departments loaded:",
            activeDepartments
        );

    } catch (error) {

        console.error(
            "Department loading error:",
            error
        );

        activeDepartments = [];

        populateDepartmentFilter();

        showToast(
            "Unable to load departments. Please refresh the page.",
            "error"
        );

    }
}


/* ==========================================
   LOAD ALL COMPLAINTS
========================================== */

async function loadComplaints() {

    try {

        if (complaintsTableBody) {

            complaintsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="loading-cell">
                        Loading complaints...
                    </td>
                </tr>
            `;
        }

        const response = await fetch(
            `${API_URL}/api/admin/complaints`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {

            if (
                response.status === 401 ||
                response.status === 403
            ) {

                showToast(
                    "You are not authorized to access complaints.",
                    "error"
                );

                return;
            }

            throw new Error(
                "Unable to load complaints."
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {

            throw new Error(
                "Invalid complaint response."
            );
        }

        allComplaints = data;

        currentPage = 1;

        updateStatistics();

        populateDepartmentFilter();

        populateCategoryFilter();

        filterComplaints();

        console.log(
            "Complaints loaded:",
            allComplaints
        );

    } catch (error) {

        console.error(
            "Complaint loading error:",
            error
        );

        if (complaintsTableBody) {

            complaintsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="loading-cell">
                        Failed to load complaints. Please refresh.
                    </td>
                </tr>
            `;
        }

        showToast(
            "Failed to load complaints.",
            "error"
        );

    }
}


/* ==========================================
   UPDATE STATISTICS
========================================== */

function updateStatistics() {

    const total = allComplaints.length;

    const pending = allComplaints.filter(
        complaint =>
            complaint.status === "PENDING"
    ).length;

    const inProgress = allComplaints.filter(
        complaint =>
            complaint.status === "IN_PROGRESS"
    ).length;

    const resolved = allComplaints.filter(
        complaint =>
            complaint.status === "RESOLVED"
    ).length;

    setText("totalComplaints", total);

    setText("pendingComplaints", pending);

    setText("inProgressComplaints", inProgress);

    setText("resolvedComplaints", resolved);

    setText("sidebarComplaintCount", total);

}


/* ==========================================
   POPULATE DEPARTMENT FILTER
========================================== */

function populateDepartmentFilter() {

    if (!departmentFilter) return;

    const currentValue = departmentFilter.value;

    const departmentNames = new Set();

    activeDepartments.forEach(department => {

        departmentNames.add(department.name);

    });

    allComplaints.forEach(complaint => {

        if (
            complaint.department &&
            complaint.department.trim() !== ""
        ) {

            departmentNames.add(
                complaint.department.trim()
            );

        }

    });

    const departments = [...departmentNames].sort();

    departmentFilter.innerHTML = `
        <option value="">All Departments</option>
    `;

    departments.forEach(department => {

        const option = document.createElement("option");

        option.value = department;

        option.textContent = department;

        departmentFilter.appendChild(option);

    });

    if (departments.includes(currentValue)) {

        departmentFilter.value = currentValue;
    }

}


/* ==========================================
   POPULATE CATEGORY FILTER
========================================== */

function populateCategoryFilter() {

    if (!categoryFilter) return;

    const currentValue = categoryFilter.value;

    const categoryNames = [
        ...new Set(
            allComplaints
                .map(complaint =>
                    (complaint.category || "").trim()
                )
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    categoryFilter.innerHTML = `
        <option value="">All Categories</option>
    `;

    categoryNames.forEach(category => {

        const option = document.createElement("option");

        option.value = category;

        option.textContent = category;

        categoryFilter.appendChild(option);

    });

    if (categoryNames.includes(currentValue)) {

        categoryFilter.value = currentValue;
    }

}


/* ==========================================
   POPULATE ASSIGNMENT DROPDOWN
========================================== */

function populateAssignmentDropdown(
    currentDepartment = ""
) {

    const updateDepartment =
        document.getElementById("updateDepartment");

    if (!updateDepartment) return;

    const currentValue =
        currentDepartment || updateDepartment.value;

    updateDepartment.innerHTML = `
        <option value="">Select Department</option>
    `;

    const activeNames = activeDepartments.map(
        department => department.name
    );

    if (
        currentValue &&
        !activeNames.includes(currentValue)
    ) {

        const existingOption =
            document.createElement("option");

        existingOption.value = currentValue;

        existingOption.textContent =
            `${currentValue} (Inactive - Existing Assignment)`;

        existingOption.disabled = true;

        existingOption.selected = true;

        updateDepartment.appendChild(existingOption);
    }

    activeDepartments.forEach(department => {

        const option =
            document.createElement("option");

        option.value = department.name;

        option.textContent = department.name;

        updateDepartment.appendChild(option);

    });

    if (
        currentValue &&
        activeNames.includes(currentValue)
    ) {

        updateDepartment.value = currentValue;
    }

}


/* ==========================================
   CLEAR FILTERS
========================================== */

function clearFilters() {

    if (searchInput) {

        searchInput.value = "";
    }

    if (statusFilter) {

        statusFilter.value = "";
    }

    if (departmentFilter) {

        departmentFilter.value = "";
    }

    if (categoryFilter) {

        categoryFilter.value = "";
    }

    if (fromDateFilter) {

        fromDateFilter.value = "";
    }

    if (toDateFilter) {

        toDateFilter.value = "";
    }

    currentPage = 1;

    filterComplaints();

}


/* ==========================================
   PARSE COMPLAINT DATE
========================================== */

/*
   Backend format:

   17 Dec 2026, 04:23 pm

   We parse it manually to avoid browser-dependent
   date parsing problems.
*/

function parseComplaintDate(dateValue) {

    if (!dateValue) return null;

    const value = String(dateValue).trim();

    const match = value.match(
        /^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})(?:,\s*(\d{1,2}):(\d{2})\s*(am|pm))?$/i
    );

    if (!match) {

        console.warn(
            "Unable to parse complaint date:",
            dateValue
        );

        return null;
    }

    const day = Number(match[1]);

    const monthName = match[2].substring(0, 3).toLowerCase();

    const year = Number(match[3]);

    const monthMap = {
        jan: 0,
        feb: 1,
        mar: 2,
        apr: 3,
        may: 4,
        jun: 5,
        jul: 6,
        aug: 7,
        sep: 8,
        oct: 9,
        nov: 10,
        dec: 11
    };

    const month = monthMap[monthName];

    if (month === undefined) return null;

    let hours = Number(match[4] || 0);

    const minutes = Number(match[5] || 0);

    const period = (match[6] || "").toLowerCase();

    if (period === "pm" && hours !== 12) {

        hours += 12;
    }

    if (period === "am" && hours === 12) {

        hours = 0;
    }

    const date = new Date(
        year,
        month,
        day,
        hours,
        minutes
    );

    // Reject invalid calendar dates.

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month ||
        date.getDate() !== day
    ) {

        return null;
    }

    return date;

}


/* ==========================================
   FORMAT DATE AS YYYY-MM-DD
========================================== */

function getDateKey(dateValue) {

    const date = parseComplaintDate(dateValue);

    if (!date) return "";

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


/* ==========================================
   FILTER COMPLAINTS
========================================== */

function filterComplaints() {

    const searchValue =
        searchInput?.value.trim().toLowerCase() || "";

    const selectedStatus =
        statusFilter?.value || "";

    const selectedDepartment =
        departmentFilter?.value || "";

    const selectedCategory =
        categoryFilter?.value || "";

    const fromDate =
        fromDateFilter?.value || "";

    const toDate =
        toDateFilter?.value || "";

    const filteredComplaints =
        allComplaints.filter(complaint => {

            const searchableText = [

                complaint.id,

                complaint.title,

                complaint.citizenName,

                complaint.citizenEmail,

                complaint.category,

                complaint.department,

                complaint.address,

                complaint.city

            ]
                .join(" ")
                .toLowerCase();

            const matchesSearch =
                !searchValue ||
                searchableText.includes(searchValue);

            const matchesStatus =
                !selectedStatus ||
                complaint.status === selectedStatus;

            const matchesDepartment =
                !selectedDepartment ||
                complaint.department === selectedDepartment;

            const matchesCategory =
                !selectedCategory ||
                complaint.category === selectedCategory;

            const complaintDate =
                getDateKey(complaint.createdAt);

            const matchesFromDate =
                !fromDate ||
                (
                    complaintDate &&
                    complaintDate >= fromDate
                );

            const matchesToDate =
                !toDate ||
                (
                    complaintDate &&
                    complaintDate <= toDate
                );

            return (
                matchesSearch &&
                matchesStatus &&
                matchesDepartment &&
                matchesCategory &&
                matchesFromDate &&
                matchesToDate
            );

        });

    // Latest complaints first.

    filteredComplaints.sort((a, b) => {

        const dateA =
            parseComplaintDate(a.createdAt);

        const dateB =
            parseComplaintDate(b.createdAt);

        if (!dateA || !dateB) return 0;

        return dateB - dateA;

    });

    renderComplaints(filteredComplaints);

}


/* ==========================================
   GET TOTAL PAGES
========================================== */

function getTotalPages() {

    const searchValue =
        searchInput?.value.trim().toLowerCase() || "";

    const selectedStatus =
        statusFilter?.value || "";

    const selectedDepartment =
        departmentFilter?.value || "";

    const selectedCategory =
        categoryFilter?.value || "";

    const fromDate =
        fromDateFilter?.value || "";

    const toDate =
        toDateFilter?.value || "";

    const totalFiltered = allComplaints.filter(
        complaint => {

            const searchableText = [

                complaint.id,
                complaint.title,
                complaint.citizenName,
                complaint.citizenEmail,
                complaint.category,
                complaint.department,
                complaint.address,
                complaint.city

            ].join(" ").toLowerCase();

            const matchesSearch =
                !searchValue ||
                searchableText.includes(searchValue);

            const matchesStatus =
                !selectedStatus ||
                complaint.status === selectedStatus;

            const matchesDepartment =
                !selectedDepartment ||
                complaint.department === selectedDepartment;

            const matchesCategory =
                !selectedCategory ||
                complaint.category === selectedCategory;

            const complaintDate =
                getDateKey(complaint.createdAt);

            const matchesFromDate =
                !fromDate ||
                (
                    complaintDate &&
                    complaintDate >= fromDate
                );

            const matchesToDate =
                !toDate ||
                (
                    complaintDate &&
                    complaintDate <= toDate
                );

            return (
                matchesSearch &&
                matchesStatus &&
                matchesDepartment &&
                matchesCategory &&
                matchesFromDate &&
                matchesToDate
            );

        }
    ).length;

    return Math.max(
        1,
        Math.ceil(totalFiltered / pageSize)
    );

}


/* ==========================================
   DISPLAY COMPLAINTS
========================================== */

function renderComplaints(complaints) {

    if (!complaintsTableBody) return;

    const tableContainer =
        document.querySelector(".table-container");

    const emptyState =
        document.getElementById("emptyState");

    const paginationContainer =
        document.getElementById("paginationContainer");

    const resultsCount =
        document.getElementById("resultsCount");

    const totalComplaints =
        complaints.length;

    const totalPages = Math.max(
        1,
        Math.ceil(totalComplaints / pageSize)
    );

    // Keep the page within valid boundaries.

    if (currentPage > totalPages) {

        currentPage = totalPages;
    }

    const startIndex =
        (currentPage - 1) * pageSize;

    const endIndex =
        Math.min(
            startIndex + pageSize,
            totalComplaints
        );

    const pageComplaints =
        complaints.slice(startIndex, endIndex);

    if (resultsCount) {

        resultsCount.textContent =
            `${totalComplaints} complaints`;
    }

    complaintsTableBody.innerHTML = "";

    // Empty state.

    if (totalComplaints === 0) {

        if (tableContainer) {

            tableContainer.hidden = true;
        }

        if (emptyState) {

            emptyState.hidden = false;
        }

        if (paginationContainer) {

            paginationContainer.hidden = true;
        }

        updatePagination(
            0,
            0,
            0,
            1
        );

        return;
    }

    if (tableContainer) {

        tableContainer.hidden = false;
    }

    if (emptyState) {

        emptyState.hidden = true;
    }

    if (paginationContainer) {

        paginationContainer.hidden = false;
    }

    pageComplaints.forEach(complaint => {

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>

                <div class="complaint-cell">

                    <strong>
                        #${Number(complaint.id)} -
                        ${escapeHTML(
                            complaint.title || "Untitled"
                        )}
                    </strong>

                    <span>
                        ${escapeHTML(
                            complaint.category || "General"
                        )}
                    </span>

                </div>

            </td>

            <td>

                <div class="citizen-cell">

                    <strong>
                        ${escapeHTML(
                            complaint.citizenName || "Unknown"
                        )}
                    </strong>

                    <span>
                        ${escapeHTML(
                            complaint.citizenEmail || "Not available"
                        )}
                    </span>

                </div>

            </td>

            <td>

                <div class="department-cell">
                    ${escapeHTML(
                        complaint.department || "Unassigned"
                    )}
                </div>

            </td>

            <td>

                <span class="priority-badge ${
                    getPriorityClass(complaint.priority)
                }">

                    ${escapeHTML(
                        formatPriority(complaint.priority)
                    )}

                </span>

            </td>

            <td>

                <div class="date-cell">
                    ${escapeHTML(
                        complaint.createdAt || "Not available"
                    )}
                </div>

            </td>

            <td>

                <span class="status-badge ${
                    getStatusClass(complaint.status)
                }">

                    ${escapeHTML(
                        formatStatus(complaint.status)
                    )}

                </span>

            </td>

            <td>

                <button
                    type="button"
                    class="view-button"
                    data-id="${Number(complaint.id)}">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8">

                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"></path>

                        <circle cx="12" cy="12" r="3"></circle>

                    </svg>

                    View

                </button>

            </td>

        `;

        complaintsTableBody.appendChild(row);

    });

    // Attach detail button events.

    complaintsTableBody
        .querySelectorAll(".view-button")
        .forEach(button => {

            button.addEventListener("click", () => {

                const complaintId =
                    Number(button.dataset.id);

                openComplaintDetails(complaintId);

            });

        });

    updatePagination(
        startIndex + 1,
        endIndex,
        totalComplaints,
        totalPages
    );

}


/* ==========================================
   UPDATE PAGINATION
========================================== */

function updatePagination(
    start,
    end,
    total,
    totalPages
) {

    const paginationInfo =
        document.getElementById("paginationInfo");

    const currentPageInfo =
        document.getElementById("currentPageInfo");

    const previousButton =
        document.getElementById("previousPage");

    const nextButton =
        document.getElementById("nextPage");

    if (paginationInfo) {

        paginationInfo.textContent =
            `Showing ${start}–${end} of ${total} complaints`;
    }

    if (currentPageInfo) {

        currentPageInfo.textContent =
            `Page ${currentPage} of ${totalPages}`;
    }

    if (previousButton) {

        previousButton.disabled =
            currentPage <= 1;
    }

    if (nextButton) {

        nextButton.disabled =
            currentPage >= totalPages;
    }

}


/* ==========================================
   STATUS CLASS
========================================== */

function getStatusClass(status) {

    switch (status) {

        case "PENDING":
            return "status-pending";

        case "IN_PROGRESS":
            return "status-in-progress";

        case "RESOLVED":
            return "status-resolved";

        case "REJECTED":
            return "status-rejected";

        default:
            return "";
    }

}


/* ==========================================
   PRIORITY CLASS
========================================== */

function getPriorityClass(priority) {

    switch (
        String(priority || "").toUpperCase()
    ) {

        case "CRITICAL":
            return "priority-urgent";

        case "URGENT":
            return "priority-urgent";

        case "HIGH":
            return "priority-high";

        case "MEDIUM":
            return "priority-medium";

        case "LOW":
            return "priority-low";

        default:
            return "priority-low";
    }

}


/* ==========================================
   FORMAT STATUS
========================================== */

function formatStatus(status) {

    if (!status) return "Unknown";

    return status
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, character =>
            character.toUpperCase()
        );

}


/* ==========================================
   FORMAT PRIORITY
========================================== */

function formatPriority(priority) {

    if (!priority) return "Low";

    return String(priority)
        .toLowerCase()
        .replace(/\b\w/g, character =>
            character.toUpperCase()
        );

}


/* ==========================================
   VIEW COMPLAINT DETAILS
========================================== */

function openComplaintDetails(id) {

    selectedComplaint = allComplaints.find(
        complaint =>
            Number(complaint.id) === Number(id)
    );

    if (!selectedComplaint) {

        showToast(
            "Complaint not found.",
            "error"
        );

        return;
    }

    const complaint = selectedComplaint;

    setText(
        "detailComplaintId",
        `#${complaint.id}`
    );

    setText(
        "detailTitle",
        complaint.title
    );

    setText(
        "detailDescription",
        complaint.description
    );

    setText(
        "detailCategory",
        complaint.category
    );

    setText(
        "detailDepartment",
        complaint.department || "Unassigned"
    );

    setText(
        "detailPriority",
        complaint.priority
    );

    setText(
        "detailStatus",
        formatStatus(complaint.status)
    );

    setText(
        "detailCitizenName",
        complaint.citizenName
    );

    setText(
        "detailCitizenEmail",
        complaint.citizenEmail
    );

    setText(
        "detailAddress",
        complaint.address
    );

    setText(
        "detailCity",
        complaint.city
    );

    setText(
        "detailPincode",
        complaint.pincode
    );

    setText(
        "detailLandmark",
        complaint.landmark
    );

    setText(
        "detailCreatedAt",
        complaint.createdAt
    );

    const updateComplaintId =
        document.getElementById("updateComplaintId");

    const updateStatus =
        document.getElementById("updateStatus");

    const updateRemarks =
        document.getElementById("updateRemarks");

    if (updateComplaintId) {

        updateComplaintId.value =
            complaint.id;
    }

    populateAssignmentDropdown(
        complaint.department || ""
    );

    if (updateStatus) {

        updateStatus.value =
            complaint.status;
    }

    if (updateRemarks) {

        updateRemarks.value =
            complaint.status === "REJECTED"
                ? (complaint.rejectionReason || "")
                : "";

    }

    updateRejectionFieldDisplay();

    const errorElement =
        document.getElementById("updateError");

    const successElement =
        document.getElementById("updateSuccess");

    if (errorElement) {

        errorElement.textContent = "";

        errorElement.hidden = true;
    }

    if (successElement) {

        successElement.textContent = "";

        successElement.hidden = true;
    }

    showRejectionReason(complaint);

    const modal =
        document.getElementById("complaintModal");

    if (modal) {

        modal.hidden = false;
    }

    fetchAdminComplaintImages(complaint.id);

}


/* ==========================================
   SHOW REJECTION REASON IN DETAILS
========================================== */

function showRejectionReason(complaint) {

    let reasonElement =
        document.getElementById("detailRejectionReason");

    if (!reasonElement) {

        const statusElement =
            document.getElementById("detailStatus");

        if (!statusElement) return;

        const parent =
            statusElement.closest(".detail-item");

        if (!parent) return;

        const wrapper =
            document.createElement("div");

        wrapper.className =
            "detail-item full-width";

        wrapper.innerHTML = `
            <span>Rejection Reason</span>
            <strong id="detailRejectionReason"></strong>
        `;

        parent.parentElement.appendChild(wrapper);

        reasonElement =
            document.getElementById("detailRejectionReason");
    }

    const reason =
        complaint.rejectionReason || "";

    const wrapper =
        reasonElement.closest(".detail-item");

    if (
        complaint.status === "REJECTED" &&
        reason
    ) {

        reasonElement.textContent = reason;

        if (wrapper) {

            wrapper.hidden = false;
        }

    } else {

        reasonElement.textContent = "";

        if (wrapper) {

            wrapper.hidden = true;
        }

    }

}


/* ==========================================
   FETCH ADMIN COMPLAINT IMAGES
========================================== */

function getImageURL(imageUrl) {

    if (!imageUrl) return "";

    if (/^https?:\/\//i.test(imageUrl)) {

        return imageUrl;
    }

    return `${API_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;

}


async function fetchAdminComplaintImages(complaintId) {

    const container =
        document.getElementById("adminImagesContainer");

    const imageCount =
        document.getElementById("adminImageCount");

    if (!container || !imageCount) return;

    container.innerHTML = `
        <p class="admin-images-message">
            Loading complaint images...
        </p>
    `;

    imageCount.textContent = "Loading...";

    try {

        const response = await fetch(
            `${API_URL}/api/admin/complaints/${complaintId}/images`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {

            throw new Error(
                "Unable to load complaint images."
            );
        }

        const images = await response.json();

        if (
            !selectedComplaint ||
            Number(selectedComplaint.id) !== Number(complaintId)
        ) {

            return;
        }

        container.innerHTML = "";

        if (
            !Array.isArray(images) ||
            images.length === 0
        ) {

            imageCount.textContent = "0 Images";

            container.innerHTML = `
                <p class="admin-images-message">
                    No images have been uploaded for this complaint.
                </p>
            `;

            return;
        }

        imageCount.textContent =
            `${images.length} ${
                images.length === 1 ? "Image" : "Images"
            }`;

        images.forEach(image => {

            const card =
                document.createElement("div");

            card.className =
                "admin-image-card";

            const imageURL =
                getImageURL(image.imageUrl);

            const link =
                document.createElement("a");

            link.className =
                "admin-image-link";

            link.href = imageURL;

            link.target = "_blank";

            link.rel = "noopener noreferrer";

            const img =
                document.createElement("img");

            img.src = imageURL;

            img.alt =
                image.originalFileName || "Complaint image";

            img.loading = "lazy";

            img.onerror = function () {

                this.style.display = "none";

                const errorMessage =
                    document.createElement("p");

                errorMessage.className =
                    "admin-images-message admin-image-error";

                errorMessage.textContent =
                    "Unable to load this image.";

                link.replaceWith(errorMessage);

            };

            const fileName =
                document.createElement("span");

            fileName.className =
                "admin-image-name";

            fileName.textContent =
                image.originalFileName || "Complaint image";

            const deleteButton =
                document.createElement("button");

            deleteButton.type = "button";

            deleteButton.textContent =
                "Delete Image";

            deleteButton.className =
                "delete-image-button";

            deleteButton.style.backgroundColor =
                "#B42318";

            deleteButton.style.color =
                "#FFFFFF";

            deleteButton.style.border =
                "none";

            deleteButton.style.padding =
                "9px 14px";

            deleteButton.style.borderRadius =
                "6px";

            deleteButton.style.cursor =
                "pointer";

            deleteButton.style.marginTop =
                "10px";

            deleteButton.style.fontWeight =
                "600";

            deleteButton.style.width =
                "100%";

            deleteButton.addEventListener(
                "click",
                () => {

                    deleteAdminComplaintImage(
                        complaintId,
                        image.id,
                        deleteButton
                    );

                }
            );

            link.appendChild(img);

            card.appendChild(link);

            card.appendChild(fileName);

            card.appendChild(deleteButton);

            container.appendChild(card);

        });

    } catch (error) {

        console.error(
            "Admin image loading error:",
            error
        );

        if (
            !selectedComplaint ||
            Number(selectedComplaint.id) !== Number(complaintId)
        ) {

            return;
        }

        imageCount.textContent =
            "Unavailable";

        container.innerHTML = `
            <p class="admin-images-message admin-image-error">
                Unable to load complaint images. Please try again.
            </p>
        `;

    }

}


/* ==========================================
   DELETE ADMIN COMPLAINT IMAGE
========================================== */

async function deleteAdminComplaintImage(
    complaintId,
    imageId,
    button
) {

    if (
        !selectedComplaint ||
        Number(selectedComplaint.id) !== Number(complaintId)
    ) {

        showToast(
            "Please select the complaint again.",
            "error"
        );

        return;
    }

    const confirmed = window.confirm(
        "Are you sure you want to permanently delete this complaint image?\n\n" +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    try {

        const csrfToken =
            await ensureCsrfToken();

        button.disabled = true;

        button.textContent =
            "Deleting...";

        const response = await fetch(
            `${API_URL}/api/admin/complaints/${complaintId}/images/${imageId}`,
            {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "X-XSRF-TOKEN": csrfToken
                }
            }
        );

        let result = {};

        try {

            result = await response.json();

        } catch (error) {

            result = {};
        }

        if (!response.ok) {

            throw new Error(
                result.message ||
                `Image deletion failed (HTTP ${response.status}).`
            );
        }

        showToast(
            result.message ||
            "Complaint image deleted successfully.",
            "success"
        );

        await fetchAdminComplaintImages(complaintId);

    } catch (error) {

        console.error(
            "Admin image deletion error:",
            error
        );

        showToast(
            error.message ||
            "Unable to delete complaint image.",
            "error"
        );

        button.disabled = false;

        button.textContent =
            "Delete Image";

    }

}


/* ==========================================
   SET TEXT SAFELY
========================================== */

function setText(id, value) {

    const element =
        document.getElementById(id);

    if (element) {

        element.textContent =
            value ?? "Not provided";
    }

}


/* ==========================================
   CLOSE DETAILS MODAL
========================================== */

function closeComplaintModal() {

    const modal =
        document.getElementById("complaintModal");

    if (modal) {

        modal.hidden = true;
    }

    selectedComplaint = null;

}


/* ==========================================
   UPDATE COMPLAINT
========================================== */

async function updateComplaint() {

    if (!selectedComplaint) return;

    const complaintId =
        selectedComplaint.id;

    const newStatus =
        document.getElementById("updateStatus").value;

    const newDepartment =
        document.getElementById("updateDepartment").value;

    const remarks =
        document.getElementById("updateRemarks").value.trim();

    const errorElement =
        document.getElementById("updateError");

    const successElement =
        document.getElementById("updateSuccess");

    const submitButton =
        document.getElementById("submitUpdateButton");

    errorElement.textContent = "";

    errorElement.hidden = true;

    successElement.textContent = "";

    successElement.hidden = true;

    if (!newStatus) {

        errorElement.textContent =
            "Please select a status.";

        errorElement.hidden = false;

        return;
    }

    if (!newDepartment) {

        errorElement.textContent =
            "Please select a department.";

        errorElement.hidden = false;

        return;
    }

    const departmentIsActive =
        activeDepartments.some(
            department =>
                department.name === newDepartment
        );

    const oldDepartment =
        selectedComplaint.department || "";

    const departmentChanged =
        newDepartment !== oldDepartment;

    if (
        departmentChanged &&
        !departmentIsActive
    ) {

        errorElement.textContent =
            "You can only assign complaints to active departments.";

        errorElement.hidden = false;

        return;
    }

    if (remarks.length > 1000) {

        errorElement.textContent =
            "Remarks cannot exceed 1000 characters.";

        errorElement.hidden = false;

        return;
    }

    const oldStatus =
        selectedComplaint.status;

    const statusChanged =
        newStatus !== oldStatus;

    if (
        newStatus === "REJECTED" &&
        !remarks
    ) {

        errorElement.textContent =
            "Please provide a rejection reason before rejecting this complaint.";

        errorElement.hidden = false;

        document.getElementById(
            "updateRemarks"
        ).focus();

        return;
    }

    if (
        !statusChanged &&
        !departmentChanged
    ) {

        errorElement.textContent =
            "No changes were made.";

        errorElement.hidden = false;

        return;
    }

    submitButton.disabled = true;

    submitButton.textContent =
        "Updating...";

    try {

        const csrfToken =
            await ensureCsrfToken();

        // UPDATE STATUS

        if (statusChanged) {

            const requestBody = {

                status: newStatus,

                remarks:
                    newStatus === "REJECTED"
                        ? ""
                        : remarks,

                rejectionReason:
                    newStatus === "REJECTED"
                        ? remarks
                        : ""

            };

            const statusResponse = await fetch(
                `${API_URL}/api/complaints/admin/${complaintId}/status`,
                {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        "X-XSRF-TOKEN": csrfToken
                    },
                    body: JSON.stringify(requestBody)
                }
            );

            if (!statusResponse.ok) {

                let errorMessage =
                    "Failed to update complaint status.";

                try {

                    const result =
                        await statusResponse.json();

                    errorMessage =
                        result.message || errorMessage;

                } catch (error) {

                    // Keep default error.
                }

                throw new Error(errorMessage);
            }

        }

        // UPDATE DEPARTMENT

        if (departmentChanged) {

            const departmentResponse = await fetch(
                `${API_URL}/api/admin/complaints/${complaintId}/department`,
                {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        "X-XSRF-TOKEN": csrfToken
                    },
                    body: JSON.stringify({
                        department: newDepartment
                    })
                }
            );

            if (!departmentResponse.ok) {

                let errorMessage =
                    "Failed to update department.";

                try {

                    const result =
                        await departmentResponse.json();

                    errorMessage =
                        result.message || errorMessage;

                } catch (error) {

                    // Keep default error.
                }

                throw new Error(errorMessage);
            }

        }

        successElement.textContent =
            "Complaint updated successfully.";

        successElement.hidden = false;

        showToast(
            "Complaint updated successfully.",
            "success"
        );

        await loadComplaints();

        const updatedComplaint =
            allComplaints.find(
                complaint =>
                    Number(complaint.id) === Number(complaintId)
            );

        if (updatedComplaint) {

            selectedComplaint =
                updatedComplaint;

            setText(
                "detailDepartment",
                updatedComplaint.department || "Unassigned"
            );

            setText(
                "detailStatus",
                formatStatus(updatedComplaint.status)
            );

            populateAssignmentDropdown(
                updatedComplaint.department || ""
            );

            showRejectionReason(
                updatedComplaint
            );

        }

    } catch (error) {

        console.error(
            "Update error:",
            error
        );

        errorElement.textContent =
            error.message;

        errorElement.hidden = false;

        showToast(
            error.message ||
            "Unable to update complaint.",
            "error"
        );

    } finally {

        submitButton.disabled = false;

        submitButton.textContent =
            "Save Changes";

    }

}


/* ==========================================
   GET CSRF TOKEN
========================================== */

function getCsrfToken() {

    const cookie = document.cookie
        .split("; ")
        .find(row =>
            row.startsWith("XSRF-TOKEN=")
        );

    return cookie
        ? decodeURIComponent(
            cookie.substring("XSRF-TOKEN=".length)
        )
        : null;

}


/* ==========================================
   ENSURE CSRF TOKEN
========================================== */

async function ensureCsrfToken() {

    let token = getCsrfToken();

    if (token) return token;

    const response = await fetch(
        `${API_URL}/api/csrf`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    if (!response.ok) {

        throw new Error(
            "Unable to obtain security token."
        );
    }

    token = getCsrfToken();

    if (!token) {

        throw new Error(
            "Security token is missing. Please refresh the page."
        );
    }

    return token;

}


/* ==========================================
   OPEN LOGOUT MODAL
========================================== */

function openLogoutModal() {

    const modal =
        document.getElementById("logoutModal");

    if (modal) {

        modal.hidden = false;
    }

}


/* ==========================================
   CLOSE LOGOUT MODAL
========================================== */

function closeLogoutModal() {

    const modal =
        document.getElementById("logoutModal");

    if (modal) {

        modal.hidden = true;
    }

}


/* ==========================================
   LOGOUT ADMIN
========================================== */

async function logoutAdmin() {

    try {

        const csrfToken =
            await ensureCsrfToken();

        const response = await fetch(
            `${API_URL}/api/auth/logout`,
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "X-XSRF-TOKEN": csrfToken
                }
            }
        );

        if (!response.ok) {

            throw new Error(
                "Logout failed."
            );
        }

        window.location.href =
            "login.html";

    } catch (error) {

        console.error(
            "Logout error:",
            error
        );

        showToast(
            error.message ||
            "Unable to logout. Please try again.",
            "error"
        );

    }

}


/* ==========================================
   SAFE HTML
========================================== */

function escapeHTML(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


/* ==========================================
   TOAST MESSAGE
========================================== */

function showToast(
    message,
    type = "success"
) {

    const toastContainer =
        document.getElementById("toastContainer");

    if (!toastContainer) {

        console.log(message);

        return;
    }

    const toast =
        document.createElement("div");

    toast.className =
        `toast ${type}`;

    toast.textContent =
        message;

    toastContainer.appendChild(toast);

    setTimeout(() => {

        toast.remove();

    }, 3500);

}