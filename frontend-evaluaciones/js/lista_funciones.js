/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener('diccionarioListo', () => {
    
    const spanAnio = document.getElementById('anio_actual');
    if(spanAnio) spanAnio.textContent = new Date().getFullYear();
    
    const usuario = validarSeguridad();
    if (!usuario) return;

    construirMenuDinamico();

    const spanJefe = document.getElementById('nav_nombre_jefe');
    if(spanJefe) spanJefe.innerHTML = `<i class="bi bi-person-circle me-1 opacity-75"></i> ${usuario.nombre.split(' ')[0]}`;

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    document.getElementById('contenedor_planeaciones').addEventListener('click', (e) => {
        const btnVer = e.target.closest('.btn-ver-detalles');
        if(btnVer) {
            verDetalles(btnVer.getAttribute('data-num'), btnVer.getAttribute('data-nombre'));
        }
    });

    verificarBloqueoRH();
    cargarPlaneaciones(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    const usuario = validarSeguridad();
    if (usuario) {
        verificarBloqueoRH(); 
        cargarPlaneaciones(usuario.numero_empleado); 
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
            
            const btnAsignarNavegacion = document.getElementById('btn_asignar_nav');

            banner.classList.remove('d-none');
            let estaCerrado = false;
            
            const lang = localStorage.getItem('idiomaGeNI') || 'es';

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
                    mensaje.textContent = window.DICCIONARIO.rh_fin_msg || 'La fecha límite expiró.';
                    icono.innerHTML = '<i class="bi bi-calendar-x"></i>';
                }
                else if (diffDays === 0) {
                    alerta.style.backgroundColor = "#fff4e5";
                    alerta.style.color = "#dc3545"; 
                    alerta.style.borderLeft = "6px solid #dc3545";
                    titulo.textContent = window.DICCIONARIO.rh_hoy_tit || '¡Cierre HOY!';
                    mensaje.innerHTML = window.DICCIONARIO.rh_hoy_msg || 'Tienes hasta la medianoche de hoy.';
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
                    mensaje.textContent = `${window.DICCIONARIO.rh_abierto_msg || 'Fecha límite:'} ${fStr} ${window.DICCIONARIO.rh_abierto_msg_2 || ''}`;
                    icono.innerHTML = '<i class="bi bi-info-circle-fill"></i>';
                }
            } else {
                alerta.style.backgroundColor = "#f0f4f8";
                alerta.style.color = "#1F474E";
                alerta.style.borderLeft = "6px solid #1F474E";
                titulo.textContent = window.DICCIONARIO.rh_act_tit || 'Sistema Activo';
                mensaje.textContent = window.DICCIONARIO.rh_act_msg || 'No hay fecha límite asignada.';
                icono.innerHTML = '<i class="bi bi-check-all"></i>';
            }

            if (estaCerrado && btnAsignarNavegacion) {
                btnAsignarNavegacion.style.display = 'none';
            }
        }
    } catch(e) { console.error("Error al mostrar alerta de bloqueo", e); }
}

