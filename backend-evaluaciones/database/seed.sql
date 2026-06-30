USE [GeNI_EvaluacionesDB]
GO

-- 1. Insertar Plantas Base del Catálogo
INSERT INTO [dbo].[Catalogo_Plantas] (nombre_planta) VALUES 
('Puebla'),
('Silao'),
('Corporativo');
GO

-- 2. Insertar Usuario Administrador Maestro (password: GeNI-59204!)
INSERT INTO [dbo].[Empleados] 
(numero_empleado, nombre_completo, puesto, departamento, password, es_jefe, es_rh, es_admin, requiere_cambio_password, id_planta)
VALUES 
('ADMIN-001', 'Administrador Global', 'TI', 'Sistemas', '$2b$10$cCqex41na58l1hEEozN98u3y0o9I97njbRj.zwmnWbxvIvaeHsMWO', 0, 0, 1, 1, 1);
GO

-- 3. Configuración Inicial del Sistema
INSERT INTO [dbo].[Configuracion_Sistema] (anio, planeacion_bloqueada) 
VALUES (2026, 0);
GO