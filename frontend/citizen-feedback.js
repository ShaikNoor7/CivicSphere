"use strict";

/* ==========================================
   CONFIGURATION
========================================== */

const API_URL = "https://civicsphere-sqfd.onrender.com";

let csrfData = null;
let eligibleComplaints = [];
let submittedFeedback = [];
let selectedRating = 0;
let selectedComplaint = null;
let toastTimer = null;


/* ==========================================
   DOM HELPERS
========================================== */

const getElement = (id) => document.getElementById(id);

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function getArray(response) {

    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    if (Array.isArray(response?.complaints)) {
        return response.complaints;
    }

    if (Array.isArray(response?.feedback)) {
        return response.feedback;
    }

    if (Array.isArray(response?.content)) {
        return response.content;
    }

    return [];
}

function formatDate(dateValue) {

    if (!dateValue) {
        return "Not available";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function normalizeStatus(status) {
    return String(status || "").trim().toUpperCase();
}

function getComplaintId(complaint) {
    return complaint.id ?? complaint.complaintId;
}


/* ==========================================
   TOAST NOTIFICATION
========================================== */

function showToast(message, type = "success") {

    const toast = getElement("toast");
    const toastMessage = getElement("toastMessage");

    if (!toast || !toastMessage) {
        return;
    }

    toastMessage.textContent = message;

    const icon = toast.querySelector(".toast-icon");

    if (icon) {
        icon.textContent = type === "error" ? "!" : "✓";
        icon.style.background =
            type === "error" ? "#D9534F" : "#16816A";
    }

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}


/* ==========================================
   API REQUEST HELPER
========================================== */

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(API_URL + endpoint, {
        credentials: "include",
        ...options,
        headers: {
            ...(options.headers || {})
        }
    });

    const text = await response.text();

    let data = {};

    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = { message: text };
    }

    if (!response.ok) {

        throw new Error(
            data.message ||
            data.error ||
            `Request failed (${response.status})`
        );
    }

    return data;
}


/* ==========================================
   CSRF TOKEN
========================================== */

async function loadCsrfToken() {

    try {

        csrfData = await apiRequest("/api/csrf", {
            method: "GET"
        });

        if (!csrfData.token || !csrfData.headerName) {
            throw new Error("Invalid CSRF response.");
        }

        return csrfData;

    } catch (error) {

        console.error("CSRF Error:", error);

        throw error;
    }
}


/* ==========================================
   CITIZEN SESSION VERIFICATION
========================================== */

async function verifyCitizenSession() {

    try {

        const status = await apiRequest("/api/auth/status");

        if (
            !status.authenticated ||
            status.role !== "ROLE_CITIZEN"
        ) {

            window.location.href = "login.html";
            return false;
        }

        await loadCitizenProfile();

        return true;

    } catch (error) {

        console.error("Session verification failed:", error);

        window.location.href = "login.html";

        return false;
    }
}


/* ==========================================
   LOAD CITIZEN PROFILE
========================================== */

async function loadCitizenProfile() {

    try {

        const profile = await apiRequest("/api/auth/profile");

        const fullName =
            profile.fullName ||
            profile.name ||
            "Citizen";

        const email = profile.email || "";

        getElement("topName").textContent = fullName;
        getElement("topEmail").textContent = email;

        const initials = fullName
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0).toUpperCase())
            .join("");

        getElement("profileInitials").textContent =
            initials || "C";

    } catch (error) {

        console.error("Profile loading failed:", error);

        getElement("topName").textContent = "Citizen";
        getElement("topEmail").textContent = "";
        getElement("profileInitials").textContent = "C";
    }
}


/* ==========================================
   LOAD COMPLAINTS AND FEEDBACK
========================================== */

