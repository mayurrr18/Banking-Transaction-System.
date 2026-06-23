# Aether Bank - Banking Transaction System

Aether Bank is a premium web-based digital banking application built using **HTML, CSS, JavaScript** on the front-end and **Java, Spring Boot, and MySQL** on the back-end.

## Features
- **User Authentication**: Secure registration, login, session-based routing, and BCrypt password encryption.
- **Account Management**: Open Savings or Checking accounts instantly with automatically generated unique 10-digit account numbers.
- **Deposits & Withdrawals**: Easily deposit funds or withdraw cash with balance checking.
- **Instant Transfers**: Send funds securely to other accounts using their 10-digit account numbers.
- **Transaction History**: View real-time transactions with incoming/outgoing indications and complete statement logs.
- **Premium Glassmorphic UI**: High-end dark theme design with micro-interactions, balance hiding, and clipboard copying.

---

## Tech Stack
- **Front-end**: HTML5, Vanilla CSS3 (custom styling system), JavaScript (ES6, SPA architecture)
- **Back-end**: Java 17+, Spring Boot 3.2.0, Spring Data JPA, Spring Security (crypto helpers)
- **Database**: MySQL

---

## Getting Started

### 1. Database Setup
Ensure that you have MySQL installed and running. Create a new database named `banking_system`:
```sql
CREATE DATABASE banking_system;
```

### 2. Configure Database Credentials
Open `src/main/resources/application.properties` and edit the MySQL username and password to match your database environment:
```properties
spring.datasource.username=YOUR_MYSQL_USERNAME
spring.datasource.password=YOUR_MYSQL_PASSWORD
```

### 3. Build & Run the Application
In your project directory, compile and start the Spring Boot application using Maven:
```bash
mvn spring-boot:run
```
*(Alternatively, you can import the project as a Maven project into your IDE such as IntelliJ IDEA or Eclipse and run the `BankingSystemApplication` class).*

### 4. Access the App
Open your web browser and navigate to:
[http://localhost:8080](http://localhost:8080)
