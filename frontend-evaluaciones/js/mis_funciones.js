/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let periodoCerrado = false;
let listaFunciones = []; 

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", async function() {
    const usuario = validarSeguridad(); 
    if (!usuario) return; 
    
    construirMenuDinamico();

    const spanNombre = document.getElementById('nav_nombre_colaborador');
    if (spanNombre) {
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-1 opacity-75"></i> ${usuario.nombre.split(' ')[0]}`;
    }

    const spanAnio = document.getElementById('anio_actual');
    if(spanAnio) spanAnio.textContent = new Date().getFullYear();

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    
    const btnAgFuncion = document.getElementById('btnAgregarFuncion');
    if(btnAgFuncion) btnAgFuncion.addEventListener('click', agregarFuncionTemporal);
    
    const btnGuardarFin = document.getElementById('btnGuardarFinal');
    if(btnGuardarFin) btnGuardarFin.addEventListener('click', guardarMisFunciones);

    document.getElementById('listaFuncionesVisual').addEventListener('click', (e) => {
        const btnEditar = e.target.closest('.btn-editar-func');
        const btnEliminar = e.target.closest('.btn-eliminar-func');
        
        if (btnEditar) editarFuncion(btnEditar.getAttribute('data-index'));
        if (btnEliminar) eliminarFuncion(btnEliminar.getAttribute('data-index'), false);
    });

    await verificarBloqueoRH();
    await cargarMisFuncionesPrevias(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    actualizarPlaceholders();
    renderizarListaFunciones();
    verificarBloqueoRH();
});

/** ==========================================
 * FUNCIONES AUXILIARES
 * ========================================== */
function actualizarPlaceholders() {
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    const descInput = document.getElementById('descripcion');
    if (descInput) {
        descInput.placeholder = lang === 'en' 
            ? "E.g. Process daily production reports in the ERP..." 
            : "Ej. Procesar los reportes diarios de producción en el ERP...";
    }
}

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

            banner.classList.remove('d-none');
            let cerrarPantalla = false;

            if (config.planeacion_bloqueada) {
                cerrarPantalla = true;
                alerta.style.backgroundColor = "#ffebeb"; alerta.style.color = "#af233a"; alerta.style.borderLeft = "6px solid #af233a";
                titulo.textContent = window.DICCIONARIO.rh_cerrado_tit || 'Sistema Cerrado';
                mensaje.textContent = window.DICCIONARIO.rh_cerrado_msg || 'El periodo está bloqueado.';
                icono.innerHTML = '<i class="bi bi-lock-fill"></i>';
            } else if (config.fecha_cierre) {
                const hoy = new Date();
                const fechaLimpia = config.fecha_cierre.split('T')[0];
                const fechaCierre = new Date(fechaLimpia + 'T23:59:59');
                const diffTime = fechaCierre - hoy;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                const lang = localStorage.getItem('idiomaGeNI') || 'es';
                const locales = lang === 'en' ? 'en-US' : 'es-MX';
                const fStr = new Date(fechaLimpia + 'T12:00:00').toLocaleDateString(locales, {day:'numeric', month:'long'});

                if (diffDays < 0) {
                    cerrarPantalla = true;
                    alerta.style.backgroundColor = "#f8f9fa"; alerta.style.color = "#6c757d"; alerta.style.borderLeft = "6px solid #6c757d";
                    titulo.textContent = window.DICCIONARIO.rh_fin_tit || 'Periodo Finalizado';
                    mensaje.textContent = window.DICCIONARIO.rh_fin_msg || 'La fecha límite expiró.';
                    icono.innerHTML = '<i class="bi bi-calendar-x"></i>';
                } else {
                    alerta.style.backgroundColor = "#e6f6f5"; alerta.style.color = "#0C8382"; alerta.style.borderLeft = "6px solid #0C8382";
                    titulo.textContent = window.DICCIONARIO.rh_abierto_tit || 'Planeación Abierta';
                    mensaje.textContent = `${window.DICCIONARIO.rh_abierto_msg || 'Tienes hasta'} ${fStr} ${window.DICCIONARIO.rh_abierto_msg_2 || 'para asignar funciones.'}`;
                    icono.innerHTML = '<i class="bi bi-info-circle-fill"></i>';
                }
            } else {
                alerta.style.backgroundColor = "#f0f4f8"; alerta.style.color = "#1F474E"; alerta.style.borderLeft = "6px solid #1F474E";
                titulo.textContent = window.DICCIONARIO.rh_act_tit || 'Planeación Activa';
                mensaje.textContent = window.DICCIONARIO.rh_act_msg || 'Sin fecha de cierre.';
                icono.innerHTML = '<i class="bi bi-check-all"></i>';
            }

            if (cerrarPantalla) {
                periodoCerrado = true;
                const desc = document.getElementById('descripcion');
                if(desc) desc.disabled = true;
                const btnGuardar = document.getElementById('btnGuardarFinal');
                if (btnGuardar) btnGuardar.style.display = 'none';
                const btnAdd = document.getElementById('btnAgregarFuncion');
                if (btnAdd) btnAdd.style.display = 'none';
                
                const estiloCandado = document.createElement('style');
                estiloCandado.innerHTML = '.list-group-item button { display: none !important; }';
                document.head.appendChild(estiloCandado);
                renderizarListaFunciones(); 
            }
        }
    } catch(e) { console.error("Error al verificar bloqueo", e); }
}