async function loadFeedbackPage() {

    try {

        const [complaintsResponse, feedbackResponse] =
            await Promise.all([

                apiRequest("/api/complaints/my-complaints"),

                apiRequest("/api/feedback/my-feedback")

            ]);

        const complaints = getArray(complaintsResponse);

        submittedFeedback = getArray(feedbackResponse);

        const submittedComplaintIds = new Set(
            submittedFeedback.map(item =>
                String(item.complaintId)
            )
        );

        eligibleComplaints = complaints.filter(complaint => {

            const status = normalizeStatus(complaint.status);

            const complaintId = getComplaintId(complaint);

            return (
                (status === "RESOLVED" || status === "COMPLETED") &&
                complaintId != null &&
                !submittedComplaintIds.has(String(complaintId))
            );

        });

        renderEligibleComplaints();

        renderFeedbackHistory();

        updateStatistics();

    } catch (error) {

        console.error("Feedback loading error:", error);

        getElement("eligibleComplaintsBody").innerHTML = `
            <tr>
                <td colspan="5" class="loading-cell">
                    Unable to load resolved complaints.
                    Please refresh the page.
                </td>
            </tr>
        `;

        showToast(
            error.message || "Unable to load feedback data.",
            "error"
        );
    }
}


/* ==========================================
   RENDER ELIGIBLE COMPLAINTS
========================================== */

function renderEligibleComplaints() {

    const tbody = getElement("eligibleComplaintsBody");

    const emptyState = getElement("noEligibleComplaints");

    tbody.innerHTML = "";

    if (eligibleComplaints.length === 0) {

        emptyState.style.display = "block";

        tbody.innerHTML = `
            <tr>
                <td colspan="5"></td>
            </tr>
        `;

    } else {

        emptyState.style.display = "none";

        eligibleComplaints.forEach(complaint => {

            const id = getComplaintId(complaint);

            const title = escapeHTML(
                complaint.title || "Untitled Complaint"
            );

            const category = escapeHTML(
                complaint.category || "General"
            );

            const department = escapeHTML(
                complaint.department || "Not Assigned"
            );

            const row = document.createElement("tr");

            row.innerHTML = `

                <td>
                    <div class="complaint-title-cell">
                        ${title}
                    </div>

                    <span class="complaint-id-cell">
                        Complaint #${escapeHTML(id)}
                    </span>
                </td>

                <td>${category}</td>

                <td>${department}</td>

                <td>
                    <span class="status-badge">
                        Resolved
                    </span>
                </td>

                <td>
                    <button
                        type="button"
                        class="rate-button"
                        data-complaint-id="${escapeHTML(id)}">

                        ★ Rate Now

                    </button>
                </td>

            `;

            tbody.appendChild(row);

        });

    }

    getElement("eligibleCount").textContent =
        `${eligibleComplaints.length} Complaints`;

    getElement("eligibleComplaintCount").textContent =
        eligibleComplaints.length;
}


/* ==========================================
   RENDER FEEDBACK HISTORY
========================================== */

function renderFeedbackHistory() {

    const container = getElement("feedbackHistoryBody");

    const emptyState = getElement("noFeedbackHistory");

    container.innerHTML = "";

    if (submittedFeedback.length === 0) {

        emptyState.style.display = "block";

        return;
    }

    emptyState.style.display = "none";

    submittedFeedback.forEach(feedback => {

        const rating = Number(feedback.rating) || 0;

        const title = escapeHTML(
            feedback.complaintTitle || "Complaint"
        );

        const complaintId = escapeHTML(
            feedback.complaintId ?? "--"
        );

        const department = escapeHTML(
            feedback.department || "Not Assigned"
        );

        const comments = escapeHTML(
            feedback.comments || "No comments provided."
        );

        const date = formatDate(feedback.createdAt);

        const stars = "★".repeat(Math.max(0, Math.min(5, rating))) +
            "☆".repeat(5 - Math.max(0, Math.min(5, rating)));

        const item = document.createElement("div");

        item.className = "history-item";

        item.innerHTML = `

            <div class="history-main">

                <h4>${title}</h4>

                <div class="history-meta">

                    <span>Complaint #${complaintId}</span>

                    <span>${department}</span>

                </div>

                <p class="history-comment">
                    ${comments}
                </p>

            </div>

            <div class="history-rating">

                <div class="history-stars">
                    ${stars}
                </div>

                <div class="history-rating-value">
                    ${rating} / 5 Stars
                </div>

                <div class="history-date">
                    ${date}
                </div>

            </div>

        `;

        container.appendChild(item);

    });

    getElement("feedbackHistoryCount").textContent =
        `${submittedFeedback.length} Records`;
}


