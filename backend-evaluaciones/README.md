# Evaluations System

## Overview
The Evaluations platform is a web application designed to streamline human resources processes, including performance evaluations and employee directory management. It features a robust Role-Based Access Control (RBAC) system to differentiate between standard employees, managers (Jefes), HR personnel, and IT Administrators.

The system is internationalized (i18n), supporting seamless toggling between English and Spanish to accommodate cross-border operations and international development teams.

## Tech Stack
* **Frontend:** HTML5, CSS3, Vanilla JavaScript, Bootstrap 5.
* **Backend:** Node.js, Express.js.
* **Database:** Microsoft SQL Server.
* **Authentication:** JSON Web Tokens (JWT).
* **UI/UX Tools:** Figma (Mockups), Canva (Presentations).

## Key Features
* **Directory Management:** Full CRUD operations for employees, departments, and plant locations.
* **RBAC Engine:** Granular permissions (Admin, HR, Leader) controlling UI rendering and API access.
* **Vacation Management:** Automated logic for vacation requests, approvals, and legal day calculations.
* **Internationalization:** Dynamic language switching (EN/ES) without page reloads.
* **Secure Authentication:** Password hashing and token-based protected routes.

## Prerequisites
To run this project locally, ensure you have the following installed:
* [Node.js](https://nodejs.org/) (v18.0.0 or higher)
* [Microsoft SQL Server](https://www.microsoft.com/en-us/sql-server) (2019 or higher)
* Git

## Environment Variables
Create a `.env` file in the root directory based on the provided `.env.example`. Do not commit this file to version control.

## Instalation & Setup 
* **Clone the repository** 
git clone [https://github.com/your-org/geni-evaluaciones.git](https://github.com/your-org/geni-evaluaciones.git)
cd geni-evaluaciones

* **Install dependencies** 
npm install 

* **Database Setup** 
Execute the SQL scripts located in the /database/migrations folder to generate the required tables (Usuarios, Catalogo_Plantas, etc.).
Ensure your local SQL Server instance is running and accepts SQL Server Authentication.

* **Run the aplication (Development mode)**
npm run dev 

## API Documentation 
A complete API reference detailing endpoints, required payloads, and HTTP status codes is available in the API.md file