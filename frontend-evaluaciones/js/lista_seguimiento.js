/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    construirMenuDinamico();
    
    const spanNombre = document.getElementById('nav_nombre_jefe');
    if (spanNombre) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Evaluador';
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-1 opacity-75"></i> ${primerNombre}`;
    }
    
    const spanAnio = document.getElementById('txtAnio');
    if (spanAnio) spanAnio.textContent = new Date().getFullYear();

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    document.getElementById('contenedor_equipo').addEventListener('click', (e) => {
        const btnRedactar = e.target.closest('.btn-redactar-seg');
        if (btnRedactar) {
            const id = btnRedactar.getAttribute('data-num');
            const nombre = btnRedactar.getAttribute('data-nombre');
            const completado = btnRedactar.getAttribute('data-completado') === 'true';
            abrirOIniciar(id, nombre, completado);
        }
    });

    cargarEquipo(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    const usuario = validarSeguridad();
    if (usuario) {
        cargarEquipo(usuario.numero_empleado);
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarEquipo(numJefe) {
    const contenedor = document.getElementById('contenedor_equipo');
    try {
        const token = obtenerToken();
        if(!token) throw new Error(window.DICCIONARIO.err_red || 'Error de red');

        const res = await fetch(`${CONFIG.API_URL}/gerente/mi-equipo/${numJefe}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.status === 403) {
            Swal.fire({
                icon: 'error', 
                title: window.DICCIONARIO.err_auth_tit || 'Error', 
                text: window.DICCIONARIO.err_auth_msg || 'No autorizado', 
                confirmButtonColor: '#E88C2C'
            }).then(() => { window.location.replace('lista_final.html'); });
            return; 
        }
        
        if (!res.ok) throw new Error(window.DICCIONARIO.err_acceso || 'Acceso denegado');

        const equipo = await res.json();
        contenedor.innerHTML = '';

        const asignados = equipo.filter(e => e.fase_actual !== 'Sin Iniciar');

        if(asignados.length === 0){
            contenedor.innerHTML = `
                <div class="col-12 mt-4 d-flex justify-content-center">
                    <div class="card shadow-lg border-0" style="border-radius: 24px; background: linear-gradient(145deg, #ffffff 0%, var(--bg-soft-blue) 100%); max-width: 700px;">
                        <div class="card-body text-center py-5 px-4">
                            <div class="d-inline-flex justify-content-center align-items-center mb-4 shadow-sm" style="width: 100px; height: 100px; background-color: white; border-radius: 50%; border: 3px solid rgba(2, 132, 199, 0.1);">
                               <i class="bi bi-flag-fill" style="font-size: 3rem; color: var(--accent-blue);"></i>
                            </div>
                            <h3 class="fw-bold mb-3" style="color: var(--geni-navy); letter-spacing: -0.5px;">${window.DICCIONARIO.tit_preparando || 'Preparando equipo'}</h3>
                            <p class="text-muted mb-4 mx-auto" style="max-width: 550px; font-size: 1.05rem; line-height: 1.6;">
                                ${window.DICCIONARIO.msg_preparando || 'Aún no hay colaboradores listos para seguimiento.'}
                            </p>
                            <a href="dashboard_Objetivos.html" class="btn btn-geni-orange btn-lg rounded-pill shadow-sm px-5 py-3 fw-bold d-inline-flex align-items-center justify-content-center text-decoration-none">
                                <i class="bi bi-bullseye me-2 fs-5"></i> ${window.DICCIONARIO.btn_ir_plan || 'Ir a Planeación'}
                            </a>
                        </div>
                    </div>
                </div>`;
            return;
        }
        
        asignados.forEach(emp => {
            const completado = (emp.fase_actual === 'Revision Final' || emp.fase_actual === 'Seguimiento' || emp.fase_actual === 'Completado');
            
            const btnClass = completado ? 'btn-light w-100 fw-bold border' : 'btn-geni-orange w-100 fw-bold shadow-sm';
            const btnStyle = completado ? 'color: var(--accent-green); transition: all 0.2s;' : '';
            const btnHoverIn = completado ? "this.classList.replace('btn-light', 'btn-success'); this.style.color='white';" : "";
            const btnHoverOut = completado ? "this.classList.replace('btn-success', 'btn-light'); this.style.color='var(--accent-green)';" : "";
            const iconoBtn = completado ? 'bi-eye' : 'bi-pencil-square';
            const txtBtn = completado ? (window.DICCIONARIO.btn_ver_minuta || 'Ver Minuta') : (window.DICCIONARIO.btn_redactar_seg || 'Redactar Seguimiento');

            const lang = localStorage.getItem('idiomaGeNI') || 'es';
            let faseTrad = emp.fase_actual || 'Sin Iniciar';
            if (lang === 'en') {
                if (faseTrad === 'Completado') faseTrad = 'Ready';
                else if (faseTrad === 'Sin Iniciar') faseTrad = 'Not Started';
                else if (faseTrad) faseTrad = 'In Progress';
            }

            contenedor.innerHTML += `
                <div class="col-md-6 col-lg-4">
                    <div class="card-custom ${completado ? 'card-top-green card-glow-green' : 'card-top-orange card-glow-orange'} h-100 d-flex flex-column">
                        <div class="d-flex justify-content-between align-items-start mb-4">
                            <span class="badge ${completado ? 'bg-success bg-opacity-10 text-success border border-success border-opacity-25' : 'bg-warning bg-opacity-10 text-warning border border-warning border-opacity-50'} rounded-pill px-3 py-2 shadow-sm" style="font-weight: 700;">
                                ${completado ? `<i class="bi bi-check-circle-fill me-1"></i> ${window.DICCIONARIO.bdg_revisado || 'Revisado'}` : `<i class="bi bi-hourglass-split me-1 text-dark"></i> <span class="text-dark">${window.DICCIONARIO.bdg_pendiente || 'Pendiente'}</span>`}
                            </span>
                            <div class="bg-light rounded-circle d-flex align-items-center justify-content-center" style="width: 45px; height: 45px;">
                                <i class="bi bi-person-fill fs-4 text-secondary opacity-50"></i>
                            </div>
                        </div>
                        
                        <h5 class="fw-bold mb-1" style="color: var(--geni-navy); font-size: 1.15rem;">${emp.nombre_completo}</h5>
                        <p class="text-muted small mb-4">${emp.puesto}</p>
                        
                        <div class="mt-auto">
                            <button class="btn ${btnClass} btn-redactar-seg" style="${btnStyle}" onmouseover="${btnHoverIn}" onmouseout="${btnHoverOut}" data-num="${emp.numero_empleado}" data-nombre="${emp.nombre_completo}" data-completado="${completado}">
                                <i class="bi ${iconoBtn} me-2"></i> ${txtBtn}
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });
    } catch (error) { 
        contenedor.innerHTML = `<div class="col-12 text-center py-5 text-danger"><i class="bi bi-exclamation-triangle-fill fs-1 d-block mb-3"></i>${window.DICCIONARIO.err_red || 'Error de conexión'}</div>`;
    }
}

function abrirOIniciar(id, nombre, estaCompletado) {
    if (estaCompletado) {
        abrirModalVistaPrevia(id, nombre);
    } else {
        window.location.href = `seguimiento.html?emp=${id}`;
    }
}

async function abrirModalVistaPrevia(id, nombre) {
    const elementoModal = document.getElementById('modalVistaPrevia');
    const myModal = bootstrap.Modal.getOrCreateInstance(elementoModal);

    document.getElementById('modal_nombre').textContent = nombre;
    document.getElementById('modal_lista_objetivos').innerHTML = '<div class="text-center py-5"><div class="spinner-border text-primary" style="width: 3rem; height: 3rem;"></div></div>';
    document.getElementById('display_comentarios').innerHTML = `<p class="text-muted">${window.DICCIONARIO.msg_cargando || 'Cargando...'}</p>`;
    
    myModal.show();

    try {
        const token = obtenerToken();
        const resExp = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${id}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await resExp.json();
        
        let objHtml = '';
        objHtml += `<h6 class="fw-bold mt-2 mb-3 small text-uppercase" style="color: var(--accent-blue); letter-spacing: 0.5px;"><i class="bi bi-bullseye me-2"></i> ${window.DICCIONARIO.lbl_retos || 'Retos'}</h6>`;
        
        if(data.objetivos && data.objetivos.length > 0) {
            data.objetivos.forEach((obj, i) => {
                objHtml += `<div class="obj-mini-card border-blue shadow-sm">
                    <div class="d-flex justify-content-between mb-2">
                        <span class="badge bg-light text-secondary border px-2 py-1">${window.DICCIONARIO.lbl_reto_num || 'Reto'} ${i+1}</span>
                        <span class="badge bg-primary px-2 py-1">${obj.peso_porcentual}%</span>
                    </div>
                    <h6 class="fw-bold">${obj.descripcion}</h6>
                    <div class="small text-muted mt-2"><i class="bi bi-speedometer2 me-1"></i> ${obj.kpi_medicion || window.DICCIONARIO.lbl_kpi_no_def || 'Sin KPI'}</div>
                </div>`;
            });
        } else { 
            objHtml += `<div class="text-center py-4 text-muted">${window.DICCIONARIO.msg_sin_retos || 'Sin retos.'}</div>`; 
        }

        objHtml += `<h6 class="fw-bold mt-4 mb-3 small text-uppercase" style="color: var(--accent-green); letter-spacing: 0.5px;"><i class="bi bi-briefcase-fill me-2"></i> ${window.DICCIONARIO.lbl_func || 'Funciones'}</h6>`;
        
        if(data.funciones && data.funciones.length > 0) {
            data.funciones.forEach((func, i) => {
                objHtml += `<div class="obj-mini-card border-green shadow-sm"><h6 class="fw-bold mb-1"><i class="bi bi-check-circle-fill text-success me-2"></i>${window.DICCIONARIO.lbl_func_num || 'Función'} ${i+1}</h6><p class="small text-muted mb-0 ms-4">${func.descripcion_funcion}</p></div>`;
            });
        } else { 
            objHtml += `<div class="text-center py-4 text-muted">${window.DICCIONARIO.msg_sin_func || 'Sin funciones.'}</div>`; 
        }
        document.getElementById('modal_lista_objetivos').innerHTML = objHtml;

        const ev = data.evaluacion || {};
        let htmlComentarios = "";

        if (ev.comentario_retos) {
            htmlComentarios += `<div class="mb-3 p-3 bg-light border rounded-3 shadow-sm"><strong class="d-block text-primary small mb-1"><i class="bi bi-bullseye me-1"></i> ${window.DICCIONARIO.cat_retos || 'Retos'}</strong><span style="font-size: 0.95rem; color: var(--geni-gray); white-space: pre-wrap;">${ev.comentario_retos}</span></div>`;
        }
        if (ev.comentario_funcionales) {
            htmlComentarios += `<div class="mb-3 p-3 bg-light border rounded-3 shadow-sm"><strong class="d-block text-success small mb-1"><i class="bi bi-briefcase me-1"></i> ${window.DICCIONARIO.cat_func || 'Funciones'}</strong><span style="font-size: 0.95rem; color: var(--geni-gray); white-space: pre-wrap;">${ev.comentario_funcionales}</span></div>`;
        }
        if (ev.comentario_competencias) {
            htmlComentarios += `<div class="mb-3 p-3 bg-light border rounded-3 shadow-sm"><strong class="d-block text-info small mb-1"><i class="bi bi-people-fill me-1"></i> ${window.DICCIONARIO.cat_comp || 'Competencias'}</strong><span style="font-size: 0.95rem; color: var(--geni-gray); white-space: pre-wrap;">${ev.comentario_competencias}</span></div>`;
        }

        document.getElementById('display_comentarios').innerHTML = htmlComentarios || `<p class="text-muted fst-italic small">${window.DICCIONARIO.msg_sin_comentarios || 'Sin comentarios.'}</p>`;
        document.getElementById('display_notas_privadas').textContent = ev.notas_privadas || ev.notasPrivadas || window.DICCIONARIO.msg_sin_notas || 'Sin notas.';

    } catch (e) { 
        document.getElementById('display_comentarios').innerHTML = `<p class='text-danger'>${window.DICCIONARIO.err_carga_info || 'Error'}</p>`;
        document.getElementById('modal_lista_objetivos').innerHTML = `<p class="text-danger">${window.DICCIONARIO.err_carga_metas || 'Error'}</p>`;
    }
}