/* ==========================================
   UPDATE STATISTICS
========================================== */

function updateStatistics() {

    const total = submittedFeedback.length;

    const average = total > 0

        ? submittedFeedback.reduce(
            (sum, feedback) => sum + Number(feedback.rating || 0),
            0
        ) / total

        : 0;

    getElement("submittedFeedbackCount").textContent = total;

    getElement("citizenAverageRating").textContent =
        average.toFixed(1);

    getElement("eligibleComplaintCount").textContent =
        eligibleComplaints.length;

    getElement("feedbackHistoryCount").textContent =
        `${total} Records`;

}


/* ==========================================
   OPEN FEEDBACK MODAL
========================================== */

function openFeedbackModal(complaint) {

    selectedComplaint = complaint;

    selectedRating = 0;

    getElement("selectedComplaintId").value =
        getComplaintId(complaint);

    getElement("modalComplaintTitle").textContent =
        complaint.title || "Untitled Complaint";

    getElement("modalComplaintId").textContent =
        "#" + getComplaintId(complaint);

    getElement("modalDepartment").textContent =
        complaint.department || "Not Assigned";

    getElement("ratingValue").value = "0";

    getElement("feedbackComments").value = "";

    getElement("commentCounter").textContent = "0 / 1000";

    getElement("ratingDescription").textContent =
        "Select a rating from 1 to 5 stars.";

    updateStarDisplay();

    getElement("feedbackModal").classList.add("show");

    document.body.style.overflow = "hidden";
}


/* ==========================================
   CLOSE FEEDBACK MODAL
========================================== */

function closeFeedbackModal() {

    getElement("feedbackModal").classList.remove("show");

    document.body.style.overflow = "";

    selectedComplaint = null;

    selectedRating = 0;
}


/* ==========================================
   STAR RATING
========================================== */

function updateStarDisplay() {

    document.querySelectorAll(".star-button").forEach(button => {

        const rating = Number(button.dataset.rating);

        button.classList.toggle(
            "selected",
            rating <= selectedRating
        );

    });

    const descriptions = {

        1: "Poor - Very dissatisfied",

        2: "Fair - Needs improvement",

        3: "Good - Satisfactory experience",

        4: "Very Good - Happy with the service",

        5: "Excellent - Highly satisfied"

    };

    getElement("ratingDescription").textContent =
        descriptions[selectedRating] ||
        "Select a rating from 1 to 5 stars.";

}


/* ==========================================
   COMMENT CHARACTER COUNTER
========================================== */

function updateCommentCounter() {

    const comments = getElement("feedbackComments").value;

    getElement("commentCounter").textContent =
        `${comments.length} / 1000`;

}


/* ==========================================
   SUBMIT FEEDBACK
========================================== */

async function submitFeedback(event) {

    event.preventDefault();

    const complaintId =
        getElement("selectedComplaintId").value;

    const comments =
        getElement("feedbackComments").value.trim();

    if (!complaintId) {

        showToast("Please select a complaint.", "error");

        return;
    }

    if (selectedRating < 1 || selectedRating > 5) {

        showToast("Please select a star rating.", "error");

        return;
    }

    if (!comments) {

        showToast("Please enter your feedback comments.", "error");

        getElement("feedbackComments").focus();

        return;
    }

    if (comments.length > 1000) {

        showToast(
            "Comments cannot exceed 1000 characters.",
            "error"
        );

        return;
    }

    const submitButton = getElement("submitFeedbackButton");

    submitButton.disabled = true;

    submitButton.textContent = "Submitting...";

    try {

        if (!csrfData) {
            await loadCsrfToken();
        }

        const requestBody = {

            rating: selectedRating,

            comments: comments

        };

        await apiRequest(
            `/api/feedback/complaint/${complaintId}`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    [csrfData.headerName]: csrfData.token
                },

                body: JSON.stringify(requestBody)
            }
        );

        closeFeedbackModal();

        showToast(
            "Your feedback has been submitted successfully!"
        );

        await loadFeedbackPage();

    } catch (error) {

        console.error("Feedback submission error:", error);

        showToast(
            error.message || "Unable to submit feedback.",
            "error"
        );

    } finally {

        submitButton.disabled = false;

        submitButton.textContent = "Submit Feedback";

    }
}


