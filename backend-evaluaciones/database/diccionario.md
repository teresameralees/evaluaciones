# Diccionario de Datos - GeNI Evaluaciones

Este documento define las reglas lógicas, restricciones (constraints) y descripciones de los campos clave dentro de la base de datos `GeNI_EvaluacionesDB`.

---

## 1. Tabla: `Empleados`
Almacena el directorio activo de la planta y gestiona los accesos mediante un sistema RBAC (Role-Based Access Control) utilizando banderas booleanas (`BIT`).

| Campo | Tipo de Dato | Regla Lógica / Descripción |
| :--- | :--- | :--- |
| `numero_empleado` | `VARCHAR(50)` | Llave Primaria (PK). Identificador corporativo alfanumérico (Ej. EMP-001). |
| `jefe_inmediato_id` | `VARCHAR(50)` | Llave Foránea (FK) recursiva. Apunta a otro `numero_empleado` para construir el organigrama. |
| `es_jefe` | `BIT` | `1` = El usuario es Líder Evaluador (habilita el menú "Mi Equipo"). `0` = Colaborador regular. |
| `es_rh` | `BIT` | `1` = Otorga permisos de Recursos Humanos (bloqueo de fechas, auditoría global). |
| `es_admin` | `BIT` | `1` = Superusuario de TI. Permite gestionar plantas, usuarios y resetear contraseñas. |
| `requiere_cambio_password`| `BIT` | `1` = Fuerza al usuario a actualizar su contraseña temporal en su próximo inicio de sesión. |

---

## 2. Tabla: `Evaluaciones_Anuales`
Tabla cabecera que concentra la calificación global del colaborador en un ciclo específico.

| Campo | Tipo de Dato | Regla Lógica / Descripción |
| :--- | :--- | :--- |
| `periodo_anio` | `INT` | Año fiscal de la evaluación (Ej. 2026). |
| `fase_actual` | `VARCHAR(50)` | Restringido por `CHECK CONSTRAINT`. Valores permitidos: `Sin Iniciar`, `Planeacion`, `Seguimiento`, `Revision Final`, `Completado`. |
| `total_reto` | `DECIMAL(5,2)` | Calificación acumulada de los objetivos de reto. |
| `total_funcional` | `DECIMAL(5,2)` | Calificación acumulada de las funciones operativas y disciplina. |
| `total_competencias`| `DECIMAL(5,2)` | Calificación acumulada de las 7 competencias organizacionales. |

---

## 3. Tabla: `Objetivos_Reto`
Detalle de las metas estratégicas asignadas a un colaborador.

| Campo | Tipo de Dato | Regla Lógica / Descripción |
| :--- | :--- | :--- |
| `peso_porcentual` | `INT` | Restringido por `CHECK CONSTRAINT`. Debe ser mayor a `0` y menor o igual a `100`. La sumatoria por evaluación debe ser exactamente 100%. |
| `logro_porcentual`| `INT` | Representa el nivel de cumplimiento alcanzado al final del ciclo (Ej. 80, 100, 110). |

---

## 4. Tabla: `Configuracion_Sistema`
Tabla de registro único (Singleton) que controla las variables globales del periodo de evaluación para toda la planta.

| Campo | Tipo de Dato | Regla Lógica / Descripción |
| :--- | :--- | :--- |
| `anio` | `INT` | Llave Primaria (PK). Año en curso. |
| `planeacion_bloqueada`| `BIT` | `1` = Cierra el sistema. Los líderes ya no pueden modificar o asignar nuevos retos. Controlado exclusivamente por RH. |
| `fecha_cierre` | `DATE` | Fecha límite programada para terminar la fase de evaluación. |

---

## 5. Tabla: `Funciones_Puesto`
Detalle de las responsabilidades diarias evaluadas por el líder.

| Campo | Tipo de Dato | Regla Lógica / Descripción |
| :--- | :--- | :--- |
| `calificacion_obtenida`| `INT` | Escala numérica de evaluación. `0` = No cumple, `1` = Cumple parcialmente, `2` = Cumple. |