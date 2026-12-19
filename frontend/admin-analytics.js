
"use strict";

/* ==========================================
   CONFIGURATION
========================================== */

const API_URL = "https://civicsphere-sqfd.onrender.com";

const COLORS = {
    blue: "#2878B8",
    green: "#16816A",
    orange: "#D9943F",
    red: "#D96B5F",
    purple: "#8066B2",
    gray: "#8292A3",
    grid: "#EDF1F4",
    text: "#526477"
};

let analyticsData = {
    stats: {},
    status: [],
    priority: [],
    monthly: [],
    departments: [],
    resolution: {},
    departmentResolution: []
};

let toastTimeout;


/* ==========================================
   ICON LIBRARY
========================================== */

const iconPaths = {

    "landmark": `<path d="m3 10 9-7 9 7"/><path d="M4 10h16"/><path d="M5 10v9"/><path d="M9 10v9"/><path d="M15 10v9"/><path d="M19 10v9"/><path d="M3 21h18"/>`,

    "layout-dashboard": `<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/>`,

    "clipboard-list": `<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2"/><path d="M9 10h6"/><path d="M9 14h6"/><path d="M9 18h3"/>`,

    "building-2": `<path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v1"/><path d="M9 13v1"/><path d="M9 17v1"/><path d="M16 14v1"/><path d="M16 18v1"/>`,

    "chart-no-axes-combined": `<path d="M3 3v18h18"/><path d="m7 14 4-4 4 4 6-7"/><path d="M17 7h4v4"/>`,

    "globe": `<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>`,

    "log-out": `<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>`,

    "shield-check": `<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>`,

    "menu": `<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>`,

    "user-round": `<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>`,

    "calendar-days": `<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/>`,

    "clock-3": `<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>`,

    "refresh-cw": `<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.5-2L20 12"/><path d="M4 12l2.9 5a7 7 0 0 0 11.5-2"/>`,

    "check-circle-2": `<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>`,

    "search": `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,

    "filter": `<path d="M4 7h16"/><path d="M7 12h10"/><path d="M10 17h4"/>`,

    "download": `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>`,

    "timer": `<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/><path d="M12 2v3"/>`,

    "activity": `<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>`,

    "alert-circle": `<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>`

};


/* ==========================================
   ICON RENDERING
========================================== */

function renderIcons() {

    document.querySelectorAll("[data-icon]").forEach(element => {

        const iconName = element.dataset.icon;

        if (iconPaths[iconName]) {

            element.innerHTML = `
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    ${iconPaths[iconName]}
                </svg>
            `;

        }

    });

}


/* ==========================================
   TOAST
========================================== */

function showToast(message, type = "success") {

    const toast = document.getElementById("toast");

    if (!toast) return;

    toast.textContent = message;

    toast.classList.remove("show");

    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);

}


/* ==========================================
   CSRF
========================================== */

function getCsrfToken() {

    const cookie = document.cookie
        .split("; ")
        .find(row => row.startsWith("XSRF-TOKEN="));

    return cookie
        ? decodeURIComponent(cookie.split("=")[1])
        : null;

}


/* ==========================================
   API REQUEST
========================================== */

async function apiRequest(endpoint, options = {}) {

    const headers = {
        ...(options.headers || {})
    };

    if (options.body && !headers["Content-Type"]) {

        headers["Content-Type"] = "application/json";

    }

    const response = await fetch(API_URL + endpoint, {

        ...options,

        credentials: "include",

        headers

    });

    if (response.status === 401) {

        window.location.href = "login.html";

        throw new Error("Session expired.");

    }

    if (response.status === 403) {

        throw new Error("Access denied. Please check admin permissions.");

    }

    if (!response.ok) {

        const errorText = await response.text();

        throw new Error(errorText || `Request failed: ${response.status}`);

    }

    if (response.status === 204) return null;

    return response.json();

}


/* ==========================================
   ADMIN AUTHENTICATION
========================================== */

async function checkAdminAuthentication() {

    try {

        const data = await apiRequest("/api/auth/status");

        if (!data.authenticated || data.role !== "ROLE_ADMIN") {

            window.location.href = "login.html";

            return false;

        }

        setText("adminName", data.email || "Administrator");

        return true;

    } catch (error) {

        console.error("Authentication error:", error);

        window.location.href = "login.html";

        return false;

    }

}


/* ==========================================
   DATE INITIALIZATION
========================================== */

function initializeDate() {

    const now = new Date();

    setText(
        "currentDate",
        now.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        })
    );

    setText("currentYear", now.getFullYear());

    const yearSelector = document.getElementById("yearSelector");

    if (yearSelector) {

        yearSelector.innerHTML = "";

        for (
            let year = now.getFullYear();
            year >= now.getFullYear() - 5;
            year--
        ) {

            const option = document.createElement("option");

            option.value = year;
            option.textContent = year;

            yearSelector.appendChild(option);

        }

    }

}


/* ==========================================
   FETCH ANALYTICS
========================================== */

async function loadAnalytics() {

    try {

        showToast("Loading analytics...");

        const selectedYear =
            document.getElementById("yearSelector")?.value ||
            new Date().getFullYear();

        const results = await Promise.all([

            apiRequest("/api/admin/dashboard/stats"),

            apiRequest("/api/admin/dashboard/status-complaints"),

            apiRequest("/api/admin/dashboard/priority-complaints"),

            apiRequest(`/api/admin/dashboard/monthly-complaints?year=${selectedYear}`),

            apiRequest("/api/admin/dashboard/department-complaints"),

            apiRequest("/api/admin/dashboard/resolution-time"),

            apiRequest("/api/admin/dashboard/department-resolution-time")

        ]);

        analyticsData.stats = results[0] || {};

        analyticsData.status = results[1] || [];

        analyticsData.priority = results[2] || [];

        analyticsData.monthly = results[3] || [];

        analyticsData.departments = results[4] || [];

        analyticsData.resolution = results[5] || {};

        analyticsData.departmentResolution = results[6] || [];

        renderStatistics();

        renderStatusChart();

        renderPriorityChart();

        renderMonthlyChart();

        renderDepartmentChart();

        renderResolutionTime();

        renderDepartmentResolutionTable();

        console.log("Analytics loaded successfully:", analyticsData);

        showToast("Analytics loaded successfully.");

    } catch (error) {

        console.error("Analytics loading error:", error);

        showToast(error.message || "Unable to load analytics.");

    }

}


/* ==========================================
   STATISTICS
========================================== */

function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    }

}


function renderStatistics() {

    const stats = analyticsData.stats;

    setText("totalComplaints", stats.totalComplaints ?? 0);

    setText("pendingComplaints", stats.pendingComplaints ?? 0);

    setText("inProgressComplaints", stats.inProgressComplaints ?? 0);

    setText("resolvedComplaints", stats.resolvedComplaints ?? 0);

    setText("resolvedFromHistory", stats.resolvedComplaintsFromHistory ?? 0);

}


/* ==========================================
   SVG CHART HELPERS
========================================== */

function createSVG(width, height) {

    const svg = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
    );

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    svg.setAttribute("width", "100%");

    svg.setAttribute("height", height);

    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

    svg.setAttribute("role", "img");

    svg.style.display = "block";

    svg.style.width = "100%";

    svg.style.height = `${height}px`;

    svg.style.maxWidth = "100%";

    svg.style.overflow = "visible";

    return svg;

}


function prepareChartContainer(container, height) {

    container.innerHTML = "";

    container.style.width = "100%";

    container.style.height = "auto";

    container.style.minHeight = `${height}px`;

    container.style.overflow = "hidden";

    container.style.display = "block";

}


function svgElement(tag, attributes = {}, text = "") {

    const element = document.createElementNS(
        "http://www.w3.org/2000/svg",
        tag
    );

    Object.entries(attributes).forEach(([key, value]) => {

        element.setAttribute(key, value);

    });

    if (text !== "") {

        element.textContent = text;

    }

    return element;

}


function svgText(svg, x, y, value, options = {}) {

    const text = svgElement("text", {

        x,
        y,

        fill: options.fill || COLORS.text,

        "font-size": options.size || 12,

        "font-family": "DM Sans, sans-serif",

        "text-anchor": options.anchor || "middle",

        "font-weight": options.weight || 400

    }, value);

    svg.appendChild(text);

    return text;

}


function showChartMessage(container, message) {

    container.innerHTML = "";

    container.style.minHeight = "220px";

    const div = document.createElement("div");

    div.className = "chart-empty-message";

    div.textContent = message;

    div.style.cssText = `
        display:flex;
        align-items:center;
        justify-content:center;
        min-height:220px;
        color:#8292A3;
        font-family:DM Sans,sans-serif;
        font-size:14px;
    `;

    container.appendChild(div);

}


/* ==========================================
   STATUS DOUGHNUT CHART
========================================== */

function renderStatusChart() {

    const container = document.getElementById("statusChart");

    if (!container) return;

    const labels = analyticsData.status.map(item => item.status);

    const values = analyticsData.status.map(
        item => Number(item.complaintCount || 0)
    );

    const colors = [
        COLORS.orange,
        COLORS.blue,
        COLORS.green,
        COLORS.purple
    ];

    const total = values.reduce((sum, value) => sum + value, 0);

    if (!total) {

        showChartMessage(container, "No complaint status data available.");

        return;

    }

    const chartHeight = 320;

    prepareChartContainer(container, chartHeight);

    const svg = createSVG(500, chartHeight);

    const cx = 250;
    const cy = 125;

    const radius = 82;

    const thickness = 25;

    const circumference = 2 * Math.PI * radius;

    let offset = 0;

    values.forEach((value, index) => {

        if (value <= 0) return;

        const segment = circumference * value / total;

        const circle = svgElement("circle", {

            cx,
            cy,

            r: radius,

            fill: "none",

            stroke: colors[index % colors.length],

            "stroke-width": thickness,

            "stroke-dasharray": `${segment} ${circumference - segment}`,

            "stroke-dashoffset": -offset,

            transform: `rotate(-90 ${cx} ${cy})`

        });

        svg.appendChild(circle);

        offset += segment;

    });

    svgText(svg, cx, cy - 3, total.toString(), {

        size: 29,

        weight: 800,

        fill: "#263746"

    });

    svgText(svg, cx, cy + 20, "Complaints", {

        size: 12

    });

    const legendItems = labels.length;

    const columns = legendItems <= 2 ? 1 : 2;

    const itemWidth = columns === 1 ? 250 : 230;

    const startX = columns === 1 ? 145 : 30;

    const legendY = 245;

    labels.forEach((label, index) => {

        const column = index % columns;

        const row = Math.floor(index / columns);

        const x = startX + column * itemWidth;

        const y = legendY + row * 27;

        svg.appendChild(svgElement("circle", {

            cx: x,

            cy: y - 4,

            r: 5,

            fill: colors[index % colors.length]

        }));

        svgText(svg, x + 12, y, `${label} (${values[index]})`, {

            anchor: "start",

            size: 12

        });

    });

    container.appendChild(svg);

}


/* ==========================================
   PRIORITY BAR CHART
========================================== */

function renderPriorityChart() {

    const container = document.getElementById("priorityChart");

    if (!container) return;

    const labels = analyticsData.priority.map(item => item.priority);

    const values = analyticsData.priority.map(
        item => Number(item.complaintCount || 0)
    );

    if (!values.length) {

        showChartMessage(container, "No priority data available.");

        return;

    }

    const chartHeight = 320;

    prepareChartContainer(container, chartHeight);

    const svg = createSVG(650, chartHeight);

    const left = 65;

    const top = 30;

    const chartWidth = 535;

    const chartHeightArea = 220;

    const maxValue = Math.max(...values, 1);

    const step = Math.ceil(maxValue / 4) || 1;

    const maxScale = step * 4;

    for (let i = 0; i <= 4; i++) {

        const value = step * i;

        const y = top + chartHeightArea -
            (value / maxScale) * chartHeightArea;

        svg.appendChild(svgElement("line", {

            x1: left,

            y1: y,

            x2: left + chartWidth,

            y2: y,

            stroke: COLORS.grid,

            "stroke-width": 1

        }));

        svgText(svg, left - 12, y + 4, value.toString(), {

            anchor: "end",

            size: 11

        });

    }

    const slotWidth = chartWidth / labels.length;

    const barWidth = Math.min(85, slotWidth * 0.48);

    labels.forEach((label, index) => {

        const x = left + index * slotWidth +
            slotWidth / 2 - barWidth / 2;

        const height = values[index] / maxScale * chartHeightArea;

        const y = top + chartHeightArea - height;

        const color = {

            HIGH: COLORS.red,

            MEDIUM: COLORS.orange,

            LOW: COLORS.green

        }[label] || COLORS.blue;

        svg.appendChild(svgElement("rect", {

            x,

            y,

            width: barWidth,

            height: Math.max(height, 0),

            rx: 7,

            fill: color

        }));

        svgText(svg, x + barWidth / 2, y - 10, values[index].toString(), {

            weight: 700,

            size: 13

        });

        svgText(
            svg,
            x + barWidth / 2,
            top + chartHeightArea + 28,
            label,
            {
                size: 12,
                weight: 600
            }
        );

    });

    container.appendChild(svg);

}


/* ==========================================
   MONTHLY LINE CHART
========================================== */

function renderMonthlyChart() {

    const container = document.getElementById("monthlyChart");

    if (!container) return;

    const monthNames = [

        "Jan", "Feb", "Mar", "Apr",

        "May", "Jun", "Jul", "Aug",

        "Sep", "Oct", "Nov", "Dec"

    ];

    const counts = new Array(12).fill(0);

    analyticsData.monthly.forEach(item => {

        const month = Number(item.month);

        if (month >= 1 && month <= 12) {

            counts[month - 1] = Number(item.complaintCount || 0);

        }

    });

    const chartHeight = 340;

    prepareChartContainer(container, chartHeight);

    const svg = createSVG(1000, chartHeight);

    const left = 65;

    const top = 35;

    const width = 890;

    const height = 230;

    const maxValue = Math.max(...counts, 1);

    const step = Math.ceil(maxValue / 4) || 1;

    const maxScale = step * 4;

    for (let i = 0; i <= 4; i++) {

        const value = step * i;

        const y = top + height -
            (value / maxScale) * height;

        svg.appendChild(svgElement("line", {

            x1: left,

            y1: y,

            x2: left + width,

            y2: y,

            stroke: COLORS.grid,

            "stroke-width": 1

        }));

        svgText(svg, left - 12, y + 4, value.toString(), {

            anchor: "end",

            size: 11

        });

    }

    const points = counts.map((value, index) => {

        const x = left + index * width / 11;

        const y = top + height -
            (value / maxScale) * height;

        return { x, y, value };

    });

    let pathData = "";

    points.forEach((point, index) => {

        pathData += `${index === 0 ? "M" : "L"} ${point.x} ${point.y} `;

    });

    const areaPath = `

        ${pathData}

        L ${points[11].x} ${top + height}

        L ${points[0].x} ${top + height}

        Z

    `;

    svg.appendChild(svgElement("path", {

        d: areaPath,

        fill: "rgba(22,129,106,0.10)",

        stroke: "none"

    }));

    svg.appendChild(svgElement("path", {

        d: pathData,

        fill: "none",

        stroke: COLORS.green,

        "stroke-width": 3,

        "stroke-linecap": "round",

        "stroke-linejoin": "round"

    }));

    points.forEach((point, index) => {

        svg.appendChild(svgElement("circle", {

            cx: point.x,

            cy: point.y,

            r: 4,

            fill: COLORS.green,

            stroke: "#FFFFFF",

            "stroke-width": 2

        }));

        svgText(svg, point.x, top + height + 25, monthNames[index], {

            size: 11

        });

    });

    container.appendChild(svg);

}


/* ==========================================
   DEPARTMENT HORIZONTAL BAR CHART
========================================== */

function renderDepartmentChart() {

    const container = document.getElementById("departmentChart");

    if (!container) return;

    const departments = analyticsData.departments;

    if (!departments.length) {

        showChartMessage(container, "No department data available.");

        return;

    }

    const rowHeight = 58;

    const chartHeight = Math.max(
        260,
        departments.length * rowHeight + 65
    );

    prepareChartContainer(container, chartHeight);

    const svg = createSVG(1000, chartHeight);

    const left = 290;

    const top = 35;

    const width = 620;

    const maxValue = Math.max(

        ...departments.map(item =>
            Number(item.complaintCount || 0)
        ),

        1

    );

    departments.forEach((item, index) => {

        const y = top + index * rowHeight;

        const value = Number(item.complaintCount || 0);

        const barWidth = value / maxValue * width;

        svgText(

            svg,

            left - 18,

            y + 19,

            item.department || "Unassigned",

            {

                anchor: "end",

                size: 13

            }

        );

        svg.appendChild(svgElement("rect", {

            x: left,

            y,

            width,

            height: 26,

            rx: 6,

            fill: "#EDF1F4"

        }));

        svg.appendChild(svgElement("rect", {

            x: left,

            y,

            width: barWidth,

            height: 26,

            rx: 6,

            fill: COLORS.blue

        }));

        svgText(

            svg,

            Math.min(left + barWidth + 15, 970),

            y + 19,

            value.toString(),

            {

                anchor: "start",

                weight: 700,

                size: 12

            }

        );

    });

    container.appendChild(svg);

}


/* ==========================================
   RESOLUTION TIME
========================================== */

function formatResolutionTime(seconds) {

    seconds = Number(seconds || 0);

    if (seconds <= 0) return "Not available";

    const days = seconds / 86400;

    const hours = seconds / 3600;

    if (days >= 1) {

        return `${days.toFixed(2)} days`;

    }

    if (hours >= 1) {

        return `${hours.toFixed(2)} hours`;

    }

    return `${Math.round(seconds / 60)} minutes`;

}


function renderResolutionTime() {

    const seconds =
        analyticsData.resolution.averageResolutionTimeSeconds || 0;

    setText(
        "averageResolutionTime",
        formatResolutionTime(seconds)
    );

    setText(
        "resolvedFromHistory",
        analyticsData.stats.resolvedComplaintsFromHistory ?? 0
    );

}


/* ==========================================
   DEPARTMENT RESOLUTION TABLE
========================================== */

function renderDepartmentResolutionTable() {

    const tbody = document.getElementById("resolutionTableBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    if (!analyticsData.departmentResolution.length) {

        tbody.innerHTML = `

            <tr>

                <td colspan="4" class="table-message">

                    No department resolution data available.

                </td>

            </tr>

        `;

        return;

    }

    analyticsData.departmentResolution.forEach(item => {

        const seconds =
            Number(item.averageResolutionTimeSeconds || 0);

        const hours =
            Number(item.averageResolutionTimeHours || 0);

        const days =
            Number(item.averageResolutionTimeDays || 0);

        const row = document.createElement("tr");

        const departmentCell = document.createElement("td");

        departmentCell.textContent =
            item.department || "Unassigned";

        const timeCell = document.createElement("td");

        timeCell.textContent =
            formatResolutionTime(seconds);

        const hoursCell = document.createElement("td");

        hoursCell.textContent = hours.toFixed(2);

        const daysCell = document.createElement("td");

        daysCell.textContent = days.toFixed(3);

        row.append(

            departmentCell,

            timeCell,

            hoursCell,

            daysCell

        );

        tbody.appendChild(row);

    });

}


/* ==========================================
   YEAR FILTER
========================================== */

function initializeYearFilter() {

    const yearSelector = document.getElementById("yearSelector");

    if (!yearSelector) return;

    yearSelector.addEventListener("change", loadMonthlyAnalytics);

}


async function loadMonthlyAnalytics() {

    try {

        const year =
            document.getElementById("yearSelector").value;

        analyticsData.monthly = await apiRequest(

            `/api/admin/dashboard/monthly-complaints?year=${year}`

        );

        renderMonthlyChart();

        showToast(`Monthly analytics updated for ${year}.`);

    } catch (error) {

        console.error("Monthly analytics error:", error);

        showToast("Unable to load monthly analytics.");

    }

}


/* ==========================================
   CSV EXPORT
========================================== */

function exportReport() {

    const rows = [];

    rows.push(["CivicSphere - Analytics Report"]);

    rows.push([
        "Generated On",
        new Date().toLocaleString("en-IN")
    ]);

    rows.push([]);

    rows.push(["SUMMARY"]);

    rows.push(["Metric", "Count"]);

    rows.push([
        "Total Complaints",
        analyticsData.stats.totalComplaints ?? 0
    ]);

    rows.push([
        "Pending Complaints",
        analyticsData.stats.pendingComplaints ?? 0
    ]);

    rows.push([
        "In Progress Complaints",
        analyticsData.stats.inProgressComplaints ?? 0
    ]);

    rows.push([
        "Currently Resolved Complaints",
        analyticsData.stats.resolvedComplaints ?? 0
    ]);

    rows.push([]);

    rows.push(["STATUS BREAKDOWN"]);

    rows.push(["Status", "Complaints"]);

    analyticsData.status.forEach(item => {

        rows.push([
            item.status,
            item.complaintCount
        ]);

    });

    rows.push([]);

    rows.push(["PRIORITY BREAKDOWN"]);

    rows.push(["Priority", "Complaints"]);

    analyticsData.priority.forEach(item => {

        rows.push([
            item.priority,
            item.complaintCount
        ]);

    });

    rows.push([]);

    rows.push(["DEPARTMENT BREAKDOWN"]);

    rows.push(["Department", "Complaints"]);

    analyticsData.departments.forEach(item => {

        rows.push([
            item.department,
            item.complaintCount
        ]);

    });

    rows.push([]);

    rows.push(["DEPARTMENT RESOLUTION PERFORMANCE"]);

    rows.push([

        "Department",

        "Average Seconds",

        "Average Hours",

        "Average Days"

    ]);

    analyticsData.departmentResolution.forEach(item => {

        rows.push([

            item.department,

            item.averageResolutionTimeSeconds,

            item.averageResolutionTimeHours,

            item.averageResolutionTimeDays

        ]);

    });

    const csvContent = rows.map(row => {

        return row.map(value => {

            const safeValue =
                String(value ?? "").replace(/"/g, '""');

            return `"${safeValue}"`;

        }).join(",");

    }).join("\n");

    const blob = new Blob(

        ["\uFEFF" + csvContent],

        { type: "text/csv;charset=utf-8;" }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        `CivicSphere_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    showToast("Analytics report exported successfully.");

}


