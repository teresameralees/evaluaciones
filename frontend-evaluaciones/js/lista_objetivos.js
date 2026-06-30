/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let datosUsuarioActual = null;

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener('diccionarioListo', () => {
    const spanAnio = document.getElementById('anio_actual');
    if(spanAnio) spanAnio.textContent = new Date().getFullYear();
    
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    datosUsuarioActual = usuario;
    construirMenuDinamico();
    
    const spanJefe = document.getElementById('nav_nombre_jefe');
    if(spanJefe) spanJefe.innerHTML = `<i class="bi bi-person-circle me-1 opacity-75"></i> ${usuario.nombre.split(' ')[0]}`;

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    document.getElementById('contenedor_planeaciones').addEventListener('click', (e) => {
        const btnVer = e.target.closest('.btn-ver-detalles');
        if (btnVer) {
            verDetalles(btnVer.getAttribute('data-num'), btnVer.getAttribute('data-nombre'));
        }
    });
    
    verificarBloqueoRH();
    cargarPlaneaciones(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    if (datosUsuarioActual) {
        verificarBloqueoRH();
        cargarPlaneaciones(datosUsuarioActual.numero_empleado);
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function verificarBloqueoRH() {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/rh/config`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const config = await res.json();
            const banner = document.getElementById('banner_bloqueo');
            const alerta = document.getElementById('alerta_estilo');
            const titulo = document.getElementById('alerta_titulo');
            const mensaje = document.getElementById('alerta_mensaje');
            const icono = document.getElementById('alerta_icono');
            
            const btnAsignar = document.getElementById('btnAsignarNuevos');
            const lang = localStorage.getItem('idiomaGeNI') || 'es';

            banner.classList.remove('d-none');
            let estaCerrado = false;

            if (config.planeacion_bloqueada) {
                estaCerrado = true;
                alerta.style.backgroundColor = "#ffebeb";
                alerta.style.color = "#af233a";
                alerta.style.borderLeft = "6px solid #af233a";
                titulo.textContent = window.DICCIONARIO.rh_cerrado_tit || 'Sistema Cerrado';
                mensaje.textContent = window.DICCIONARIO.rh_cerrado_msg || 'Recursos Humanos ha cerrado el sistema.';
                icono.innerHTML = '<i class="bi bi-lock-fill"></i>';
            }
            else if (config.fecha_cierre) {
                const hoy = new Date();
                const fechaLimpia = config.fecha_cierre.split('T')[0];
                const fechaCierre = new Date(fechaLimpia + 'T23:59:59');
                const diffTime = fechaCierre - hoy;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                const locales = lang === 'en' ? 'en-US' : 'es-MX';
                const fStr = new Date(fechaLimpia + 'T12:00:00').toLocaleDateString(locales, {day:'numeric', month:'long'});

                if (diffDays < 0) {
                    estaCerrado = true;
                    alerta.style.backgroundColor = "#f8f9fa";
                    alerta.style.color = "#6c757d";
                    alerta.style.borderLeft = "6px solid #6c757d";
                    titulo.textContent = window.DICCIONARIO.rh_fin_tit || 'Periodo Finalizado';
                    mensaje.textContent = window.DICCIONARIO.rh_fin_msg || 'La fecha límite ha expirado.';
                    icono.innerHTML = '<i class="bi bi-calendar-x"></i>';
                }
                else if (diffDays === 0) {
                    alerta.style.backgroundColor = "#fff4e5";
                    alerta.style.color = "#dc3545"; 
                    alerta.style.borderLeft = "6px solid #dc3545";
                    titulo.textContent = window.DICCIONARIO.rh_hoy_tit || '¡Cierre HOY!';
                    mensaje.innerHTML = window.DICCIONARIO.rh_hoy_msg || 'Tienes hasta la medianoche para asignar retos.';
                    icono.innerHTML = '<i class="bi bi-exclamation-octagon-fill"></i>';
                }
                else if (diffDays <= 3) {
                    alerta.style.backgroundColor = "#fff4e5";
                    alerta.style.color = "#E88C2C";
                    alerta.style.borderLeft = "6px solid #E88C2C";
                    titulo.textContent = window.DICCIONARIO.rh_prox_tit || '¡Cierre Próximo!';
                    mensaje.innerHTML = `${window.DICCIONARIO.rh_prox_msg_1 || 'Quedan'} <strong>${diffDays} ${window.DICCIONARIO.rh_prox_msg_2 || 'días'}</strong> ${window.DICCIONARIO.rh_prox_msg_3 || 'para la fecha límite:'} ${fStr}.`;
                    icono.innerHTML = '<i class="bi bi-exclamation-triangle-fill"></i>';
                } 
                else {
                    alerta.style.backgroundColor = "#e6f6f5";
                    alerta.style.color = "#0C8382";
                    alerta.style.borderLeft = "6px solid #0C8382";
                    titulo.textContent = window.DICCIONARIO.rh_abierto_tit || 'Periodo Abierto';
                    mensaje.textContent = `${window.DICCIONARIO.rh_abierto_msg || 'Tienes hasta el'} ${fStr} ${window.DICCIONARIO.rh_abierto_msg_2 || 'para asignar metas.'}`;
                    icono.innerHTML = '<i class="bi bi-info-circle-fill"></i>';
                }
            } else {
                alerta.style.backgroundColor = "#f0f4f8";
                alerta.style.color = "#1F474E";
                alerta.style.borderLeft = "6px solid #1F474E";
                titulo.textContent = window.DICCIONARIO.rh_act_tit || 'Sistema Activo';
                mensaje.textContent = window.DICCIONARIO.rh_act_msg || 'No hay fecha límite programada aún.';
                icono.innerHTML = '<i class="bi bi-check-all"></i>';
            }

            if (estaCerrado && btnAsignar) {
                btnAsignar.style.display = 'none';
            }
        }
    } catch(e) { console.error("Error al mostrar alerta de bloqueo", e); }
}

async function cargarPlaneaciones(numJefe) {
    try {
        const token = obtenerToken(); 
        if (!token) throw new Error("No hay sesión activa");

        const respuesta = await fetch(`${CONFIG.API_URL}/gerente/mi-equipo/${numJefe}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!respuesta.ok) throw new Error("Acceso denegado");
        
        const equipo = await respuesta.json();
        const contenedor = document.getElementById('contenedor_planeaciones');
        
        contenedor.innerHTML = `<div class="col-12 text-center py-5"><div class="spinner-border text-primary mb-3" style="width: 3rem; height: 3rem;"></div><h5 class="text-muted fw-medium">${window.DICCIONARIO.msg_verificando || 'Verificando datos...'}</h5></div>`; 

        let empleadosConRetos = [];

        await Promise.all(equipo.map(async (emp) => {
            try {
                const resExp = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${emp.numero_empleado}`, {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                
                if (resExp.ok) {
                    const dataExp = await resExp.json();
                    if (dataExp.objetivos && dataExp.objetivos.length > 0) {
                        empleadosConRetos.push(emp);
                    }
                }
            } catch (err) { console.error("Error al revisar al empleado:", emp.numero_empleado); }
        }));

        contenedor.innerHTML = ''; 

        if (empleadosConRetos.length === 0) {
            contenedor.innerHTML = `
                <div class="col-12 mt-4">
                    <div class="card shadow-sm border-0" style="border-radius: 24px; background: linear-gradient(145deg, #ffffff 0%, var(--bg-soft-blue) 100%);">
                        <div class="card-body text-center py-5 px-4">
                            <div class="d-inline-flex justify-content-center align-items-center mb-4 shadow-sm" style="width: 90px; height: 90px; background-color: white; border-radius: 50%; border: 2px solid rgba(2, 132, 199, 0.1);">
                                <i class="bi bi-bullseye" style="font-size: 2.5rem; color: var(--accent-blue);"></i>
                            </div>
                            <h3 class="fw-bold mb-3" style="color: var(--geni-navy); letter-spacing: -0.5px;">${window.DICCIONARIO.msg_sin_obj || 'Sin Retos'}</h3>
                            <p class="text-muted mb-4 mx-auto" style="max-width: 500px; font-size: 1.05rem;">${window.DICCIONARIO.msg_sin_obj_desc || 'Ningún colaborador tiene metas asignadas.'}</p>
                        </div>
                    </div>
                </div>`;
            return;
        }

        empleadosConRetos.forEach(emp => {
            contenedor.innerHTML += `
                <div class="col-md-6 col-lg-4">
                    <div class="card-planeacion">
                        <div class="d-flex justify-content-between align-items-start mb-4">
                            <div class="bg-light rounded-circle d-flex align-items-center justify-content-center" style="width: 50px; height: 50px;">
                                <i class="bi bi-person-fill fs-3 text-secondary opacity-50"></i>
                            </div>
                            <span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-3 py-2"><i class="bi bi-check-circle-fill me-1"></i> ${window.DICCIONARIO.estado_asignados || 'Asignados'}</span>
                        </div>
                        <h5 class="fw-bold mb-1" style="color: var(--geni-navy); font-size: 1.15rem;">${emp.nombre_completo}</h5>
                        <p class="text-muted small mb-4">${emp.puesto}</p>
                        <div class="mt-auto">
                            <button class="btn btn-light w-100 fw-bold border btn-ver-detalles" data-num="${emp.numero_empleado}" data-nombre="${emp.nombre_completo}" style="color: var(--accent-blue); padding: 10px; border-radius: 10px; transition: all 0.2s;" onmouseover="this.classList.replace('btn-light', 'btn-primary'); this.style.color='white';" onmouseout="this.classList.replace('btn-primary', 'btn-light'); this.style.color='var(--accent-blue)';">
                                <i class="bi bi-eye me-2"></i> ${window.DICCIONARIO.btn_ver_retos || 'Ver Retos'}
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });
    } catch (error) { 
        document.getElementById('contenedor_planeaciones').innerHTML = `<div class="col-12 text-center text-danger py-5"><i class="bi bi-exclamation-triangle-fill fs-1 mb-3 d-block"></i>${window.DICCIONARIO.err_datos || 'Error al cargar los datos.'}</div>`;
    }
}

async function verDetalles(numEmpleado, nombre) {
    const elementoModal = document.getElementById('modalObjetivos');
    const modalBoostrap = bootstrap.Modal.getOrCreateInstance(elementoModal);

    const tituloObj = document.getElementById('tituloModal') || elementoModal.querySelector('.modal-title');
    if (tituloObj) {
        tituloObj.innerHTML = `<i class="bi bi-bullseye me-2 opacity-75"></i> ${window.DICCIONARIO.modal_tit || 'Retos de:'} ${nombre}`;
    }

    document.getElementById('cuerpoModal').innerHTML = `<div class="text-center py-5"><div class="spinner-border text-primary" style="width: 3rem; height: 3rem;"></div><p class="mt-3 text-muted fw-medium">${window.DICCIONARIO.msg_cargando_obj || 'Cargando objetivos...'}</p></div>`;
    
    modalBoostrap.show();

    try {
        const token = obtenerToken();
        const marcaDeTiempo = new Date().getTime();
        
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}?t=${marcaDeTiempo}`, {
            method: 'GET',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Cache-Control': 'no-cache' 
            },
            cache: 'no-store' 
        });
        
        const data = await res.json();

        if (res.ok) {
            let html = '';
            
            if(data.objetivos && data.objetivos.length > 0) {
                data.objetivos.forEach((obj, index) => {
                    const kpiMed = obj.kpi_medicion || `<span class="text-danger fst-italic">${window.DICCIONARIO.txt_no_kpi || 'Sin KPI definido'}</span>`;
                    html += `
                        <div class="obj-mini-card">
                            <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-light">
                                <span class="badge bg-light text-secondary border px-3 py-2" style="font-size: 0.85rem; border-radius: 8px;">${window.DICCIONARIO.lbl_reto_num || 'Reto #'}${index + 1}</span>
                                <div class="d-flex align-items-center">
                                    <span class="text-muted small me-2">${window.DICCIONARIO.lbl_peso || 'Peso:'}</span>
                                    <span class="badge bg-primary px-3 py-2" style="font-size: 0.9rem; border-radius: 8px;">${obj.peso_porcentual}%</span>
                                </div>
                            </div>
                            <h5 class="fw-bold lh-base" style="color: var(--geni-navy); font-size: 1.1rem;">${obj.descripcion}</h5>
                            <div class="medicion-box mt-3 d-flex align-items-start">
                                <i class="bi bi-speedometer2 fs-5 me-3 text-primary opacity-75 mt-1"></i>
                                <div>
                                    <strong class="d-block text-dark mb-1" style="font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.5px;">${window.DICCIONARIO.lbl_kpi || 'KPI'}</strong>
                                    <span style="line-height: 1.4;">${kpiMed}</span>
                                </div>
                            </div>
                        </div>
                    `;
                });
            } else {
                html = `<div class="empty-state py-5"><i class="bi bi-inbox fs-1"></i><h5 class="mt-3 text-dark fw-bold">${window.DICCIONARIO.txt_no_retos || 'Sin retos'}</h5><p class="mb-0">${window.DICCIONARIO.txt_no_retos_desc || 'No se han asignado metas.'}</p></div>`;
            }

            document.getElementById('cuerpoModal').innerHTML = html;
        } else {
            document.getElementById('cuerpoModal').innerHTML = `<div class="alert alert-warning border-0 shadow-sm"><i class="bi bi-exclamation-triangle-fill me-2"></i> ${data.mensaje || window.DICCIONARIO.err_acceso || 'Acceso denegado.'}</div>`;
        }
    } catch (e) {
        document.getElementById('cuerpoModal').innerHTML = `<div class="alert alert-danger border-0 shadow-sm"><i class="bi bi-cloud-slash-fill me-2"></i> ${window.DICCIONARIO.err_conexion || 'Error de conexión.'}</div>`;
    }
}