async function cargarPlaneaciones(numJefe) {
    try {
        const token = obtenerToken(); 

        const respuesta = await fetch(`${CONFIG.API_URL}/gerente/mi-equipo/${numJefe}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!respuesta.ok) throw new Error("Acceso denegado");
        
        const equipo = await respuesta.json();
        const contenedor = document.getElementById('contenedor_planeaciones');
        
        let empleadosConFunciones = [];

        await Promise.all(equipo.map(async (emp) => {
            try {
                const resExp = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${emp.numero_empleado}`, {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                
                if (resExp.ok) {
                    const dataExp = await resExp.json();
                    if (dataExp.funciones && dataExp.funciones.length > 0) {
                        empleadosConFunciones.push(emp);
                    }
                }
            } catch (err) { console.error("Error", emp.numero_empleado); }
        }));

        contenedor.innerHTML = ''; 

        if (empleadosConFunciones.length === 0) {
            contenedor.innerHTML = `
                <div class="col-12 mt-4 d-flex justify-content-center">
                    <div class="empty-state">
                         <i class="bi bi-list-check"></i>
                         <h3 class="fw-bold mb-3">${window.DICCIONARIO.msg_sin_obj || 'Sin Funciones'}</h3>
                         <p class="text-muted mb-4 mx-auto">${window.DICCIONARIO.msg_sin_obj_dec || 'Ningún colaborador tiene funciones asignadas.'}</p>
                         <a href="asignar_funcionales.html" class="btn btn-geni-orange btn-lg rounded-pill shadow-sm px-5 py-3 fw-bold">${window.DICCIONARIO.btn_asignar_vacio || 'Asignar Ahora'}</a>
                    </div>
                </div>`;
            return;
        }

        empleadosConFunciones.forEach(emp => {
            contenedor.innerHTML += `
                <div class="col-md-6 col-lg-4">
                    <div class="card card-planeacion blue h-100 p-4 d-flex flex-column">
                        <div class="d-flex justify-content-between align-items-start mb-3">
                            <i class="bi bi-person-circle fs-1 text-secondary opacity-25"></i>
                            <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-3 py-1">${window.DICCIONARIO.estado_asignadas || 'Asignadas'}</span>
                        </div>
                        <h5 class="fw-bold mb-1" style="color: var(--geni-navy);">${emp.nombre_completo}</h5>
                        <small class="text-muted d-block mb-4">${emp.puesto}</small>
                        <button class="btn btn-sm btn-outline-success w-100 fw-bold mt-auto border-2 rounded-3 btn-ver-detalles" data-num="${emp.numero_empleado}" data-nombre="${emp.nombre_completo}">
                            <i class="bi bi-eye-fill me-1"></i> ${window.DICCIONARIO.btn_ver_func || 'Ver Funciones'}
                        </button>
                    </div>
                </div>
            `;
        });
    } catch (error) { 
        document.getElementById('contenedor_planeaciones').innerHTML = `<div class="col-12 text-center text-danger py-5">${window.DICCIONARIO.err_datos || 'Error al cargar los datos.'}</div>`;
    }
}

async function verDetalles(numEmpleado, nombre) {
    const elementoModal = document.getElementById('modalFunciones');
    const modalBoostrap = bootstrap.Modal.getOrCreateInstance(elementoModal);

    const tituloObj = document.getElementById('tituloModal') || elementoModal.querySelector('.modal-title');
    if (tituloObj) {
        tituloObj.innerHTML = `<i class="bi bi-briefcase-fill me-2"></i> ${window.DICCIONARIO.modal_tit || 'Funciones de'}: ${nombre}`;
    }

    document.getElementById('cuerpoModal').innerHTML = '<div class="text-center py-4"><div class="spinner-border text-success"></div></div>';
    
    modalBoostrap.show();

    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();

        if (res.ok) {
            let html = '';
            if(data.funciones && data.funciones.length > 0) {
                data.funciones.forEach((func, index) => {
                    html += `
                        <div class="obj-mini-card shadow-sm">
                            <div class="d-flex align-items-center mb-1">
                                <i class="bi bi-check-circle-fill text-success me-2"></i>
                                <span class="badge bg-white text-success border border-success border-opacity-25 shadow-sm px-2 py-1">${window.DICCIONARIO.lbl_func_num || 'Función'} ${index + 1}</span>
                            </div>
                            <p class="fs-6 fw-medium mt-2 mb-1" style="color: var(--geni-navy);">${func.descripcion_funcion}</p>
                        </div>
                    `;
                });
            } else {
                html = `<div class="alert alert-light text-center py-4 border">${window.DICCIONARIO.txt_no_func || 'Sin funciones asignadas.'}</div>`;
            }
            document.getElementById('cuerpoModal').innerHTML = html;
        }
    } catch (e) {
        document.getElementById('cuerpoModal').innerHTML = `<div class="alert alert-danger">${window.DICCIONARIO.err_conexion || 'Error de conexión.'}</div>`;
    }
}