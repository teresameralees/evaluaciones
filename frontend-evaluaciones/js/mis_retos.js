/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let periodoCerrado = false;
let listaObjetivos = []; 
let pesoAcumulado = 0;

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
    if (spanAnio) spanAnio.textContent = new Date().getFullYear();

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    
    const btnAgReto = document.getElementById('btnAgregarReto');
    if(btnAgReto) btnAgReto.addEventListener('click', agregarObjetivoTemporal);
    
    const btnGuardarFin = document.getElementById('btnGuardarFinal');
    if(btnGuardarFin) btnGuardarFin.addEventListener('click', guardarMisRetos);

    document.getElementById('listaObjetivosVisual').addEventListener('click', (e) => {
        const btnEditar = e.target.closest('.btn-editar-reto');
        const btnEliminar = e.target.closest('.btn-eliminar-reto');
        
        if (btnEditar) editarObjetivo(btnEditar.getAttribute('data-index'));
        if (btnEliminar) eliminarObjetivo(btnEliminar.getAttribute('data-index'), false);
    });

    actualizarPlaceholders();
    await verificarBloqueoRH();
    await cargarMisRetosPrevios(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    actualizarPlaceholders();
    actualizarBarra();
    renderizarListaFunciones(); 
    renderizarListaObjetivos();
    verificarBloqueoRH();
});

function actualizarPlaceholders() {
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    const descInput = document.getElementById('descripcion');
    const kpiInput = document.getElementById('kpi_medicion');
    const pesoInput = document.getElementById('peso_porcentual');

    if (descInput) descInput.placeholder = window.DICCIONARIO.ph_desc || "E.g. Reduce defects...";
    if (kpiInput) kpiInput.placeholder = window.DICCIONARIO.ph_kpi || "E.g. KPI result...";
    if (pesoInput) pesoInput.placeholder = window.DICCIONARIO.ph_peso || "0-100";
}

