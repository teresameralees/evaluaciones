/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let datosGlobales = []; 
let faseActiva = null; 
let chartInstance = null; 
let planeacionBloqueada = false;

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", async function() {
    construirMenuDinamico();

    const usuario = validarSeguridad();
    if (!usuario) {
        Swal.fire({icon: 'warning', title: 'Session Expired', text: window.DICCIONARIO.swal_error_red_msg || 'Sesión finalizada'})
            .then(() => window.location.href = 'index.html');
        return;
    }
    
    document.getElementById('nav_nombre_rh').innerHTML = `<i class="bi bi-person-badge-fill me-1 opacity-75"></i> ${usuario.nombre.split(' ')[0]} (RH)`;
    document.getElementById('ui_anio').textContent = new Date().getFullYear();

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    document.getElementById('btn_programar').addEventListener('click', programarBloqueo);
    document.getElementById('btn_bloquear').addEventListener('click', confirmarBloqueo);
    document.getElementById('btn_desbloquear').addEventListener('click', desbloquearSistema);
    
    document.getElementById('btnCerrarTabla').addEventListener('click', cerrarTabla);
    document.getElementById('btnLimpiarFiltros').addEventListener('click', limpiarFiltrosTabla);
    document.getElementById('filtroTexto').addEventListener('input', procesarFiltros);
    document.getElementById('filtroDepto').addEventListener('change', procesarFiltros);
    document.getElementById('filtroJefe').addEventListener('change', procesarFiltros);
    document.getElementById('filtroGraficaDepto').addEventListener('change', actualizarGraficaIndependiente);

    document.querySelectorAll('.kpi-interactive').forEach(kpi => {
        kpi.addEventListener('click', (e) => seleccionarFase(e.currentTarget.getAttribute('data-fase')));
    });

    document.getElementById('tabla_directorio').addEventListener('click', (e) => {
        const btnVer = e.target.closest('.btn-ver');
        if (btnVer) verObjetivosRapido(btnVer.getAttribute('data-num'), btnVer.getAttribute('data-nombre'));
        
        const btnPdf = e.target.closest('.btn-pdf');
        if (btnPdf) descargarPDF(btnPdf.getAttribute('data-num'));
    });

    await verificarConfiguracionRH();
    cargarDirectorio();
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    actualizarEstadoBloqueoVisual();
    if(datosGlobales.length > 0) {
        procesarFiltros(); 
        actualizarGraficaIndependiente();
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */

async function verificarConfiguracionRH() {
    try {
        const token = obtenerToken();
        const configRes = await fetch(`${CONFIG.API_URL}/rh/config`, { headers: { 'Authorization': `Bearer ${token}` } });
        
        if (configRes.ok) {
            const config = await configRes.json();
            
            if (config.planeacion_bloqueada) {
                aplicarUIBloqueada();
            } else if (config.fecha_cierre) {
                planeacionBloqueada = false;
                const fechaLimpia = config.fecha_cierre.split('T')[0]; 
                
                document.getElementById('info_fecha_cierre').classList.remove('d-none');
                document.getElementById('fecha_programada_text').setAttribute('data-fecha', fechaLimpia);
                
                actualizarEstadoBloqueoVisual(); 
            } else {
                actualizarEstadoBloqueoVisual();
            }
        }
    } catch (e) { console.error(e); }
}

function actualizarEstadoBloqueoVisual() {
    if (planeacionBloqueada) {
        aplicarUIBloqueada();
    } else {
        aplicarUIDesbloqueada();
        
        const textFecha = document.getElementById('fecha_programada_text');
        const fechaRaw = textFecha.getAttribute('data-fecha');
        if (fechaRaw) {
            const dateObj = new Date(fechaRaw + 'T12:00:00');
            const lang = localStorage.getItem('idiomaGeNI') || 'es';
            const locales = lang === 'en' ? 'en-US' : 'es-MX';
            const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            textFecha.textContent = dateObj.toLocaleDateString(locales, opciones);
            
            const btnProg = document.getElementById('btn_programar');
            btnProg.innerHTML = `<i class="bi bi-pencil-square me-1"></i> ${window.DICCIONARIO.btn_edit_fec || 'Editar Fecha'}`;
            btnProg.classList.replace('btn-outline-danger', 'btn-outline-secondary');
        }
    }
}

function aplicarUIBloqueada() {
    planeacionBloqueada = true;
    document.getElementById('badge_estado_bloqueo').className = "badge bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25 px-3 py-2 rounded-pill me-3";
    document.getElementById('badge_estado_bloqueo').innerHTML = `<i class="bi bi-lock-fill me-1"></i> ${window.DICCIONARIO.bdg_bloqueado || 'Bloqueado'}`;
    document.getElementById('texto_estado_bloqueo').innerHTML = window.DICCIONARIO.txt_bloqueado || 'El sistema no permite asignar nuevas metas.';
    document.getElementById('info_fecha_cierre').classList.add('d-none');
    
    document.getElementById('btn_bloquear').classList.add('d-none');
    document.getElementById('btn_programar').classList.add('d-none');
    document.getElementById('btn_desbloquear').classList.remove('d-none');
}

function aplicarUIDesbloqueada() {
    planeacionBloqueada = false;
    document.getElementById('badge_estado_bloqueo').className = "badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-3 py-2 rounded-pill me-3";
    document.getElementById('badge_estado_bloqueo').innerHTML = `<i class="bi bi-unlock-fill me-1"></i> ${window.DICCIONARIO.bdg_abierto || 'Abierto'}`;
    document.getElementById('texto_estado_bloqueo').innerHTML = window.DICCIONARIO.txt_abierto || 'Los líderes pueden asignar retos a su equipo.';
    
    document.getElementById('btn_desbloquear').classList.add('d-none');
    document.getElementById('btn_bloquear').classList.remove('d-none');
    const btnProg = document.getElementById('btn_programar');
    btnProg.classList.remove('d-none');
    
    if(!document.getElementById('fecha_programada_text').getAttribute('data-fecha')){
        btnProg.innerHTML = `<i class="bi bi-calendar-x-fill me-1"></i> ${window.DICCIONARIO.btn_prog || 'Programar Cierre'}`;
        btnProg.className = 'btn btn-outline-danger fw-bold shadow-sm me-2';
    }
}

function programarBloqueo() {
    if (planeacionBloqueada) {
        Swal.fire({ icon: 'info', title: window.DICCIONARIO.swal_ya_bloq_tit || 'Bloqueado', text: window.DICCIONARIO.swal_ya_bloq_msg || 'El sistema ya está bloqueado.' });
        return;
    }

    const minDate = new Date().toISOString().split('T')[0];

    Swal.fire({
        title: window.DICCIONARIO.swal_prog_tit || 'Programar Cierre',
        html: `<p class="text-muted small mb-3">${window.DICCIONARIO.swal_prog_html || 'Selecciona el último día válido'}</p>
               <input type="date" id="fechaCierre" class="swal2-input w-75 mx-auto" min="${minDate}">`,
        icon: 'info', showCancelButton: true, confirmButtonColor: '#dc3545',
        confirmButtonText: window.DICCIONARIO.swal_prog_btn || 'Programar', cancelButtonText: window.DICCIONARIO.swal_cancel || 'Cancelar',
        preConfirm: () => {
            const fecha = Swal.getPopup().querySelector('#fechaCierre').value;
            if (!fecha) Swal.showValidationMessage(`Selecciona una fecha / Select a date`);
            return fecha;
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            const fechaSeleccionada = result.value; 
            try {
                const token = obtenerToken();
                const res = await fetch(`${CONFIG.API_URL}/rh/programar`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ fecha: fechaSeleccionada })
                });
                
                if (res.ok) {
                    const dateObj = new Date(fechaSeleccionada + 'T12:00:00'); 
                    const lang = localStorage.getItem('idiomaGeNI') || 'es';
                    const locales = lang === 'en' ? 'en-US' : 'es-MX';
                    const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                    const fechaFormateada = dateObj.toLocaleDateString(locales, opciones);
                    
                    Swal.fire(window.DICCIONARIO.swal_ok || '¡Listo!', `${window.DICCIONARIO.swal_prog_ok_msg || 'Fecha configurada para'} ${fechaFormateada}.`, 'success').then(() => location.reload());
                }
            } catch (error) {
                Swal.fire(window.DICCIONARIO.swal_err || 'Error', window.DICCIONARIO.swal_error_red_tit || 'Error de conexión', 'error');
            }
        }
    });
}

