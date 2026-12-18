# CivicSphere – Public Complaint Management System

CivicSphere is a web-based public complaint management system designed to connect citizens with government departments through a centralized digital platform.

Citizens can register, log in, submit complaints, upload supporting images, track complaint status and provide feedback. Administrators can manage complaints, departments, citizens and system analytics through an administrative dashboard.

---

## 1. Project Overview

**Project Name:** CivicSphere  
**Project Type:** Full-Stack Web Application  
**Backend:** Java Spring Boot  
**Frontend:** HTML, CSS, JavaScript  
**Database:** MySQL  

### Objective

The primary objective of CivicSphere is to simplify public complaint management by providing transparency, accessibility and efficient communication between citizens and government departments.

---

## 2. Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript
- Fetch API
- Lucide Icons
- Google Fonts

### Backend
- Java 25
- Spring Boot
- Spring Security
- Spring Data JPA
- Hibernate
- REST APIs
- Maven

### Database
- MySQL 8
- MySQL Connector/J

### Development Tools
- Eclipse IDE
- Visual Studio Code
- MySQL Workbench
- Git and GitHub
- VS Code Live Server

---

## 3. Key Features

### Citizen Module
- Citizen registration and login.
- Secure authentication.
- Citizen dashboard.
- Complaint submission.
- Multiple image uploads.
- Complaint tracking.
- Complaint status history.
- Citizen profile management.
- Notification management.
- Complaint feedback and ratings.

### Administrator Module
- Administrative dashboard.
- Complaint management.
- Complaint status updates.
- Department assignment.
- Department management.
- Citizen information management.
- Complaint analytics.
- Reports and statistics.
- Feedback management.

### Complaint Management
- Unique complaint identification.
- Complaint categorization.
- Department assignment.
- Priority management.
- Image attachment support.
- Complaint status tracking.
- Resolution history.
- Rejection reason management.

### Security Features
- Spring Security authentication.
- Role-based authorization.
- CSRF protection.
- CORS configuration.
- Session management.
- Authenticated citizen operations.
- Complaint ownership verification.
- Image upload validation.
- File path security checks.

---

## 4. Application Architecture

CivicSphere follows a layered backend architecture.

```text
             FRONTEND
       HTML + CSS + JavaScript
                  |
                  |
             REST APIs
                  |
                  |
          SPRING SECURITY
                  |
                  |
           CONTROLLERS
                  |
                  |
             SERVICES
                  |
                  |
           REPOSITORIES
                  |
                  |
              MYSQL
```

### Backend Layers

| Layer | Responsibility |
|---|---|
| Controller | Handles HTTP requests and responses |
| Service | Implements application business logic |
| Repository | Communicates with the database |
| Entity | Represents database tables |
| Security | Handles authentication and authorization |
| Configuration | Defines application configurations |

---

## 5. Main Application Modules

| Module | Description |
|---|---|
| Authentication | Registration, login and logout |
| Citizen Dashboard | Displays citizen complaint information |
| Complaint Management | Handles complaint submission and tracking |
| Admin Dashboard | Displays administrative statistics |
| Department Management | Manages government departments |
| Analytics | Displays complaint statistics and reports |
| Feedback | Collects citizen ratings and feedback |
| Profile | Manages citizen profile information |
| Notifications | Displays system notifications |

---

## 6. Database Configuration

Database Name:

```sql
civicsphere_db
```

Create the database in MySQL:

```sql
CREATE DATABASE civicsphere_db;
```

Update the database credentials in:

`src/main/resources/application.properties`

Example:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/civicsphere_db
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD

spring.jpa.hibernate.ddl-auto=update
```

Replace `YOUR_PASSWORD` with your MySQL password.

---

## 7. How to Run the Project

### Prerequisites

Install the following:

- Java JDK 25
- MySQL Server 8
- Eclipse IDE
- Visual Studio Code
- Maven

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Create the Database

Open MySQL and execute:

```sql
CREATE DATABASE civicsphere_db;
```

### Step 3: Configure Database Credentials

Open the Spring Boot project and update:

`src/main/resources/application.properties`

Configure your MySQL username and password.

### Step 4: Run the Backend

Open the project in Eclipse.

Locate the main Spring Boot application class and run it as a Java application.

Backend URL:

```text
http://localhost:8080
```

### Step 5: Run the Frontend

Open the frontend folder in Visual Studio Code.

Install the Live Server extension if necessary.

Open the main HTML page and select:

**Open with Live Server**

Frontend URL:

```text
http://127.0.0.1:5500
```

---

## 8. Application URLs

| Component | URL |
|---|---|
| Backend | http://localhost:8080 |
| Frontend | http://127.0.0.1:5500 |
| CSRF Endpoint | http://localhost:8080/api/csrf |
| Authentication Status | http://localhost:8080/api/auth/status |

---

## 9. Testing

The application has undergone end-to-end functional testing covering the following areas:

1. Registration and Login
2. Complaint Submission
3. Admin Complaint Management
4. Department Management
5. Analytics and Reports
6. Feedback Management
7. Profile and Notifications
8. Logout and Security

---

## 10. Future Enhancements

Potential future improvements include:

- Email and SMS notifications.
- Real-time complaint status updates.
- Interactive geographical complaint mapping.
- Advanced reporting and data visualization.
- Automated complaint categorization.
- Deployment to a cloud platform.

---

## 11. Conclusion

CivicSphere provides a centralized digital platform for public complaint management.

By connecting citizens and government departments through a structured workflow, the application aims to improve transparency, accountability and complaint resolution efficiency.

---

**Project:** CivicSphere  
**Category:** Full-Stack Web Development  
**Backend:** Java Spring Boot  
**Frontend:** HTML, CSS and JavaScript  
**Database:** MySQL