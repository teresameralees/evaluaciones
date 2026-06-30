/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let datosUsuarioActual = null;

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;
    datosUsuarioActual = usuario;
    
    construirMenuDinamico();
    
    const spanNombre = document.getElementById('nombre_jefe');
    if (spanNombre) {
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${usuario.nombre.split(' ')[0]}`;
    }
    const spanAnio = document.getElementById('txtAnio');
    if (spanAnio) {
        spanAnio.textContent = new Date().getFullYear();
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    document.getElementById('contenedor_equipo').addEventListener('click', (e) => {
        const btnPdf = e.target.closest('.btn-abrir-pdf');
        if (btnPdf) abrirExpedienteOficial(btnPdf.getAttribute('data-num'));

        const btnF4 = e.target.closest('.btn-info-f4');
        if (btnF4) mostrarAlertaF4();
    });

    cargarEquipoListo(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    if (datosUsuarioActual) {
        cargarEquipoListo(datosUsuarioActual.numero_empleado); 
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarEquipoListo(numJefe) {
    const contenedor = document.getElementById('contenedor_equipo');
    try {
        const token = obtenerToken();

        const res = await fetch(`${CONFIG.API_URL}/gerente/mi-equipo/${numJefe}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.status === 403) {
            Swal.fire({
                icon: 'error', 
                title: window.DICCIONARIO.err_auth_tit || 'No Autorizado', 
                text: window.DICCIONARIO.err_auth_msg || 'No tienes permiso.', 
                confirmButtonColor: '#E88C2C'
            }).then(() => { window.location.replace('lista_final.html'); });
            return; 
        }
        
        if (!res.ok) throw new Error(window.DICCIONARIO.err_auth_den || 'Error de acceso');

        const equipo = await res.json();
        contenedor.innerHTML = '';

        const listosParaEvaluar = equipo.filter(e => e.fase_actual === 'Revision Final' || e.fase_actual === 'Completado');

        if(listosParaEvaluar.length === 0) {
            contenedor.innerHTML = `
                <div class="col-12 mt-5 d-flex justify-content-center">
                    <div class="card shadow-lg border-0" style="border-radius: 24px; background: linear-gradient(145deg, #ffffff 0%, #f0fdfa 100%); border-top: 5px solid var(--geni-teal) !important; max-width: 750px;">
                        <div class="card-body text-center py-5 px-4">
                            <h3 class="fw-bold mb-3" style="color: var(--geni-navy);">${window.DICCIONARIO.tit_no_cierre || 'Aún no es tiempo'}</h3>
                            <p class="text-muted mb-4 mx-auto">${window.DICCIONARIO.desc_no_cierre || 'No hay colaboradores listos para la evaluación final.'}</p>
                            <a href="lista_seguimiento.html" class="btn btn-geni-orange btn-lg rounded-pill px-5 py-3 fw-bold">${window.DICCIONARIO.btn_ir_seg || 'Ir a Seguimiento'}</a>
                        </div>
                    </div>
                </div>`;
            return;
        }

        listosParaEvaluar.forEach(emp => {
            const f1 = parseFloat(emp.total_reto) > 0 || emp.tiene_comentarios_f1 === 1;
            const f2 = parseFloat(emp.total_funcional) > 0;
            const f3 = parseFloat(emp.total_competencias) > 0;
            const f4 = parseFloat(emp.calificacion_final) > 0; 
            const f5 = (emp.dnc_cursos && emp.dnc_cursos.toString().trim() !== '') || 
                       (emp.dnc_acompanamiento && emp.dnc_acompanamiento.toString().trim() !== '') || 
                       emp.fase_actual === 'Completado';       

            let pasosCompletados = [f1, f2, f3, f4, f5].filter(Boolean).length;
            let porcentaje = (pasosCompletados / 5) * 100;

            const txtBdgG = window.DICCIONARIO.bdg_guardado || 'Guardado';
            const txtBdgP = window.DICCIONARIO.bdg_pendiente || 'Pendiente';

            let menuDocs = `
                <div class="mb-3 mt-1">
                    <a href="formato1.html?emp=${emp.numero_empleado}" class="doc-link ${f1 ? '' : 'pending'} text-decoration-none">
                        <span><i class="bi bi-file-earmark-text-fill me-2 ${f1 ? 'text-teal' : ''}"></i> ${window.DICCIONARIO.f1_retos || 'F1: Retos'}</span>
                        <span class="badge ${f1 ? 'badge-guardado' : 'badge-pendiente'} rounded-pill">${f1 ? txtBdgG : txtBdgP}</span>
                    </a>
                    <a href="formato2.html?emp=${emp.numero_empleado}" class="doc-link ${f2 ? '' : 'pending'} text-decoration-none">
                        <span><i class="bi bi-file-earmark-text-fill me-2 ${f2 ? 'text-teal' : ''}"></i> ${window.DICCIONARIO.f2_func || 'F2: Funciones'}</span>
                        <span class="badge ${f2 ? 'badge-guardado' : 'badge-pendiente'} rounded-pill">${f2 ? txtBdgG : txtBdgP}</span>
                    </a>
                    <a href="formato3.html?emp=${emp.numero_empleado}" class="doc-link ${f3 ? '' : 'pending'} text-decoration-none">
                        <span><i class="bi bi-file-earmark-text-fill me-2 ${f3 ? 'text-teal' : ''}"></i> ${window.DICCIONARIO.f3_comp || 'F3: Competencias'}</span>
                        <span class="badge ${f3 ? 'badge-guardado' : 'badge-pendiente'} rounded-pill">${f3 ? txtBdgG : txtBdgP}</span>
                    </a>
                    
                    <div class="btn-info-f4" style="cursor: pointer; display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; font-size: 0.85rem; color: #94a3b8; background-color: #f8fafc; border-radius: 6px; margin-bottom: 2px; border: 1px dashed #e2e8f0; transition: 0.2s;">
                        <span><i class="bi bi-lock-fill me-2 opacity-50"></i> ${window.DICCIONARIO.f4_res || 'F4: Resultado Generado'}</span>
                    </div>

                    <a href="formato5.html?emp=${emp.numero_empleado}" class="doc-link ${f5 ? '' : 'pending'} text-decoration-none">
                        <span><i class="bi bi-file-earmark-text-fill me-2 ${f5 ? 'text-teal' : ''}"></i> ${window.DICCIONARIO.f5_cierre || 'F5: Feedback Final'}</span>
                        <span class="badge ${f5 ? 'badge-guardado' : 'badge-pendiente'} rounded-pill">${f5 ? txtBdgG : txtBdgP}</span>
                    </a>
                </div>
            `;

            let botonAccion = '';
            let botonesHTML = '';

            if (pasosCompletados === 5) {
                botonesHTML += `<button class="btn btn-sm btn-danger shadow-sm rounded-pill px-3 btn-abrir-pdf" data-num="${emp.numero_empleado}" title="Ver Expediente"><i class="bi bi-file-pdf-fill"></i> ${window.DICCIONARIO.btn_ver_pdf || 'Ver PDF'}</button>`;                
            } else {
                let linkSig = "formato1.html"; 
                let txtSig = window.DICCIONARIO.btn_iniciar_eval || 'Iniciar Evaluación';
                
                if (!f1) { linkSig = "formato1.html"; txtSig = window.DICCIONARIO.btn_iniciar_eval || 'Iniciar Evaluación'; } 
                else if (!f2) { linkSig = "formato2.html"; txtSig = window.DICCIONARIO.btn_cont_f2 || 'Continuar F2'; } 
                else if (!f3) { linkSig = "formato3.html"; txtSig = window.DICCIONARIO.btn_cont_f3 || 'Continuar F3'; } 
                else if (!f4) { linkSig = "formato4.html"; txtSig = window.DICCIONARIO.btn_ir_f4 || 'Generar F4'; } 
                else if (!f5) { linkSig = "formato5.html"; txtSig = window.DICCIONARIO.btn_ir_f5 || 'Feedback Final'; }
                
                botonAccion = `
                    <a href="${linkSig}?emp=${emp.numero_empleado}" class="btn btn-evaluar w-100 py-2 shadow-sm d-block text-center mt-auto text-decoration-none">
                        <i class="bi bi-arrow-right-circle me-2"></i> ${txtSig}
                    </a>`;
            }

            contenedor.innerHTML += `
                <div class="col-md-6 col-lg-4">
                    <div class="card-empleado p-4 h-100 d-flex flex-column">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="fw-bold mb-0" style="color: var(--geni-navy);">${emp.nombre_completo}</h5>
                            <i class="bi bi-person-circle fs-3 text-secondary opacity-25"></i>
                        </div>
                        <p class="text-muted small mb-2">${emp.puesto}</p>
                        
                        <div class="progress mb-3" style="height: 4px; border-radius: 10px; background-color: #e2e8f0;">
                            <div class="progress-bar" role="progressbar" style="width: ${porcentaje}%; background-color: var(--geni-teal);"></div>
                        </div>

                        ${menuDocs}
                        
                        <div class="mt-auto d-flex justify-content-center">
                            ${botonesHTML}
                            ${botonAccion}
                        </div>
                    </div>
                </div>
            `;
        });
    } catch (e) { 
        contenedor.innerHTML = `
            <div class="col-12 text-center py-5 text-danger">
                <i class="bi bi-exclamation-triangle-fill fs-1 d-block mb-3"></i>
                ${window.DICCIONARIO.err_red || 'Error de red'}
            </div>`;
    }
}

