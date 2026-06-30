/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
const urlParams = new URLSearchParams(window.location.search);
const empleadoID = urlParams.get('emp') || urlParams.get('EMP');
let datosExpediente = null; 

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    
    const usuario = validarSeguridad();
    if (!usuario) return;
    construirMenuDinamico();

    const spanNombre = document.getElementById('nombre_jefe');
    if (spanNombre) {
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${usuario.nombre.split(' ')[0]}`;
    }

    const uiJefe = document.getElementById('uiJefe');
    if (uiJefe) { 
        uiJefe.textContent = usuario.nombre_completo || usuario.nombre; 
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    document.getElementById('btnGuardar').addEventListener('click', guardarYContinuar);

    if (!empleadoID) { 
        Swal.fire({icon: 'error', title: 'Error', text: window.DICCIONARIO.err_no_emp || 'Falta ID del empleado.'}).then(()=> window.location.replace('lista_final.html'));
        return; 
    }

    cargarFormatoDesdeBD(empleadoID);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    if (datosExpediente && document.getElementById('contenedorFichas').innerHTML !== '') {
        cargarFichasVisuales(); 
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarFormatoDesdeBD(numEmpleado) {
    try {
        const token = obtenerToken(); 
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.status === 403) {
            Swal.fire({
                icon: 'error', title: window.DICCIONARIO.err_auth_tit || 'No Autorizado', text: window.DICCIONARIO.err_auth_msg || 'No tienes permiso.', confirmButtonColor: '#E88C2C'
            }).then(() => window.location.replace('lista_final.html'));
            return; 
        }
        
        if(!res.ok) throw new Error(window.DICCIONARIO.err_red || 'Error de Red');
        
        datosExpediente = await res.json();
        
        document.getElementById('uiNombre').textContent = datosExpediente.empleado.nombre_completo;
        document.getElementById('uiPuesto').textContent = datosExpediente.empleado.puesto;

        cargarFichasVisuales();

    } catch (error) {
        document.getElementById('contenedorFichas').innerHTML = `<div class="alert alert-danger shadow-sm"><i class="bi bi-x-circle-fill me-2"></i> ${window.DICCIONARIO.err_red || 'No se pudo conectar al servidor.'}</div>`;
    }
}

function cargarFichasVisuales() {
    const contenedor = document.getElementById('contenedorFichas');
    contenedor.innerHTML = ''; 

    if (!datosExpediente.objetivos || datosExpediente.objetivos.length === 0) {
        contenedor.innerHTML = `<div class="alert alert-warning border-0 shadow-sm"><i class="bi bi-exclamation-triangle-fill text-warning me-2"></i> ${window.DICCIONARIO.msg_sin_retos || 'No hay retos asignados.'}</div>`; 
        return;
    }

    datosExpediente.objetivos.forEach((obj, index) => {
        let letraGuardada = "";
        if (obj.logro_porcentual == 110) letraGuardada = "A";
        else if (obj.logro_porcentual == 100) letraGuardada = "B";
        else if (obj.logro_porcentual == 80) letraGuardada = "C";
        else if (obj.logro_porcentual == 0 && obj.logro_porcentual !== null) letraGuardada = "D";

        const txtAreaExistente = document.getElementById(`ui_comentario_${obj.id_objetivo}`);
        const comentarioActual = txtAreaExistente ? txtAreaExistente.value : (obj.comentarios ? obj.comentarios : '');
        
        const selectExistente = document.getElementById(`ui_logro_${obj.id_objetivo}`);
        if(selectExistente && selectExistente.value) letraGuardada = selectExistente.value;

        const inputId = `ui_logro_${obj.id_objetivo}`;

        contenedor.innerHTML += `
            <div class="ficha-objetivo">
                <div class="ficha-header d-flex justify-content-between align-items-center">
                    <span><span class="text-primary me-2 fw-bold">#${index + 1}</span> ${window.DICCIONARIO.lbl_obj_reto || 'Objetivo de Reto'}</span>
                    <span class="badge-peso rounded-pill shadow-sm">🎯 ${window.DICCIONARIO.lbl_peso_total || 'Valor:'} ${obj.peso_porcentual}%</span>
                </div>
                
                <div class="p-4 bg-white border-bottom">
                    <p class="mb-3 fs-6 fw-medium" style="color: var(--geni-navy);">${obj.descripcion}</p>
                    <div class="d-inline-block bg-light px-3 py-2 rounded-3 border">
                        <small class="text-muted text-uppercase fw-bold" style="font-size: 0.75rem;"><i class="bi bi-rulers me-1"></i> ${window.DICCIONARIO.lbl_mide || 'KPI'}</small><br>
                        <span class="fw-bold" style="color: var(--geni-teal);">${obj.kpi_medicion || window.DICCIONARIO.lbl_no_esp || 'No especificado'}</span>
                    </div>
                </div>

                <div class="p-4 row bg-light align-items-center m-0">
                    <div class="col-md-8 pe-md-4 mb-3 mb-md-0">
                        <label class="small fw-bold text-secondary mb-2 text-uppercase"><i class="bi bi-chat-text-fill me-1 text-primary"></i> ${window.DICCIONARIO.lbl_res_just || 'Justificación / Logros'}</label>
                        <textarea class="form-control textarea-custom p-3 shadow-sm" id="ui_comentario_${obj.id_objetivo}" rows="3" placeholder="${window.DICCIONARIO.ph_just || 'Anota aquí tu comentario'}">${comentarioActual}</textarea>
                    </div>
                    
                    <div class="col-md-4 d-flex flex-column justify-content-center align-items-center border-start-md ps-md-4 pe-md-3">
                        <label class="small fw-bold text-secondary mb-2 text-uppercase text-center"><i class="bi bi-123 me-1 text-success"></i> ${window.DICCIONARIO.lbl_calif || 'Calificación'}</label>
                        
                        <div class="mb-2 w-100 d-flex justify-content-center">
                            <select class="form-select form-select-sm rounded-3 shadow-sm fw-bold select-calificador" style="max-width: 200px; border: 2px solid #edf2f7; color: var(--geni-navy); padding: 8px;" id="${inputId}" data-peso="${obj.peso_porcentual}">
                                <option value="" disabled ${letraGuardada === '' ? 'selected' : ''}>${window.DICCIONARIO.opt_elegir || '- Elegir -'}</option>
                                <option value="D" ${letraGuardada == "D" ? 'selected' : ''}>${window.DICCIONARIO.opt_d || 'D (0%)'}</option>
                                <option value="C" ${letraGuardada == "C" ? 'selected' : ''}>${window.DICCIONARIO.opt_c || 'C (80%)'}</option>
                                <option value="B" ${letraGuardada == "B" ? 'selected' : ''}>${window.DICCIONARIO.opt_b || 'B (100%)'}</option>
                                <option value="A" ${letraGuardada == "A" ? 'selected' : ''}>${window.DICCIONARIO.opt_a || 'A (110%)'}</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>`;
    });

    document.querySelectorAll('.select-calificador').forEach(select => {
        actualizarMatematicaEnTiempoReal(select.id, select.getAttribute('data-peso'));
        
        select.addEventListener('change', (e) => {
            actualizarMatematicaEnTiempoReal(e.target.id, e.target.getAttribute('data-peso'));
        });
    });
}

function actualizarMatematicaEnTiempoReal(idInput, pesoObjetivo) {
    const inputDOM = document.getElementById(idInput);
    if(!inputDOM) return;
    
    const inputLogro = inputDOM.value; 
    const textoPuntos = document.getElementById(`puntos_calc_${idInput}`);
    if (!textoPuntos) return;

    if (inputLogro === "") {
        textoPuntos.innerHTML = `<span class="text-muted small">${window.DICCIONARIO.msg_sel_calif || 'Selecciona'}</span>`;
        return;
    }

    let porcentajeEquivalente = 0;
    if (inputLogro === "A") porcentajeEquivalente = 110; 
    else if (inputLogro === "B") porcentajeEquivalente = 100; 
    else if (inputLogro === "C") porcentajeEquivalente = 80; 
    else if (inputLogro === "D") porcentajeEquivalente = 0;  

    const puntosAportados = (porcentajeEquivalente / 100) * parseFloat(pesoObjetivo);
    textoPuntos.innerHTML = `<span class="text-success fw-bold small"><i class="bi bi-calculator me-1"></i> ${window.DICCIONARIO.lbl_aporta || 'Suma:'} ${puntosAportados.toFixed(1)} pts</span>`;
}

async function guardarYContinuar() {
    if (!datosExpediente.objetivos || datosExpediente.objetivos.length === 0) {
         const exito = await guardarCalificacionEnBD('total_reto', 0);
         if(exito) { window.location.href = `formato2.html?emp=${empleadoID}`; } 
         return;
    }

    let sumaResultados = 0;
    let faltaLlenar = false;
    let faltaJustificacion = false;

    for (const obj of datosExpediente.objetivos) { 
        const peso = parseFloat(obj.peso_porcentual) || 0;
        const inputDOM = document.getElementById(`ui_logro_${obj.id_objetivo}`);
        const inputLogro = inputDOM.value; 
        const comentarioDOM = document.getElementById(`ui_comentario_${obj.id_objetivo}`);
        const comentarioTexto = comentarioDOM.value.trim();
        
        if(inputLogro === "") { 
            faltaLlenar = true; 
            inputDOM.style.borderColor = "red"; 
        } else { 
            inputDOM.style.borderColor = "var(--geni-teal)"; 
        }

        if (inputLogro === "D" && comentarioTexto === "") {
            faltaJustificacion = true;
            comentarioDOM.style.borderColor = "red";
        } else {
            comentarioDOM.style.borderColor = "#edf2f7"; 
        }

        let porcentajeEquivalente = 0;
        if (inputLogro === "A") porcentajeEquivalente = 110; 
        else if (inputLogro === "B") porcentajeEquivalente = 100; 
        else if (inputLogro === "C") porcentajeEquivalente = 80; 
        else if (inputLogro === "D") porcentajeEquivalente = 0;   

        sumaResultados += (porcentajeEquivalente / 100) * peso;
        obj.porcentajeCalculado = porcentajeEquivalente;
    }

    if (faltaLlenar) {
        Swal.fire({icon: 'warning', title: window.DICCIONARIO.warn_incomp_tit || 'Incompleto', text: window.DICCIONARIO.warn_incomp_msg || 'Faltan calificaciones.', confirmButtonColor: '#E88C2C'});
        return;
    }

    if (faltaJustificacion) {
        Swal.fire({icon: 'error', title: window.DICCIONARIO.err_just_tit || 'Justificación requerida', text: window.DICCIONARIO.err_just_msg || 'Justifica la calificación D.', confirmButtonColor: '#d32f2f'});
        return;
    }

    const totalRedondeado = Math.round(sumaResultados) || 0; 
    const tokenActual = obtenerToken(); 

    const btnCalcular = document.getElementById('btnGuardar');
    const textoOriginal = btnCalcular.innerHTML;
    btnCalcular.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${window.DICCIONARIO.msg_guardando || 'Guardando...'}`;
    btnCalcular.disabled = true;

    for (const obj of datosExpediente.objetivos) {
        const comentarioTexto = document.getElementById(`ui_comentario_${obj.id_objetivo}`).value.trim();
        try {
            await fetch(`${CONFIG.API_URL}/evaluaciones/objetivos/guardar`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${tokenActual}`
                 },
                body: JSON.stringify({ 
                    id_objetivo: obj.id_objetivo, 
                    logro_porcentual: obj.porcentajeCalculado, 
                    comentarios: comentarioTexto
                })
            });
        } catch (e) { console.error("Error guardando objetivo individual", e); }
    }

    const guardadoExitoso = await guardarCalificacionEnBD('total_reto', totalRedondeado);

    if (guardadoExitoso) {
        window.location.href = `formato2.html?emp=${empleadoID}`;
    } else {
        Swal.fire({icon: 'error', title: 'Error de Red', text: window.DICCIONARIO.err_red || 'Hubo un problema de conexión.'});
        btnCalcular.innerHTML = textoOriginal;
        btnCalcular.disabled = false;
    }
}

async function guardarCalificacionEnBD(columna, valor) {
    if (!empleadoID) return false;
    
    const usuarioSesion = validarSeguridad();
    if (!usuarioSesion) return false;

    const tokenBD = obtenerToken(); 
    
    try {
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/guardar`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${tokenBD}` 
            },
            body: JSON.stringify({ 
                numero_empleado: empleadoID, 
                num_jefe: usuarioSesion.numero_empleado, 
                columna_a_actualizar: columna, 
                calificacion: valor 
            })
        });
        return res.ok;
    } catch (error) { return false; }
}