function confirmarBloqueo() {
    if (planeacionBloqueada) {
        Swal.fire({ icon: 'info', title: window.DICCIONARIO.swal_ya_bloq_tit || 'Info', text: window.DICCIONARIO.swal_ya_bloq_msg || 'Ya está bloqueado.' });
        return;
    }

    Swal.fire({
        title: window.DICCIONARIO.swal_bloq_tit || '¿Bloquear ahora?',
        text: window.DICCIONARIO.swal_bloq_msg || 'Se detendrá la asignación de metas.',
        icon: 'warning', showCancelButton: true, confirmButtonColor: '#dc3545',
        confirmButtonText: window.DICCIONARIO.swal_bloq_btn || 'Sí, bloquear', cancelButtonText: window.DICCIONARIO.swal_cancel || 'Cancelar'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const token = obtenerToken();
                const res = await fetch(`${CONFIG.API_URL}/rh/bloquear`, {
                    method: 'PUT', headers: { 'Authorization': `Bearer ${token}` }
                });

                if (res.ok) {
                    Swal.fire(window.DICCIONARIO.swal_bloq_ok || 'Bloqueado', window.DICCIONARIO.swal_bloq_ok_msg || 'El sistema ha sido bloqueado.', 'success');
                    aplicarUIBloqueada();
                } else {
                    Swal.fire(window.DICCIONARIO.swal_err || 'Error', window.DICCIONARIO.swal_err_red_msg || 'Fallo al bloquear la BD.', 'error');
                }
            } catch (error) {
                Swal.fire(window.DICCIONARIO.swal_err || 'Error', window.DICCIONARIO.swal_error_red_tit || 'Error de red', 'error');
            }
        }
    });
}

