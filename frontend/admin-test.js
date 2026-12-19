const API_URL = "https://civicsphere-sqfd.onrender.com";

// Get CSRF token from cookie
function getCsrfToken() {

    const cookies = document.cookie.split(";");

    for (let cookie of cookies) {

        const trimmedCookie = cookie.trim();

        if (trimmedCookie.startsWith("XSRF-TOKEN=")) {
            return decodeURIComponent(
                trimmedCookie.substring("XSRF-TOKEN=".length)
            );
        }
    }

    return null;
}


// Display result
function showResult(message, type) {

    const result = document.getElementById("result");

    result.textContent = message;
    result.className = type;
}


// Check ADMIN authentication
async function checkAdmin() {

    const response = await fetch(
        API_URL + "/api/auth/status",
        {
            method: "GET",
            credentials: "include"
        }
    );

    if (!response.ok) {
        throw new Error("Unable to verify login session.");
    }

    const data = await response.json();

    if (!data.authenticated || data.role !== "ROLE_ADMIN") {
        throw new Error("Access denied. Please log in using an ADMIN account.");
    }

    return data;
}


// Get CSRF token
async function getCsrf() {

    const response = await fetch(
        API_URL + "/api/csrf",
        {
            method: "GET",
            credentials: "include"
        }
    );

    if (!response.ok) {
        throw new Error("Unable to retrieve CSRF token.");
    }

    const token = getCsrfToken();

    if (!token) {
        throw new Error("CSRF token cookie was not found.");
    }

    return token;
}


// Update complaint status
document.getElementById("statusForm")
    .addEventListener("submit", async function(event) {

        event.preventDefault();

        const button = document.getElementById("updateButton");

        button.disabled = true;
        button.textContent = "Updating...";

        try {

            // Step 1: Verify ADMIN
            await checkAdmin();

            // Step 2: Get CSRF token
            const csrfToken = await getCsrf();

            // Step 3: Read form values
            const complaintId =
                document.getElementById("complaintId").value;

            const status =
                document.getElementById("status").value;

            const remarks =
                document.getElementById("remarks").value;

            // Step 4: Send PUT request
            const response = await fetch(
                API_URL + "/api/complaints/admin/" +
                complaintId + "/status",
                {
                    method: "PUT",

                    credentials: "include",

                    headers: {
                        "Content-Type": "application/json",
                        "X-XSRF-TOKEN": csrfToken
                    },

                    body: JSON.stringify({
                        status: status,
                        remarks: remarks
                    })
                }
            );

            const responseText = await response.text();

            if (!response.ok) {
                throw new Error(
                    "Update failed (" + response.status + "): " +
                    responseText
                );
            }

            showResult(
                "Complaint status updated successfully! " +
                responseText,
                "success"
            );

            document.getElementById("statusForm").reset();

        } catch (error) {

            showResult(error.message, "error");

            console.error("Admin Status Update Error:", error);

        } finally {

            button.disabled = false;
            button.textContent = "Update Complaint";

        }

    });