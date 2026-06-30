USE [GeNI_EvaluacionesDB]
GO
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Catalogo_Plantas](
	[id_planta] [int] IDENTITY(1,1) NOT NULL,
	[nombre_planta] [varchar](100) NOT NULL,
PRIMARY KEY CLUSTERED 
(
	[id_planta] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY],
UNIQUE NONCLUSTERED 
(
	[nombre_planta] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Configuracion_Sistema](
	[anio] [int] NOT NULL,
	[planeacion_bloqueada] [bit] NULL,
	[fecha_cierre] [date] NULL,
PRIMARY KEY CLUSTERED 
(
	[anio] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Empleados]    Script Date: 30/06/2026 10:20:06 a. m. ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Empleados](
	[numero_empleado] [varchar](50) NOT NULL,
	[nombre_completo] [varchar](255) NOT NULL,
	[puesto] [varchar](150) NOT NULL,
	[departamento] [varchar](150) NOT NULL,
	[jefe_inmediato_id] [varchar](50) NULL,
	[password] [varchar](255) NULL,
	[fecha_ingreso] [date] NULL,
	[es_jefe] [bit] NOT NULL,
	[es_rh] [bit] NOT NULL,
	[es_admin] [bit] NOT NULL,
	[requiere_cambio_password] [bit] NULL,
	[solicito_recuperacion] [bit] NULL,
	[id_planta] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[numero_empleado] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Evaluacion_Competencias]    Script Date: 30/06/2026 10:20:06 a. m. ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Evaluacion_Competencias](
	[id_eval_comp] [int] IDENTITY(1,1) NOT NULL,
	[numero_empleado] [varchar](50) NOT NULL,
	[comp_1] [int] NULL,
	[comp_2] [int] NULL,
	[comp_3] [int] NULL,
	[comp_4] [int] NULL,
	[comp_5] [int] NULL,
	[comp_6] [int] NULL,
	[comp_7] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id_eval_comp] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Evaluaciones_Anuales]    Script Date: 30/06/2026 10:20:06 a. m. ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Evaluaciones_Anuales](
	[id_evaluacion] [int] IDENTITY(1,1) NOT NULL,
	[numero_empleado] [varchar](50) NOT NULL,
	[periodo_anio] [int] NOT NULL,
	[fase_actual] [varchar](50) NULL,
	[total_reto] [decimal](5, 2) NULL,
	[total_funcional] [decimal](5, 2) NULL,
	[total_competencias] [decimal](5, 2) NULL,
	[calificacion_final] [decimal](5, 2) NULL,
	[notasPrivadas] [nvarchar](max) NULL,
	[fecha_creacion] [datetime] NULL,
	[comentarios_seguimiento] [nvarchar](max) NULL,
	[disciplina_retardos] [int] NULL,
	[disciplina_faltas] [int] NULL,
	[dnc_cursos] [nvarchar](max) NULL,
	[dnc_acompanamiento] [nvarchar](max) NULL,
	[comentario_funcionales] [varchar](max) NULL,
	[comentario_retos] [varchar](max) NULL,
	[comentario_competencias] [varchar](max) NULL,
PRIMARY KEY CLUSTERED 
(
	[id_evaluacion] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Funciones_Puesto]    Script Date: 30/06/2026 10:20:06 a. m. ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Funciones_Puesto](
	[id_funcion] [int] IDENTITY(1,1) NOT NULL,
	[id_evaluacion] [int] NOT NULL,
	[descripcion_funcion] [nvarchar](max) NOT NULL,
	[calificacion_obtenida] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id_funcion] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Objetivos_Reto]    Script Date: 30/06/2026 10:20:06 a. m. ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Objetivos_Reto](
	[id_objetivo] [int] IDENTITY(1,1) NOT NULL,
	[id_evaluacion] [int] NOT NULL,
	[descripcion] [varchar](max) NOT NULL,
	[kpi_medicion] [varchar](255) NOT NULL,
	[peso_porcentual] [int] NOT NULL,
	[logro_porcentual] [int] NULL,
	[comentarios] [varchar](max) NULL,
	[categoria] [varchar](50) NULL,
PRIMARY KEY CLUSTERED 
(
	[id_objetivo] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PasswordResets]    Script Date: 30/06/2026 10:20:06 a. m. ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PasswordResets](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[numero_empleado] [varchar](50) NOT NULL,
	[token] [varchar](255) NOT NULL,
	[fecha_expiracion] [datetime] NOT NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
ALTER TABLE [dbo].[Configuracion_Sistema] ADD  DEFAULT ((0)) FOR [planeacion_bloqueada]
GO
ALTER TABLE [dbo].[Empleados] ADD  DEFAULT ((0)) FOR [es_jefe]
GO
ALTER TABLE [dbo].[Empleados] ADD  DEFAULT ((0)) FOR [es_rh]
GO
ALTER TABLE [dbo].[Empleados] ADD  DEFAULT ((0)) FOR [es_admin]
GO
ALTER TABLE [dbo].[Empleados] ADD  DEFAULT ((1)) FOR [requiere_cambio_password]
GO
ALTER TABLE [dbo].[Empleados] ADD  DEFAULT ((0)) FOR [solicito_recuperacion]
GO
ALTER TABLE [dbo].[Evaluacion_Competencias] ADD  DEFAULT ((0)) FOR [comp_1]
GO
ALTER TABLE [dbo].[Evaluacion_Competencias] ADD  DEFAULT ((0)) FOR [comp_2]
GO
ALTER TABLE [dbo].[Evaluacion_Competencias] ADD  DEFAULT ((0)) FOR [comp_3]
GO
ALTER TABLE [dbo].[Evaluacion_Competencias] ADD  DEFAULT ((0)) FOR [comp_4]
GO
ALTER TABLE [dbo].[Evaluacion_Competencias] ADD  DEFAULT ((0)) FOR [comp_5]
GO
ALTER TABLE [dbo].[Evaluacion_Competencias] ADD  DEFAULT ((0)) FOR [comp_6]
GO
ALTER TABLE [dbo].[Evaluacion_Competencias] ADD  DEFAULT ((0)) FOR [comp_7]
GO
ALTER TABLE [dbo].[Evaluaciones_Anuales] ADD  DEFAULT ((0.00)) FOR [total_reto]
GO
ALTER TABLE [dbo].[Evaluaciones_Anuales] ADD  DEFAULT ((0.00)) FOR [total_funcional]
GO
ALTER TABLE [dbo].[Evaluaciones_Anuales] ADD  DEFAULT ((0.00)) FOR [total_competencias]
GO
ALTER TABLE [dbo].[Evaluaciones_Anuales] ADD  DEFAULT ((0.00)) FOR [calificacion_final]
GO
ALTER TABLE [dbo].[Evaluaciones_Anuales] ADD  DEFAULT (getdate()) FOR [fecha_creacion]
GO
ALTER TABLE [dbo].[Objetivos_Reto] ADD  DEFAULT ((0)) FOR [logro_porcentual]
GO
ALTER TABLE [dbo].[Empleados]  WITH CHECK ADD FOREIGN KEY([jefe_inmediato_id])
REFERENCES [dbo].[Empleados] ([numero_empleado])
GO
ALTER TABLE [dbo].[Empleados]  WITH CHECK ADD  CONSTRAINT [FK_Empleados_Plantas] FOREIGN KEY([id_planta])
REFERENCES [dbo].[Catalogo_Plantas] ([id_planta])
GO
ALTER TABLE [dbo].[Empleados] CHECK CONSTRAINT [FK_Empleados_Plantas]
GO
ALTER TABLE [dbo].[Evaluacion_Competencias]  WITH CHECK ADD  CONSTRAINT [FK_Competencias_Empleados] FOREIGN KEY([numero_empleado])
REFERENCES [dbo].[Empleados] ([numero_empleado])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Evaluacion_Competencias] CHECK CONSTRAINT [FK_Competencias_Empleados]
GO
ALTER TABLE [dbo].[Evaluaciones_Anuales]  WITH CHECK ADD FOREIGN KEY([numero_empleado])
REFERENCES [dbo].[Empleados] ([numero_empleado])
GO
ALTER TABLE [dbo].[Funciones_Puesto]  WITH CHECK ADD  CONSTRAINT [FK_Funciones_Evaluacion] FOREIGN KEY([id_evaluacion])
REFERENCES [dbo].[Evaluaciones_Anuales] ([id_evaluacion])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Funciones_Puesto] CHECK CONSTRAINT [FK_Funciones_Evaluacion]
GO
ALTER TABLE [dbo].[Objetivos_Reto]  WITH CHECK ADD FOREIGN KEY([id_evaluacion])
REFERENCES [dbo].[Evaluaciones_Anuales] ([id_evaluacion])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PasswordResets]  WITH CHECK ADD  CONSTRAINT [FK_PasswordResets_Empleados] FOREIGN KEY([numero_empleado])
REFERENCES [dbo].[Empleados] ([numero_empleado])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PasswordResets] CHECK CONSTRAINT [FK_PasswordResets_Empleados]
GO
ALTER TABLE [dbo].[Evaluaciones_Anuales]  WITH CHECK ADD  CONSTRAINT [CHK_Fases_GeNI] CHECK  (([fase_actual]='Completado' OR [fase_actual]='Revision Final' OR [fase_actual]='Seguimiento' OR [fase_actual]='Planeacion' OR [fase_actual]='Sin Iniciar'))
GO
ALTER TABLE [dbo].[Evaluaciones_Anuales] CHECK CONSTRAINT [CHK_Fases_GeNI]
GO
ALTER TABLE [dbo].[Objetivos_Reto]  WITH CHECK ADD CHECK  (([peso_porcentual]>(0) AND [peso_porcentual]<=(100)))
GO