function desbloquearSistema() {
    Swal.fire({
        title: window.DICCIONARIO.swal_reabrir_tit || '¿Reabrir sistema?',
        text: window.DICCIONARIO.swal_reabrir_msg || 'Se permitirá asignar metas nuevamente.',
        icon: 'warning', showCancelButton: true, confirmButtonColor: '#198754',
        confirmButtonText: window.DICCIONARIO.swal_reabrir_btn || 'Sí, reabrir', cancelButtonText: window.DICCIONARIO.swal_cancel || 'Cancelar'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const token = obtenerToken();
                const res = await fetch(`${CONFIG.API_URL}/rh/desbloquear`, {
                    method: 'PUT', headers: { 'Authorization': `Bearer ${token}` }
                });

                if (res.ok) {
                    Swal.fire(window.DICCIONARIO.swal_reabrir_ok || 'Reabierto', window.DICCIONARIO.swal_reabrir_ok_msg || 'El sistema ha sido desbloqueado.', 'success');
                    aplicarUIDesbloqueada();
                } else {
                    Swal.fire(window.DICCIONARIO.swal_err || 'Error', window.DICCIONARIO.swal_err_red_msg || 'No se pudo desbloquear.', 'error');
                }
            } catch (error) {
                Swal.fire(window.DICCIONARIO.swal_err || 'Error', window.DICCIONARIO.swal_error_red_tit || 'Error de red', 'error');
            }
        }
    });
}