async function cargarMisFuncionesPrevias(numEmpleado) {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const data = await res.json();
            if (data.funciones && data.funciones.length > 0) {
                listaFunciones = data.funciones.map(f => ({
                    categoria: "Funcional",
                    descripcion: f.descripcion_funcion,
                    kpi: "Operativo",
                    peso: 0,
                    id_funcion: f.id_funcion 
                }));
                renderizarListaFunciones();
            }
        }
    } catch (error) {
        console.error("Error al cargar funciones previas", error);
    }
}

function agregarFuncionTemporal() {
    const descripcion = document.getElementById('descripcion').value.trim();
    if(!descripcion) {
        Swal.fire({ icon: 'warning', title: window.DICCIONARIO.warn_vacio_tit || 'Atención', text: window.DICCIONARIO.warn_vacio_msg || 'Escribe una función', confirmButtonColor: '#16a34a' }); 
        return;
    }
    listaFunciones.push({ categoria: "Funcional", descripcion: descripcion, kpi: "Operativo", peso: 0 });
    renderizarListaFunciones();
    document.getElementById('formularioObjetivo').reset();
    document.getElementById('descripcion').focus();
}

function editarFuncion(index) {
    const obj = listaFunciones[index];
    document.getElementById('descripcion').value = obj.descripcion;
    listaFunciones.splice(index, 1);
    renderizarListaFunciones();
}

function eliminarFuncion(index, esEdicion = false) {
    if(periodoCerrado) return;
    if (esEdicion) {
        listaFunciones.splice(index, 1);
        renderizarListaFunciones();
        return;
    }
    Swal.fire({
        title: window.DICCIONARIO.tit_eliminar || '¿Eliminar?',
        text: window.DICCIONARIO.desc_eliminar || 'Esta acción no se puede deshacer.',
        icon: 'warning', showCancelButton: true, confirmButtonColor: '#dc3545', cancelButtonColor: '#6c757d',
        confirmButtonText: window.DICCIONARIO.btn_si_eliminar || 'Sí, eliminar',
        cancelButtonText: window.DICCIONARIO.btn_cancelar || 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            listaFunciones.splice(index, 1);
            renderizarListaFunciones();
        }
    });
}

