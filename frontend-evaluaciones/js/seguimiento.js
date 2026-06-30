const listasCompetencias = {
    es: [
        "I. Confianza en sí mismo", "II. Flexibilidad y Adaptación al cambio", "III. Orientación a resultados",
        "IV. Comunicación e interpersonal", "V. Trabajo en Equipo y colaboración", "VI. Gestión de trabajo / Planeación", "VII. Pensamiento Analítico"
    ],
    en: [
        "I. Self-confidence", "II. Flexibility and Adaptability to change", "III. Result orientation",
        "IV. Communication and interpersonal skills", "V. Teamwork and collaboration", "VI. Work management / Planning", "VII. Analytical Thinking"
    ]
};

let idiomaActual = localStorage.getItem('geni_idioma') || 'es';
const urlParams = new URLSearchParams(window.location.search);
const empleadoID = urlParams.get('emp');
let nombreEmpleadoActual = "Colaborador";

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;

    construirMenuDinamico();
    
    const spanNombre = document.getElementById('nombre_jefe');
    if (spanNombre) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Líder';
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-1 opacity-75"></i> ${primerNombre}`;
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    const btnAgendar = document.getElementById('btnAgendarReunion');
    if(btnAgendar) btnAgendar.addEventListener('click', generarMensajeInvitacion);
    const btnGuardar = document.getElementById('btnGuardarSeguimiento');
    if(btnGuardar) btnGuardar.addEventListener('click', guardarSeguimiento);

    if (!empleadoID) {
        Swal.fire({
            icon: 'error', 
            title: window.DICCIONARIO.err_faltan_datos_tit || 'Error', 
            text: window.DICCIONARIO.err_faltan_datos_msg || 'ID no encontrado', 
            confirmButtonColor: '#1F474E'
        }).then(() => window.location.replace('lista_seguimiento.html'));
        return;
    }

    document.getElementById('numEmpleadoBadge').textContent = `ID: ${empleadoID}`;
    
    actualizarPlaceholders();
    cargarExpedienteEmpleado(empleadoID);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    actualizarPlaceholders();
    cargarExpedienteEmpleado(empleadoID);
});

function actualizarPlaceholders() {
    const cRetos = document.getElementById('comentario_retos');
    const cFunc = document.getElementById('comentario_funcionales');
    const cComp = document.getElementById('comentario_competencias');
    const cNotas = document.getElementById('notasPrivadas');

    if (cRetos) cRetos.placeholder = window.DICCIONARIO.ph_retos || 'Comentarios sobre los retos...';
    if (cFunc) cFunc.placeholder = window.DICCIONARIO.ph_func || 'Comentarios sobre funciones...';
    if (cComp) cComp.placeholder = window.DICCIONARIO.ph_comp || 'Comentarios sobre competencias...';
    if (cNotas) cNotas.placeholder = window.DICCIONARIO.ph_notas || 'Notas privadas...';
}

/** ==========================================
 * LÓGICA DE NEGOCIO
 * ========================================== */
async function generarMensajeInvitacion() {
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    const { value: fechaPropuesta } = await Swal.fire({
        title: window.DICCIONARIO.reunion_tit || 'Agendar Reunión',
        html: `
            <p class="text-muted small mb-3">${window.DICCIONARIO.reunion_desc || 'Programar feedback para'} <strong>${nombreEmpleadoActual}</strong>.</p>
            <input type="datetime-local" id="fechaReunion" class="form-control shadow-sm border-0 bg-light p-3">
        `,
        confirmButtonColor: '#0C8382', 
        confirmButtonText: window.DICCIONARIO.reunion_btn || 'Enviar',
        showCancelButton: true,
        cancelButtonText: window.DICCIONARIO.reunion_cancel || 'Cancelar',
        preConfirm: () => {
            const fecha = document.getElementById('fechaReunion').value;
            if (!fecha) Swal.showValidationMessage(window.DICCIONARIO.reunion_val || 'Selecciona una fecha');
            return fecha;
        }
    });

    if (!fechaPropuesta) return;

    const fechaObj = new Date(fechaPropuesta);
    const fechaElegante = fechaObj.toLocaleDateString(lang === 'en' ? 'en-US' : 'es-MX', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' 
    });

    const asunto = encodeURIComponent(`${window.DICCIONARIO.email_asunto || 'Reunión de Feedback: '}${nombreEmpleadoActual}`);
    const cuerpo = encodeURIComponent(`${window.DICCIONARIO.email_cuerpo_1 || 'Hola '}${nombreEmpleadoActual}${window.DICCIONARIO.email_cuerpo_2 || ', tendremos nuestra revisión el '}${fechaElegante}${window.DICCIONARIO.email_cuerpo_3 || '.'}`);
    
    window.location.href = `mailto:?subject=${asunto}&body=${cuerpo}`;
    Swal.fire({ icon: 'success', title: window.DICCIONARIO.reunion_exito || 'Listo', showConfirmButton: false, timer: 2000 });
}