async function cargarDirectorio() {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/rh/directorio`, {
            method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error("Acceso denegado");
        datosGlobales = await res.json();
        poblarFiltrosEstaticos(datosGlobales);
        procesarFiltros(); 
    } catch (error) { console.error(error); }
}

function poblarFiltrosEstaticos(datos) {
    const selectDepto = document.getElementById('filtroDepto');
    const selectJefe = document.getElementById('filtroJefe');
    const selectGrafica = document.getElementById('filtroGraficaDepto'); 
  
    selectDepto.innerHTML = `<option value="Todos" data-i18n="opt_todos_deptos">${window.DICCIONARIO.opt_todos_deptos || 'Todos los Deptos'}</option>`;
    selectJefe.innerHTML = `<option value="Todos" data-i18n="opt_todos_lideres">${window.DICCIONARIO.opt_todos_lideres || 'Todos los Líderes'}</option>`;
    selectGrafica.innerHTML = `<option value="Todos" data-i18n="opt_planta">${window.DICCIONARIO.opt_planta || 'Toda la Planta'}</option>`;

    const deptosUnicos = [...new Set(datos.map(item => item.departamento).filter(Boolean))].sort();
    const jefesUnicos = [...new Set(datos.map(item => item.nombre_jefe).filter(Boolean))].sort();
    
    deptosUnicos.forEach(depto => {
        selectDepto.innerHTML += `<option value="${depto}">${depto}</option>`;
        selectGrafica.innerHTML += `<option value="${depto}">${depto}</option>`;
    });

    jefesUnicos.forEach(jefe => {
        selectJefe.innerHTML += `<option value="${jefe}">${jefe}</option>`;
    });
}

function seleccionarFase(fase) {
    const contenedorTabla = document.getElementById('contenedor_tabla');
    if (faseActiva === fase) { cerrarTabla(); return; }

    faseActiva = fase;
    contenedorTabla.classList.remove('d-none');
    document.querySelectorAll('.kpi-interactive').forEach(el => el.classList.remove('kpi-activa'));
    document.getElementById(`card_${fase.replace(' ', '_')}`).classList.add('kpi-activa');
    
    procesarFiltros();
    setTimeout(() => { contenedorTabla.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100);
}

function cerrarTabla() {
    document.getElementById('contenedor_tabla').classList.add('d-none');
    document.querySelectorAll('.kpi-interactive').forEach(el => el.classList.remove('kpi-activa'));
    faseActiva = null;
    limpiarFiltrosTabla();
}

function limpiarFiltrosTabla() {
    document.getElementById('filtroTexto').value = '';
    document.getElementById('filtroDepto').value = 'Todos';
    document.getElementById('filtroJefe').value = 'Todos';
    procesarFiltros();
}

function procesarFiltros() {
    const txt = document.getElementById('filtroTexto').value.toLowerCase();
    const depto = document.getElementById('filtroDepto').value;
    const jefe = document.getElementById('filtroJefe').value;
    const lang = localStorage.getItem('idiomaGeNI') || 'es';

    const datosUniverso = datosGlobales.filter(emp => {
        const matchTexto = (emp.nombre_completo && emp.nombre_completo.toLowerCase().includes(txt)) || 
                           (emp.numero_empleado && emp.numero_empleado.toLowerCase().includes(txt));
        const matchDepto = (depto === 'Todos') ? true : emp.departamento === depto;
        const matchJefe = (jefe === 'Todos') ? true : emp.nombre_jefe === jefe;
        return matchTexto && matchDepto && matchJefe;
    });

    calcularKPIs(datosUniverso);
    dibujarCampanaGauss(datosUniverso);

    const faseParaFiltrar = faseActiva || 'Todos'; 
    const datosParaTabla = datosUniverso.filter(emp => {
        if (faseParaFiltrar === 'Todos') return true;
        if (faseParaFiltrar === 'Completado') return emp.fase_actual === 'Completado';
        if (faseParaFiltrar === 'Sin Iniciar') return emp.fase_actual === 'Sin Iniciar' || !emp.fase_actual;
        if (faseParaFiltrar === 'Progreso') return emp.fase_actual !== 'Completado' && emp.fase_actual !== 'Sin Iniciar' && emp.fase_actual;
        return true;
    });

    let txtDirectorio = window.DICCIONARIO.tit_dir_gen || 'Directorio';
    let faseTraducida = "";
    if(faseActiva === 'Completado') faseTraducida = lang === 'en' ? "Ready" : "Completado";
    else if(faseActiva === 'Progreso') faseTraducida = lang === 'en' ? "In Progress" : "Progreso";
    else if(faseActiva === 'Sin Iniciar') faseTraducida = lang === 'en' ? "Not Started" : "Sin Iniciar";

    if (faseActiva && faseActiva !== 'Todos') txtDirectorio += ` - ${lang === 'en' ? 'Phase:' : 'Fase:'} ${faseTraducida}`;
    document.getElementById('titulo_tabla').textContent = txtDirectorio;
    document.getElementById('contador_tabla').textContent = `(${datosParaTabla.length})`;
    
    pintarTabla(datosParaTabla);
}

function calcularKPIs(datos) {
    let completadas = 0, progreso = 0, sinIniciar = 0;
    datos.forEach(emp => {
        if (emp.fase_actual === 'Completado') completadas++;
        else if (emp.fase_actual === 'Sin Iniciar' || !emp.fase_actual) sinIniciar++;
        else progreso++;
    });
    document.getElementById('kpi_total').textContent = datos.length;
    document.getElementById('kpi_completadas').textContent = completadas;
    document.getElementById('kpi_progreso').textContent = progreso;
    document.getElementById('kpi_sin_iniciar').textContent = sinIniciar;
}

function pintarTabla(datos) {
    const tbody = document.getElementById('tabla_directorio');
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    tbody.innerHTML = '';

    if (datos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-5 text-muted"><i class="bi bi-inbox fs-3 d-block mb-2 opacity-50"></i> ${window.DICCIONARIO.txt_sin_datos || 'No hay datos'}</td></tr>`;
        return;
    }

    datos.forEach(emp => {
        let faseTraducida = emp.fase_actual || 'Sin Iniciar';
        if (lang === 'en') {
            if (faseTraducida === 'Completado') faseTraducida = 'Ready';
            else if (faseTraducida === 'Sin Iniciar') faseTraducida = 'Not Started';
            else if (faseTraducida) faseTraducida = 'In Progress';
        }

        let badgeClass = emp.fase_actual === 'Completado' ? 'bg-success' : (emp.fase_actual !== 'Sin Iniciar' && emp.fase_actual ? 'bg-warning text-dark' : 'bg-secondary');
        
        let botonesHTML = `<button class="btn btn-sm btn-outline-info rounded-pill fw-bold shadow-sm px-3 me-2 btn-ver" data-num="${emp.numero_empleado}" data-nombre="${emp.nombre_completo}" title="Solo Lectura"><i class="bi bi-eye-fill"></i> ${window.DICCIONARIO.btn_ver || 'Ver'}</button>`;
        if (emp.fase_actual === 'Completado') {
            botonesHTML += `<button class="btn btn-sm btn-danger shadow-sm rounded-pill px-3 btn-pdf" data-num="${emp.numero_empleado}" title="Download PDF"><i class="bi bi-file-pdf-fill"></i> ${window.DICCIONARIO.btn_pdf || 'PDF'}</button>`;            
        }

        const calif = (emp.calificacion_final && emp.calificacion_final > 0) ? parseFloat(emp.calificacion_final).toFixed(1) : '-';

        tbody.innerHTML += `
            <tr>
                <td class="px-4 py-3">
                    <div class="fw-bold" style="color: var(--geni-navy);">${emp.nombre_completo}</div>
                    <div class="small text-muted">${emp.numero_empleado} | ${emp.puesto}</div>
                </td>
                <td class="px-4 py-3 align-middle text-muted fw-medium">${emp.departamento || 'N/A'}</td>
                <td class="px-4 py-3 align-middle text-muted small"><i class="bi bi-person-fill me-1"></i>${emp.nombre_jefe}</td>
                <td class="px-4 py-3 align-middle text-center"><span class="badge ${badgeClass} bg-opacity-10 border rounded-pill px-3 py-2 text-dark">${faseTraducida}</span></td>
                <td class="px-4 py-3 align-middle text-center fw-bold fs-5 text-secondary">${calif}</td>
                <td class="px-4 py-3 align-middle text-center">${botonesHTML}</td>
            </tr>
        `;
    });
}