/* ==========================================
   DATE FILTERS
========================================== */

function initializeDateFilters() {

    const applyButton =
        document.getElementById("applyFilters");

    const resetButton =
        document.getElementById("resetFilters");

    if (applyButton) {

        applyButton.addEventListener("click", () => {

            showToast(
                "Date filtering will be enabled after backend integration."
            );

        });

    }

    if (resetButton) {

        resetButton.addEventListener("click", () => {

            const startDate =
                document.getElementById("reportStartDate");

            const endDate =
                document.getElementById("reportEndDate");

            if (startDate) startDate.value = "";

            if (endDate) endDate.value = "";

            showToast("Date fields cleared.");

        });

    }

}


/* ==========================================
   SIDEBAR
========================================== */

function initializeSidebar() {

    const menuButton =
        document.getElementById("menuToggle");

    const sidebar =
        document.getElementById("sidebar");

    const overlay =
        document.getElementById("sidebarOverlay");

    if (!menuButton || !sidebar) return;

    menuButton.addEventListener("click", () => {

        sidebar.classList.toggle("open");

        overlay?.classList.toggle("show");

    });

    overlay?.addEventListener("click", () => {

        sidebar.classList.remove("open");

        overlay.classList.remove("show");

    });

}


/* ==========================================
   LOGOUT
========================================== */