async function cargarExpedienteEmpleado(numEmpleado) {
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.status === 403) {
            Swal.fire({ icon: 'error', title: 'Acceso Denegado', text: 'Sin permisos.' });
            return; 
        }

        const datos = await res.json();
        nombreEmpleadoActual = datos.empleado.nombre_completo;
        
        document.getElementById('ui_nombre_header').textContent = nombreEmpleadoActual;
        document.getElementById('ui_nombre_card').textContent = nombreEmpleadoActual;

        const objetivosArr = datos.objetivos || [];
        const funcionesArr = datos.funciones || [];

        const divRetos = document.getElementById('lista_retos');
        divRetos.innerHTML = '';
        if (objetivosArr.length === 0) {
            divRetos.innerHTML = `<p class="text-muted small fst-italic">${window.DICCIONARIO.msg_sin_retos}</p>`;
        } else {
            objetivosArr.forEach(obj => {
                divRetos.innerHTML += `
                    <div class="obj-item border-blue p-3 shadow-sm mb-3">
                        <div class="d-flex justify-content-between align-items-start gap-3 mb-2">
                            <span class="badge bg-light text-primary border px-2 py-2 text-wrap text-start lh-base" style="font-size: 0.8rem; max-width: 85%;">
                                <i class="bi bi-rulers text-secondary me-1"></i>${obj.kpi_medicion || window.DICCIONARIO.lbl_kpi}
                            </span>
                            <span class="small fw-bold text-primary flex-shrink-0 mt-1">${obj.peso_porcentual}%</span>
                        </div>
                        <p class="mb-0 fw-medium mt-1" style="color: var(--geni-navy); font-size: 0.95rem;">${obj.descripcion}</p>
                    </div>
                `;
            });
        }

        const divFunciones = document.getElementById('lista_funciones');
        divFunciones.innerHTML = '';
        if (funcionesArr.length === 0) {
            divFunciones.innerHTML = `<p class="text-muted small fst-italic">${window.DICCIONARIO.msg_sin_func}</p>`;
        } else {
            funcionesArr.forEach((func, index) => {
                divFunciones.innerHTML += `
                    <div class="obj-item border-green p-3 shadow-sm mb-3">
                        <span class="badge bg-light text-success border px-2 py-1 mb-2">${window.DICCIONARIO.lbl_func_num}${index + 1}</span>
                        <p class="mb-0 fw-medium" style="color: var(--geni-navy); font-size: 0.95rem;">${func.descripcion_funcion}</p>
                    </div>
                `;
            });
        }

        const divCompetencias = document.getElementById('lista_competencias');
        const listaEstaticaCompetencias = listasCompetencias[idiomaActual];
        
        divCompetencias.innerHTML = '';
        listaEstaticaCompetencias.forEach((comp, index) => {
            const isLast = index === listaEstaticaCompetencias.length - 1;
            divCompetencias.innerHTML += `
                <div class="d-flex align-items-center ${!isLast ? 'border-bottom mb-2 pb-2' : ''}">
                    <i class="bi bi-check2-circle text-info me-2 fs-5"></i>
                    <span style="color: var(--geni-navy); font-size: 0.9rem; font-weight: 500;">${comp}</span>
                </div>
            `;
        });

        if (datos.evaluacion) {
            document.getElementById('comentario_retos').value = datos.evaluacion.comentario_retos || '';
            document.getElementById('comentario_funcionales').value = datos.evaluacion.comentario_funcionales || '';
            document.getElementById('comentario_competencias').value = datos.evaluacion.comentario_competencias || '';
            document.getElementById('notasPrivadas').value = datos.evaluacion.notas_privadas || datos.evaluacion.notasPrivadas || '';
        }
    } catch (error) { console.error(error); }
}