function renderizarListaFunciones() {
    const ul = document.getElementById('listaFuncionesVisual');
    const contador = document.getElementById('contadorFunciones');
    if (contador) contador.innerText = `${listaFunciones.length} ${window.DICCIONARIO.bdg_agregadas || 'agregadas'}`;
    ul.innerHTML = '';
    
    if(listaFunciones.length === 0) {
        ul.innerHTML = `
            <div class="empty-state m-3 text-center py-4">
                <i class="bi bi-inbox-fill text-muted opacity-50 fs-1 d-block mb-2"></i>
                <h6 class="fw-bold text-dark mb-1">${window.DICCIONARIO.caja_vacia_tit || 'Sin funciones'}</h6>
                <span class="small text-muted">${window.DICCIONARIO.caja_vacia_desc || 'Agrega funciones para empezar.'}</span>
            </div>`;
        return;
    }

    listaFunciones.forEach((obj, index) => {
        const botonesHtml = periodoCerrado ? '' : `
            <div class="d-flex flex-column gap-2 ms-2">
                <button class="btn btn-sm btn-light text-success border shadow-sm rounded-circle btn-editar-func" data-index="${index}" style="width:32px; height:32px;" title="Editar"><i class="bi bi-pencil-fill"></i></button>
                <button class="btn btn-sm btn-light text-danger border shadow-sm rounded-circle btn-eliminar-func" data-index="${index}" style="width:32px; height:32px;" title="Eliminar"><i class="bi bi-trash-fill"></i></button>
            </div>
        `;

        ul.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center py-3 px-4 border-bottom">
                <div class="pe-3">
                    <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill mb-2 px-2 py-1">${window.DICCIONARIO.lbl_funcion_num || 'Función'} ${index + 1}</span><br>
                    <span style="color: var(--geni-navy); font-weight: 600; font-size:0.95rem;">${obj.descripcion}</span>
                </div>
                ${botonesHtml}
            </li>
        `;
    });
}

async function guardarMisFunciones() {
    if (listaFunciones.length === 0) {
        Swal.fire({ icon: 'warning', title: window.DICCIONARIO.warn_caja_tit || 'Atención', text: window.DICCIONARIO.warn_caja_msg || 'Agrega al menos una función.', confirmButtonColor: '#E88C2C' }); 
        return;
    }

    const usuarioSesion = validarSeguridad(); 
    if(!usuarioSesion) return;

    const paqueteFinal = { 
        num_empleados: [usuarioSesion.numero_empleado], 
        num_jefe: usuarioSesion.numero_empleado, 
        objetivos: listaFunciones, 
        plan_desarrollo: [] 
    };
    
    const btnGuardar = document.getElementById('btnGuardarFinal');
    const token = obtenerToken(); 
    const textoOriginal = btnGuardar.innerHTML;
    
    btnGuardar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${window.DICCIONARIO.msg_guardando || 'Guardando...'}`;
    btnGuardar.disabled = true;

    try {
        const respuesta = await fetch(`${CONFIG.API_URL}/evaluaciones/planeacion/guardar`, {
            method: 'POST', 
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${token}` 
            }, 
            body: JSON.stringify(paqueteFinal)
        });

        if (respuesta.ok) {
            Swal.fire({
                icon: 'success', title: window.DICCIONARIO.exito_tit || 'Éxito', text: window.DICCIONARIO.exito_msg || 'Guardado correctamente.',
                confirmButtonColor: '#16a34a', timer: 2500, showConfirmButton: false
            }).then(() => window.location.replace("dashboard_colaborador.html"));
        } else {
            const resultado = await respuesta.json();
            Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_tit || 'Error', text: `Error: ${resultado.mensaje}`, confirmButtonColor: '#1F474E' });
            btnGuardar.innerHTML = textoOriginal; btnGuardar.disabled = false;
        }
    } catch (error) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_red_tit || 'Error de red', text: window.DICCIONARIO.err_red_msg || 'Conexión fallida.', confirmButtonColor: '#1F474E' });
        btnGuardar.innerHTML = textoOriginal; btnGuardar.disabled = false;
    }
}