window.cambiarPestanaModal = function(pestaña) {
    const isRetos = pestaña === 'retos';
    document.getElementById('modal-tab-retos').classList.toggle('d-none', !isRetos);
    document.getElementById('modal-tab-funciones').classList.toggle('d-none', isRetos);
    document.getElementById('btn-tab-retos').classList.toggle('active', isRetos);
    document.getElementById('btn-tab-funciones').classList.toggle('active', !isRetos);
};

async function verObjetivosRapido(numEmpleado, nombreEmpleado) {
    try {
        const lang = localStorage.getItem('idiomaGeNI') || 'es';
        const msjLoad = lang === 'en' ? 'Loading record...' : 'Abriendo expediente...';
        Swal.fire({ title: msjLoad, allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, { 
            headers: { 'Authorization': `Bearer ${token}` } 
        });

        if (res.status === 404) {
            Swal.fire({
                icon: 'info', title: window.DICCIONARIO.swal_sin_reg_tit || 'Sin registros', text: window.DICCIONARIO.swal_sin_reg_msg || 'El colaborador no tiene expediente.',
                confirmButtonColor: '#1F474E', confirmButtonText: window.DICCIONARIO.swal_entendido || 'Entendido'
            });
            return; 
        }
        if (!res.ok) throw new Error("Error de carga");
        
        const data = await res.json();

        let htmlContent = `
        <div class="text-start mt-3">
            <ul class="nav nav-tabs fw-bold mb-4 modal-tabs border-bottom" role="tablist">
                <li class="nav-item flex-grow-1 text-center"><a class="nav-link active py-3 text-primary" id="btn-tab-retos" onclick="cambiarPestanaModal('retos')"><i class="bi bi-bullseye me-2"></i> ${window.DICCIONARIO.mod_retos || 'Retos'}</a></li>
                <li class="nav-item flex-grow-1 text-center"><a class="nav-link py-3 text-success" id="btn-tab-funciones" onclick="cambiarPestanaModal('funciones')"><i class="bi bi-briefcase-fill me-2"></i> ${window.DICCIONARIO.mod_func || 'Funciones'}</a></li>
            </ul>
            <div id="modal-tab-retos">`;
        
        if (data.objetivos && data.objetivos.length > 0) {
            data.objetivos.forEach((obj, i) => {
                htmlContent += `<div class="obj-mini-card"><div class="d-flex justify-content-between mb-2"><span class="badge bg-light text-secondary border px-2 py-1">${window.DICCIONARIO.mod_reto_num || 'Reto'} ${i+1}</span><span class="badge bg-primary px-2 py-1">${obj.peso_porcentual}%</span></div><h6 class="fw-bold">${obj.descripcion}</h6><div class="small text-muted mt-2"><i class="bi bi-speedometer2 me-1"></i> ${obj.kpi_medicion || window.DICCIONARIO.mod_no_kpi || 'Sin KPI'}</div></div>`;
            });
        } else { 
            htmlContent += `<div class="text-center py-4 text-muted">${window.DICCIONARIO.mod_sin_retos || 'Sin retos.'}</div>`; 
        }

        htmlContent += `</div><div id="modal-tab-funciones" class="d-none">`;
        
        if (data.funciones && data.funciones.length > 0) {
            data.funciones.forEach((func, i) => {
                htmlContent += `<div class="obj-mini-card border-success border-start border-4"><h6 class="fw-bold mb-1"><i class="bi bi-check-circle-fill text-success me-2"></i>${window.DICCIONARIO.mod_act_num || 'Actividad'} ${i+1}</h6><p class="small text-muted mb-0 ms-4">${func.descripcion_funcion}</p></div>`;
            });
        } else { 
            htmlContent += `<div class="text-center py-4 text-muted">${window.DICCIONARIO.mod_sin_func || 'Sin funciones.'}</div>`; 
        }
        htmlContent += `</div></div>`;

        Swal.fire({ title: nombreEmpleado, html: htmlContent, width: '650px', showCloseButton: true, showConfirmButton: false });
        
    } catch (e) { 
        Swal.fire(window.DICCIONARIO.swal_err || 'Error', window.DICCIONARIO.swal_err_red || 'Fallo de conexión.', 'error'); 
    }
}

function dibujarCampanaGauss(datosDelFiltro) {
    const ctx = document.getElementById('graficaDistribucion').getContext('2d');
    if (chartInstance) chartInstance.destroy();
    
    let c = { 'D (<70)': 0, 'C (70-79)': 0, 'B (80-89)': 0, 'A (90-100)': 0 };
    datosDelFiltro.forEach(emp => {
        const calif = parseFloat(emp.calificacion_final || 0);
        if (calif > 0) {
            if (calif < 70) c['D (<70)']++; else if (calif < 80) c['C (70-79)']++; else if (calif < 90) c['B (80-89)']++; else c['A (90-100)']++;
        }
    });

    const dataVisual = Object.values(c);
    const hayDatos = dataVisual.some(v => v > 0);
    
    chartInstance = new Chart(ctx, {
        type: 'line', 
        data: {
            labels: Object.keys(c),
            datasets: [{
                label: window.DICCIONARIO.graf_lbl_eje || 'Cantidad de Empleados', 
                data: dataVisual, borderColor: '#00828a', backgroundColor: 'rgba(0,130,138,0.2)', 
                borderWidth: 3, fill: true, tension: 0.4, pointBackgroundColor: ['#dc3545', '#ffc107', '#00828a', '#198754'], pointRadius: hayDatos ? 6 : 0
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    });
}

function actualizarGraficaIndependiente() {
    const deptoSeleccionado = document.getElementById('filtroGraficaDepto').value;
    let datosParaGrafica = datosGlobales;
    if (deptoSeleccionado !== 'Todos') {
        datosParaGrafica = datosGlobales.filter(emp => emp.departamento === deptoSeleccionado);
    }
    dibujarCampanaGauss(datosParaGrafica);
}

async function descargarPDF(numEmpleado) {
    try {
        const lang = localStorage.getItem('idiomaGeNI') || 'es';
        const msjLoad = lang === 'en' ? 'Generating record...' : 'Generando expediente...';
        Swal.fire({ title: msjLoad, allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        
        const token = obtenerToken(); 
        const res = await fetch(`${CONFIG.API_URL}/expediente/descargar-final/${numEmpleado}`, { 
            method: 'GET', headers: { 'Authorization': `Bearer ${token}` } 
        });

        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.error || "Error desconocido al descargar");
        }
        
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
        Swal.close();
        setTimeout(() => window.URL.revokeObjectURL(url), 10000);
        
    } catch (e) { 
        Swal.fire({ icon: 'warning', title: 'Error', text: e.message, confirmButtonColor: '#1F474E' }); 
    }
}