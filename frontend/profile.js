
"use strict";

/* ==========================================
   CONFIGURATION
========================================== */

const API_URL = "https://civicsphere-sqfd.onrender.com";


/* ==========================================
   DOM ELEMENTS
========================================== */

const profileForm = document.getElementById("profileForm");

const editButton = document.getElementById("editButton");

const cancelButton = document.getElementById("cancelButton");

const formActions = document.getElementById("formActions");

const saveButton = document.getElementById("saveButton");

const successMessage = document.getElementById("successMessage");

const errorMessage = document.getElementById("errorMessage");

const fullNameInput = document.getElementById("fullName");

const emailInput = document.getElementById("email");

const mobileInput = document.getElementById("mobile");

const cityInput = document.getElementById("city");

const addressInput = document.getElementById("address");

const pincodeInput = document.getElementById("pincode");

const countryInput = document.getElementById("country");


const editableInputs = [
    fullNameInput,
    mobileInput,
    cityInput,
    addressInput,
    pincodeInput
];


let originalValues = {};

let profileLoaded = false;


/* ==========================================
   MESSAGE FUNCTIONS
========================================== */

function showSuccess(message) {

    successMessage.textContent = "✓ " + message;

    successMessage.style.display = "block";

    errorMessage.style.display = "none";

}


function showError(message) {

    errorMessage.textContent = message;

    errorMessage.style.display = "block";

    successMessage.style.display = "none";

}


function hideMessages() {

    successMessage.style.display = "none";

    errorMessage.style.display = "none";

}


/* ==========================================
   CSRF TOKEN
========================================== */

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


async function initializeCsrf() {

    const response = await fetch(
        API_URL + "/api/csrf",
        {
            method: "GET",
            credentials: "include"
        }
    );

    if (!response.ok) {

        throw new Error(
            "Unable to initialize security token."
        );

    }

    const token = getCsrfToken();

    if (!token) {

        throw new Error(
            "Security token not found. Please refresh the page."
        );

    }

    return token;

}


/* ==========================================
   SAVE ORIGINAL VALUES
========================================== */

function saveOriginalValues() {

    originalValues = {

        fullName: fullNameInput.value,

        email: emailInput.value,

        mobile: mobileInput.value,

        city: cityInput.value,

        address: addressInput.value,

        pincode: pincodeInput.value,

        country: countryInput.value

    };

}


/* ==========================================
   RESTORE ORIGINAL VALUES
========================================== */

function restoreOriginalValues() {

    fullNameInput.value = originalValues.fullName;

    emailInput.value = originalValues.email;

    mobileInput.value = originalValues.mobile;

    cityInput.value = originalValues.city;

    addressInput.value = originalValues.address;

    pincodeInput.value = originalValues.pincode;

    countryInput.value = originalValues.country;

}


/* ==========================================
   ENABLE / DISABLE EDITING
========================================== */

function setEditing(enabled) {

    editableInputs.forEach(input => {

        input.disabled = !enabled;

    });

    emailInput.disabled = true;

    countryInput.disabled = true;

    formActions.style.display = enabled ? "flex" : "none";

    editButton.style.display = enabled ? "none" : "inline-block";

}


/* ==========================================
   UPDATE AVATAR
========================================== */

function updateAvatar(name) {

    const initials = name

        .trim()

        .split(/\s+/)

        .filter(word => word.length > 0)

        .map(word => word[0])

        .slice(0, 2)

        .join("")

        .toUpperCase();

    document.getElementById("avatar").textContent =
        initials || "--";

}


/* ==========================================
   UPDATE PROFILE DISPLAY
========================================== */

function updateProfileDisplay(profile) {

    fullNameInput.value = profile.fullName || "";

    emailInput.value = profile.email || "";

    mobileInput.value = profile.mobile || "";

    cityInput.value = profile.city || "";

    addressInput.value = profile.address || "";

    pincodeInput.value = profile.pincode || "";


    document.getElementById("profileName").textContent =
        profile.fullName || "Citizen";

    document.getElementById("profileEmail").textContent =
        profile.email || "";

    updateAvatar(profile.fullName || "");


    const id = String(profile.id);

    document.getElementById("citizenId").textContent =
        "CS-CIT-" + id.padStart(5, "0");

    document.getElementById("databaseId").textContent = id;


    saveOriginalValues();

}


/* ==========================================
   LOAD CITIZEN PROFILE
========================================== */