function initializeLogout() {

    const logoutButton =
        document.getElementById("logoutButton");

    const sidebarLogout =
        document.getElementById("sidebarLogout");

    const logoutModal =
        document.getElementById("logoutModal");

    const cancelButton =
        document.getElementById("cancelLogout");

    const confirmButton =
        document.getElementById("confirmLogout");

    function openLogoutModal() {

        logoutModal?.classList.add("show");

    }

    logoutButton?.addEventListener(
        "click",
        openLogoutModal
    );

    sidebarLogout?.addEventListener(
        "click",
        openLogoutModal
    );

    cancelButton?.addEventListener("click", () => {

        logoutModal?.classList.remove("show");

    });

    logoutModal?.addEventListener("click", event => {

        if (event.target === logoutModal) {

            logoutModal.classList.remove("show");

        }

    });

    confirmButton?.addEventListener("click", async () => {

        try {

            const csrfToken = getCsrfToken();

            if (!csrfToken) {

                throw new Error(
                    "CSRF token not found. Refresh and try again."
                );

            }

            await apiRequest("/api/auth/logout", {

                method: "POST",

                headers: {

                    "X-XSRF-TOKEN": csrfToken

                }

            });

            window.location.href = "login.html";

        } catch (error) {

            console.error("Logout error:", error);

            showToast(
                error.message || "Unable to logout."
            );

        }

    });

}


/* ==========================================
   INITIALIZE APPLICATION
========================================== */

async function initializeAnalyticsPage() {

    renderIcons();

    initializeDate();

    initializeSidebar();

    initializeLogout();

    initializeDateFilters();

    initializeYearFilter();

    document.getElementById("exportReport")
    ?.addEventListener("click", exportReport);

    const isAdmin = await checkAdminAuthentication();

    if (!isAdmin) return;

    await loadAnalytics();

}


/* ==========================================
   PAGE LOAD
========================================== */

document.addEventListener(
    "DOMContentLoaded",
    initializeAnalyticsPage
);