/** ==========================================
 * LÓGICA DE NEGOCIO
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
                titulo.textContent = window.DICCIONARIO.rh_cerrado_tit || 'Bloqueado';
                mensaje.textContent = window.DICCIONARIO.rh_cerrado_msg || 'El periodo está cerrado.';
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
                    titulo.textContent = window.DICCIONARIO.rh_fin_tit || 'Finalizado';
                    mensaje.textContent = window.DICCIONARIO.rh_fin_msg || 'La fecha límite expiró.';
                    icono.innerHTML = '<i class="bi bi-calendar-x"></i>';
                } else {
                    alerta.style.backgroundColor = "#e6f6f5"; alerta.style.color = "#0C8382"; alerta.style.borderLeft = "6px solid #0C8382";
                    titulo.textContent = window.DICCIONARIO.rh_abierto_tit || 'Planeación Abierta';
                    mensaje.textContent = `${window.DICCIONARIO.rh_abierto_msg || 'Tienes hasta'} ${fStr} ${window.DICCIONARIO.rh_abierto_msg_2 || 'para asignar metas.'}`;
                    icono.innerHTML = '<i class="bi bi-info-circle-fill"></i>';
                }
            }

            if (cerrarPantalla) {
                periodoCerrado = true;
                const desc = document.getElementById('descripcion');
                if(desc) desc.disabled = true;
                const btnGuardar = document.getElementById('btnGuardarFinal');
                if (btnGuardar) btnGuardar.style.display = 'none';
                const btnAdd = document.getElementById('btnAgregarReto');
                if (btnAdd) btnAdd.style.display = 'none';
                
                const estiloCandado = document.createElement('style');
                estiloCandado.innerHTML = '.list-group-item button { display: none !important; }';
                document.head.appendChild(estiloCandado);
                renderizarListaObjetivos(); 
            }
        }
    } catch(e) { console.error("Error al verificar bloqueo", e); }
}

async function cargarMisRetosPrevios(numEmpleado) {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const data = await res.json();
            if (data.objetivos && data.objetivos.length > 0) {
                listaObjetivos = data.objetivos.map(o => ({
                    categoria: "De Reto",
                    descripcion: o.descripcion,
                    kpi: o.kpi_medicion,
                    peso: o.peso_porcentual
                }));
                recalcularPesoTotal();
            }
        }
    } catch (error) { console.error("Error al cargar retos", error); }
}

function recalcularPesoTotal() {
    pesoAcumulado = listaObjetivos.reduce((sum, obj) => sum + parseInt(obj.peso), 0);
    actualizarBarra();
    renderizarListaObjetivos();
}

function agregarObjetivoTemporal() {
    if(periodoCerrado) return;
    const descripcion = document.getElementById('descripcion').value.trim();
    const kpi = document.getElementById('kpi_medicion').value.trim();
    const peso = parseInt(document.getElementById('peso_porcentual').value);

    if(!descripcion || !kpi || isNaN(peso)) {
        Swal.fire({ icon: 'warning', title: window.DICCIONARIO.warn_datos_tit || 'Atención', text: window.DICCIONARIO.warn_datos_msg || 'Completa los campos.', confirmButtonColor: '#0284c7' }); 
        return;
    }
    if (listaObjetivos.length >= 4) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.warn_limite_tit || 'Límite', text: window.DICCIONARIO.warn_limite_msg || 'Máximo 4 retos.', confirmButtonColor: '#1F474E' }); 
        return;
    }
    if (pesoAcumulado + peso > 100) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.warn_peso_tit || 'Exceso', text: `${window.DICCIONARIO.warn_peso_msg_1 || 'Te queda'} ${100 - pesoAcumulado}% ${window.DICCIONARIO.warn_peso_msg_2 || 'disponible.'}`, confirmButtonColor: '#E88C2C' }); 
        return;
    }

    listaObjetivos.push({ categoria: "De Reto", descripcion, kpi, peso });
    recalcularPesoTotal();
    
    document.getElementById('formularioObjetivo').reset();
    document.getElementById('descripcion').focus();
}

function eliminarObjetivo(index) {
    if(periodoCerrado) return;
    Swal.fire({
        title: window.DICCIONARIO.tit_eliminar || '¿Eliminar?',
        text: window.DICCIONARIO.desc_eliminar || 'No podrás revertir esto.',
        icon: 'warning', showCancelButton: true, confirmButtonColor: '#dc3545',
        confirmButtonText: window.DICCIONARIO.btn_si_eliminar || 'Sí',
        cancelButtonText: window.DICCIONARIO.btn_cancelar || 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            pesoAcumulado -= listaObjetivos[index].peso;
            listaObjetivos.splice(index, 1);
            actualizarBarra();
            renderizarListaObjetivos();
        }
    });
}

function actualizarBarra() {
    const barra = document.getElementById('barraPeso');
    const txtMate = document.getElementById('textoMatematico');
    if (!barra || !txtMate) return;
    
    barra.style.width = pesoAcumulado + '%';
    barra.textContent = pesoAcumulado > 0 ? pesoAcumulado + '%' : '';
    
    if (pesoAcumulado === 100) {
        barra.classList.replace('btn-accent-blue', 'bg-success');
        txtMate.innerHTML = `<i class="bi bi-check-circle-fill"></i> ${window.DICCIONARIO.ui_suma_perfecta || '¡Suma perfecta!'}`;
        txtMate.className = 'small fw-bold text-success';
    } else {
        barra.classList.replace('bg-success', 'btn-accent-blue');
        if (pesoAcumulado === 0) {
            txtMate.innerHTML = window.DICCIONARIO.ui_falta_asignar || 'Falta 100% por asignar';
        } else {
            txtMate.innerHTML = `${window.DICCIONARIO.ui_te_falta || 'Te falta'} <strong>${100 - pesoAcumulado}%</strong> ${window.DICCIONARIO.ui_por_asignar || 'por asignar'}`;
        }
        txtMate.className = 'small fw-bold text-danger';
    }
}

function renderizarListaObjetivos() {
    const ul = document.getElementById('listaObjetivosVisual');
    if (!ul) return;
    ul.innerHTML = '';
    
    if(listaObjetivos.length === 0) {
        ul.innerHTML = `
            <div class="empty-state m-3 text-center py-4">
                <i class="bi bi-inbox-fill text-muted opacity-50 fs-1 d-block mb-2"></i>
                <h6 class="fw-bold text-dark mb-1">${window.DICCIONARIO.caja_vacia_tit || 'Sin objetivos'}</h6>
                <span class="small text-muted">${window.DICCIONARIO.caja_vacia_desc || 'Agrega objetivos.'}</span>
            </div>`;
        return;
    }

    listaObjetivos.forEach((obj, index) => {
        const botonesHtml = periodoCerrado ? '' : `
            <div class="d-flex flex-column gap-2 ms-2">
                <button class="btn btn-sm btn-light text-primary border shadow-sm rounded-circle btn-editar-reto" data-index="${index}" style="width:32px; height:32px;" title="Editar"><i class="bi bi-pencil-fill"></i></button>
                <button class="btn btn-sm btn-light text-danger border shadow-sm rounded-circle btn-eliminar-reto" data-index="${index}" style="width:32px; height:32px;" title="Eliminar"><i class="bi bi-trash-fill"></i></button>
            </div>
        `;

        ul.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center py-3 px-4 border-bottom">
                <div class="pe-3">
                    <span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill mb-2 px-2 py-1">${window.DICCIONARIO.lbl_vale || 'Vale'} ${obj.peso}%</span><br>
                    <span style="color: var(--geni-navy); font-weight: 600; font-size:0.95rem;">${obj.descripcion}</span>
                    <br><small class="text-muted" style="font-size: 0.8rem;"><i class="bi bi-rulers text-secondary"></i> KPI: ${obj.kpi}</small>
                </div>
                ${botonesHtml}
            </li>
        `;
    });
}

async function guardarMisRetos() {
    if (pesoAcumulado !== 100) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_mate_tit || 'Error', text: window.DICCIONARIO.err_mate_msg || 'La suma debe ser 100%.', confirmButtonColor: '#E88C2C' }); 
        return;
    }

    const usuarioSesion = validarSeguridad(); 
    if(!usuarioSesion) return;

    const paqueteFinal = { 
        num_empleados: [usuarioSesion.numero_empleado], 
        num_jefe: usuarioSesion.numero_empleado, 
        objetivos: listaObjetivos, 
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
                confirmButtonColor: '#0284c7', timer: 2500, showConfirmButton: false
            }).then(() => window.location.replace("dashboard_colaborador.html"));
        } else {
            const resultado = await respuesta.json();
            Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_tit || 'Error', text: `Error: ${resultado.mensaje}`, confirmButtonColor: '#1F474E' });
            btnGuardar.innerHTML = textoOriginal; btnGuardar.disabled = false;
        }
    } catch (error) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_red_tit || 'Error', text: window.DICCIONARIO.err_red_msg || 'Error de conexión', confirmButtonColor: '#1F474E' });
        btnGuardar.innerHTML = textoOriginal; btnGuardar.disabled = false;
    }
}