async function loadProfile() {

    try {

        editButton.disabled = true;

        // Check authentication status

        const statusResponse = await fetch(
            API_URL + "/api/auth/status",
            {
                method: "GET",
                credentials: "include"
            }
        );


        if (statusResponse.status === 401) {

            window.location.href = "login.html";

            return;

        }


        if (!statusResponse.ok) {

            throw new Error(
                "Unable to verify your login session."
            );

        }


        const statusData = await statusResponse.json();


        if (!statusData.authenticated) {

            window.location.href = "login.html";

            return;

        }


        // Citizen-only profile page

        if (statusData.role !== "ROLE_CITIZEN") {

            window.location.href = "admin-dashboard.html";

            return;

        }


        // Fetch citizen profile

        const response = await fetch(
            API_URL + "/api/auth/profile",
            {
                method: "GET",
                credentials: "include"
            }
        );


        if (response.status === 401) {

            window.location.href = "login.html";

            return;

        }


        if (!response.ok) {

            throw new Error(
                "Unable to load your profile."
            );

        }


        const profile = await response.json();


        // Populate profile

        updateProfileDisplay(profile);


        // Mark profile as loaded

        profileLoaded = true;

        editButton.disabled = false;

        setEditing(false);


    } catch (error) {

        console.error("Profile loading error:", error);

        showError(
            error.message ||
            "Something went wrong while loading your profile."
        );

    }

}


/* ==========================================
   ENABLE PROFILE EDITING
========================================== */

editButton.addEventListener("click", function() {

    if (!profileLoaded) {
        return;
    }

    hideMessages();

    setEditing(true);

});


/* ==========================================
   CANCEL PROFILE EDITING
========================================== */

cancelButton.addEventListener("click", function() {

    restoreOriginalValues();

    setEditing(false);

    hideMessages();

});


/* ==========================================
   VALIDATE PROFILE FORM
========================================== */

function validateProfile(fullName, mobile, city, address, pincode) {

    if (!fullName || fullName.length > 80) {

        return "Please enter a valid name (maximum 80 characters).";

    }


    if (!/^[6-9][0-9]{9}$/.test(mobile)) {

        return "Please enter a valid 10-digit mobile number.";

    }


    if (!city || city.length > 60) {

        return "Please enter a valid city (maximum 60 characters).";

    }


    if (!address || address.length > 250) {

        return "Please enter a valid address (maximum 250 characters).";

    }


    if (!/^[0-9]{6}$/.test(pincode)) {

        return "Please enter a valid 6-digit PIN code.";

    }


    return null;

}


/* ==========================================
   SAVE PROFILE
========================================== */

profileForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    hideMessages();


    if (!profileLoaded) {

        showError("Profile information is not available.");

        return;

    }


    // Get input values

    const fullName = fullNameInput.value.trim();

    const mobile = mobileInput.value.trim();

    const city = cityInput.value.trim();

    const address = addressInput.value.trim();

    const pincode = pincodeInput.value.trim();


    // Validate input

    const validationError = validateProfile(
        fullName,
        mobile,
        city,
        address,
        pincode
    );


    if (validationError) {

        showError(validationError);

        return;

    }


    try {

        saveButton.disabled = true;

        saveButton.textContent = "Saving...";


        // Initialize CSRF

        const csrfToken = await initializeCsrf();


        // Prepare request

        const profileData = {

            fullName: fullName,

            mobile: mobile,

            city: city,

            address: address,

            pincode: pincode

        };


        // Send PUT request

        const response = await fetch(
            API_URL + "/api/auth/profile",
            {

                method: "PUT",

                credentials: "include",

                headers: {

                    "Content-Type": "application/json",

                    "X-XSRF-TOKEN": csrfToken

                },

                body: JSON.stringify(profileData)

            }
        );


        // Read response safely

        const result = await response.json();


        if (response.status === 401) {

            window.location.href = "login.html";

            return;

        }


        if (!response.ok) {

            throw new Error(
                result.message || "Unable to update profile."
            );

        }


        // Update frontend using database response

        const updatedProfile = result.profile;

        updateProfileDisplay(updatedProfile);


        // Disable editing

        setEditing(false);


        // Display success

        showSuccess(
            result.message || "Profile updated successfully!"
        );


        /*
         * Dashboard profile name synchronization:
         * The dashboard fetches the profile from the backend
         * when it loads, so the new name appears after refresh.
         */


    } catch (error) {

        console.error("Profile update error:", error);

        showError(
            error.message ||
            "Unable to update your profile."
        );

    } finally {

        saveButton.disabled = false;

        saveButton.textContent = "Save Changes";

    }

});


/* ==========================================
   INITIALIZE PROFILE PAGE
========================================== */

document.addEventListener("DOMContentLoaded", function() {

    loadProfile();

});