async function abrirExpedienteOficial(numEmpleado) {
    try {
        Swal.fire({ title: window.DICCIONARIO.swal_abriendo_tit || 'Abriendo...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        const token = obtenerToken(); 
        
        const res = await fetch(`${CONFIG.API_URL}/expediente/descargar-final/${numEmpleado}`, {
            method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) { throw new Error(window.DICCIONARIO.err_pdf_msg || 'Error al obtener PDF'); }

        const blob = await res.blob();
        const pdfBlob = new Blob([blob], { type: 'application/pdf' });
        const fileUrl = window.URL.createObjectURL(pdfBlob);
        
        window.open(fileUrl, '_blank');
        Swal.close(); 
        setTimeout(() => window.URL.revokeObjectURL(fileUrl), 10000);

    } catch (error) {
        console.error("Error al abrir el PDF:", error);
        Swal.fire('Error', window.DICCIONARIO.err_pdf_gen_msg || 'Error general con el PDF', 'error');
    }
}

function mostrarAlertaF4() {
    Swal.fire({
        icon: 'info', 
        title: window.DICCIONARIO.info_f4_tit || 'Cálculo Automático', 
        text: window.DICCIONARIO.info_f4_msg || 'El sistema calculará este formato en automático.',
        confirmButtonColor: '#0C8382', 
        confirmButtonText: window.DICCIONARIO.btn_entendido || 'Entendido'
    });
}