function renderizarRetos(objetivosArr) {
    const div = document.getElementById('lista_retos');
    div.innerHTML = objetivosArr.length === 0 ? `<p class="text-muted small fst-italic">${window.DICCIONARIO.msg_sin_retos || 'Sin retos'}</p>` : '';
    objetivosArr.forEach(obj => {
        div.innerHTML += `
            <div class="obj-item border-blue p-3 shadow-sm mb-3">
                <div class="d-flex justify-content-between align-items-start gap-3 mb-2">
                    <span class="badge bg-light text-primary border px-2 py-2 text-start" style="font-size: 0.8rem;">
                        <i class="bi bi-rulers text-secondary me-1"></i>${obj.kpi_medicion || 'KPI'}
                    </span>
                    <span class="small fw-bold text-primary">${obj.peso_porcentual}%</span>
                </div>
                <p class="mb-0 fw-medium" style="color: var(--geni-navy); font-size: 0.95rem;">${obj.descripcion}</p>
            </div>`;
    });
}

function renderizarFunciones(funcionesArr) {
    const div = document.getElementById('lista_funciones');
    div.innerHTML = funcionesArr.length === 0 ? `<p class="text-muted small fst-italic">${window.DICCIONARIO.msg_sin_func || 'Sin funciones'}</p>` : '';
    funcionesArr.forEach((func, index) => {
        div.innerHTML += `
            <div class="obj-item border-green p-3 shadow-sm mb-3">
                <span class="badge bg-light text-success border px-2 py-1 mb-2">#${index + 1}</span>
                <p class="mb-0 fw-medium" style="color: var(--geni-navy); font-size: 0.95rem;">${func.descripcion_funcion}</p>
            </div>`;
    });
}

function renderizarCompetencias(lang) {
    const div = document.getElementById('lista_competencias');
    const items = listasCompetencias[lang] || listasCompetencias['es'];
    div.innerHTML = items.map((comp, i) => `
        <div class="d-flex align-items-center ${i !== items.length -1 ? 'border-bottom mb-2 pb-2' : ''}">
            <i class="bi bi-check2-circle text-info me-2"></i>
            <span style="color: var(--geni-navy); font-size: 0.9rem;">${comp}</span>
        </div>`).join('');
}

async function guardarSeguimiento() {
    const comentario_retos = document.getElementById('comentario_retos').value;
    const comentario_funcionales = document.getElementById('comentario_funcionales').value;
    const comentario_competencias = document.getElementById('comentario_competencias').value;
    const notasPrivadas = document.getElementById('notasPrivadas').value; 
    
    const btnGuardar = document.getElementById('btnGuardarSeguimiento');
    
    if (comentario_retos.trim() === '' && comentario_funcionales.trim() === '' && comentario_competencias.trim() === '') {
        Swal.fire({
            icon: 'warning', title: window.DICCIONARIO.warn_incompleto_tit, text: window.DICCIONARIO.warn_incompleto_msg,
            confirmButtonColor: '#E88C2C'
        });
        return;
    }

    const paqueteSeguimiento = {
        num_empleado: empleadoID,
        comentario_retos: comentario_retos,
        comentario_funcionales: comentario_funcionales,
        comentario_competencias: comentario_competencias,
        notasPrivadas: notasPrivadas
    };

    const token = obtenerToken();

    try {
        const textoOriginal = btnGuardar.innerHTML;
        btnGuardar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${window.DICCIONARIO.msg_guardando}`;
        btnGuardar.disabled = true;
        
        const respuesta = await fetch(`${CONFIG.API_URL}/evaluaciones/guardar-seguimiento`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(paqueteSeguimiento)
        });

        if (respuesta.ok) {
            Swal.fire({
                icon: 'success', title: window.DICCIONARIO.exito_tit, text: window.DICCIONARIO.exito_msg,
                confirmButtonColor: '#0C8382', timer: 2000, showConfirmButton: false
            }).then(() => {
                window.location.replace('lista_seguimiento.html');
            });
        } else {
            const res = await respuesta.json();
            Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_servidor, text: `Error: ${res.mensaje}`, confirmButtonColor: '#1F474E' });
            btnGuardar.innerHTML = textoOriginal;
            btnGuardar.disabled = false;
        }
    } catch (error) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_red_tit, text: window.DICCIONARIO.err_red_msg, confirmButtonColor: '#1F474E' });
        btnGuardar.innerHTML = '<i class="bi bi-save2-fill me-2"></i> ' + window.DICCIONARIO.btn_guardar;
        btnGuardar.disabled = false;
    }
}