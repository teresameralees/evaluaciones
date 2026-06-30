# API Reference - GeNI Evaluations

## Base URL

All API requests should be prefixed with the appropriate base URL based on the environment.

| Environment | Base URL |
|-------------|----------|
| **Development** | `http://localhost:3000/api` |
| **Production** | `https://[production-domain]/api` |

---

# Authentication

The API uses **JSON Web Tokens (JWT)** for authentication.

Most endpoints require an `Authorization` header with a valid Bearer token.

### Header Format

```http
Authorization: Bearer <your_jwt_token>
```

---

# 1. Authentication Module

## 1.1 Login

Authenticates a user and returns a JWT token.

### Endpoint

| Property | Value |
|----------|-------|
| **URL** | `/auth/login` |
| **Method** | `POST` |
| **Authentication Required** | No |

### Request Body

```json
{
  "numero_empleado": "EMP-103",
  "password": "user_password123"
}
```

### Success Response (200 OK)

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "numero_empleado": "EMP-103",
    "nombre_completo": "Lic. Fernanda Montes",
    "rol": "HR"
  }
}
```

### Error Responses

| Status Code | Description |
|-------------|-------------|
| **400 Bad Request** | Missing employee number or password. |
| **401 Unauthorized** | Invalid credentials. |

---

# 2. Plant Management (Admin)

## 2.1 Get All Plants

Retrieves the list of all available plants/locations.

### Endpoint

| Property | Value |
|----------|-------|
| **URL** | `/admin/plantas` |
| **Method** | `GET` |
| **Authentication Required** | Yes (Admin role) |

### Success Response (200 OK)

```json
[
  {
    "id_planta": 1,
    "nombre_planta": "Planta Puebla"
  },
  {
    "id_planta": 2,
    "nombre_planta": "Planta Silao"
  }
]
```

---

## 2.2 Update Plant Name

Updates the name of an existing plant.

### Endpoint

| Property | Value |
|----------|-------|
| **URL** | `/admin/plantas/:id_planta` |
| **Method** | `PUT` |
| **Authentication Required** | Yes (Admin role) |

### URL Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id_planta` | Integer | Unique identifier of the plant. |

### Request Body

```json
{
  "nombre": "Empresa Puebla Sur"
}
```

### Success Response (200 OK)

```json
{
  "mensaje": "Planta actualizada correctamente"
}
```

### Error Responses

| Status Code | Description |
|-------------|-------------|
| **400 Bad Request** | Missing new plant name. |
| **404 Not Found** | Plant ID does not exist. |

---

# 3. User Management (Directory)

## 3.1 Create New User

Registers a new employee in the system with specific roles and department assignments.

### Endpoint

| Property | Value |
|----------|-------|
| **URL** | `/admin/usuarios` |
| **Method** | `POST` |
| **Authentication Required** | Yes (Admin role) |

### Request Body

```json
{
  "numero_empleado": "EMP-104",
  "nombre_completo": "Carlos Perez",
  "puesto": "Ingeniero de Calidad",
  "departamento": "Calidad",
  "id_planta": 1,
  "es_jefe": false,
  "es_rh": false,
  "es_admin": false
}
```

### Success Response (201 Created)

```json
{
  "mensaje": "Usuario registrado exitosamente"
}
```

### Error Responses

| Status Code | Description |
|-------------|-------------|
| **400 Bad Request** | Missing required fields (employee number, name, etc.). |
| **409 Conflict** | Employee number already exists in the database. |

---

## Authentication Summary

| Endpoint | Method | Auth Required |
|----------|--------|---------------|
| `/auth/login` | `POST` | No |
| `/admin/plantas` | `GET` | Admin |
| `/admin/plantas/:id_planta` | `PUT` | Admin |
| `/admin/usuarios` | `POST` | Admin |