/* ==========================================
   MOBILE NAVIGATION
========================================== */

function initializeMobileNavigation() {

    const menuButton = getElement("menuToggle");

    const navigation = document.querySelector(".main-navigation");

    menuButton.addEventListener("click", () => {

        navigation.classList.toggle("mobile-open");

    });

}


/* ==========================================
   LOGOUT MODAL
========================================== */

function openLogoutModal() {

    getElement("logoutModal").classList.add("show");

    document.body.style.overflow = "hidden";

}

function closeLogoutModal() {

    getElement("logoutModal").classList.remove("show");

    document.body.style.overflow = "";

}


/* ==========================================
   LOGOUT
========================================== */

async function logoutCitizen() {

    const button = getElement("confirmLogout");

    button.disabled = true;

    button.textContent = "Logging out...";

    try {

        if (!csrfData) {
            await loadCsrfToken();
        }

        await apiRequest("/api/auth/logout", {

            method: "POST",

            headers: {
                [csrfData.headerName]: csrfData.token
            }

        });

        window.location.href = "login.html";

    } catch (error) {

        console.error("Logout error:", error);

        showToast(
            error.message || "Logout failed. Please try again.",
            "error"
        );

        button.disabled = false;

        button.textContent = "Logout";

    }

}


/* ==========================================
   EVENT LISTENERS
========================================== */

function initializeEventListeners() {

    // Open rating modal

    getElement("eligibleComplaintsBody")
        .addEventListener("click", event => {

            const button = event.target.closest(".rate-button");

            if (!button) {
                return;
            }

            const complaintId = button.dataset.complaintId;

            const complaint = eligibleComplaints.find(item =>
                String(getComplaintId(item)) === String(complaintId)
            );

            if (complaint) {
                openFeedbackModal(complaint);
            }

        });


    // Star selection

    document.querySelectorAll(".star-button").forEach(button => {

        button.addEventListener("click", () => {

            selectedRating = Number(button.dataset.rating);

            getElement("ratingValue").value = selectedRating;

            updateStarDisplay();

        });

    });


    // Comment counter

    getElement("feedbackComments")
        .addEventListener("input", updateCommentCounter);


    // Feedback form

    getElement("feedbackForm")
        .addEventListener("submit", submitFeedback);


    // Close feedback modal

    getElement("closeFeedbackModal")
        .addEventListener("click", closeFeedbackModal);


    getElement("cancelFeedback")
        .addEventListener("click", closeFeedbackModal);


    // Click outside feedback modal

    getElement("feedbackModal")
        .addEventListener("click", event => {

            if (event.target.id === "feedbackModal") {
                closeFeedbackModal();
            }

        });


    // Logout

    getElement("logoutButton")
        .addEventListener("click", openLogoutModal);


    getElement("cancelLogout")
        .addEventListener("click", closeLogoutModal);


    getElement("confirmLogout")
        .addEventListener("click", logoutCitizen);


    // Mobile navigation

    initializeMobileNavigation();


    // Escape key

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeFeedbackModal();

            closeLogoutModal();

        }

    });

}


/* ==========================================
   INITIALIZE PAGE
========================================== */

async function initializePage() {

    try {

        // Date

        getElement("currentDate").textContent =
            new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "long",
                year: "numeric"
            });


        // Footer year

        getElement("currentYear").textContent =
            new Date().getFullYear();


        // Event listeners

        initializeEventListeners();


        // Verify login

        const authenticated = await verifyCitizenSession();

        if (!authenticated) {
            return;
        }


        // Load CSRF token

        await loadCsrfToken();


        // Load complaints and feedback

        await loadFeedbackPage();


        // Display page

        document.body.style.visibility = "visible";


    } catch (error) {

        console.error("Page initialization error:", error);

        document.body.style.visibility = "visible";

        showToast(
            error.message || "Unable to initialize the page.",
            "error"
        );

    }

}


/* ==========================================
   START APPLICATION
========================================== */

document.addEventListener("DOMContentLoaded", initializePage);