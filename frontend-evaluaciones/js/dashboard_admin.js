/** ==========================================
 * INICIALIZACIÓN DE PANTALLA
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    cargarSolicitudesPassword();
    cargarJefes();
    cargarListaPlantas();
    
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    document.getElementById('nav_nombre_admin').innerHTML = `<i class="bi bi-shield-lock-fill me-1 opacity-75"></i> ${usuario.nombre.split(' ')[0]} (Admin)`;
    construirMenuDinamico();

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    document.getElementById('btnLimpiar').addEventListener('click', () => document.getElementById('formCrearUsuario').reset());
    document.getElementById('btnActualizar').addEventListener('click', cargarListaUsuarios);
    
    const btnGuardarCambios = document.getElementById('btnGuardarCambios');
    if (btnGuardarCambios) {
        btnGuardarCambios.addEventListener('click', guardarEdicion);
    }

    const formCrear = document.getElementById('formCrearUsuario');
    if (formCrear) {
        formCrear.addEventListener('submit', guardarNuevoUsuario);
    }

document.addEventListener('click', (e) => {
    const btnEditar = e.target.closest('.btn-editar');
    if (btnEditar) {
        abrirModalEditar(btnEditar.getAttribute('data-user'));
    }

    const btnEliminar = e.target.closest('.btn-eliminar');
    if (btnEliminar) {
        confirmarEliminar(btnEliminar.getAttribute('data-num'));
    }
});

    const inputBuscador = document.getElementById('buscadorJefe');
    if (inputBuscador) {
        inputBuscador.addEventListener('keydown', function(event) {
            if (event.key === "Enter") {
                event.preventDefault();
                return false;
            }
        });
        inputBuscador.addEventListener('input', function() {
            const filtro = this.value.toLowerCase();
            document.querySelectorAll('.jefe-card').forEach(card => {
                const nombre = card.dataset.nombre || "";
                const id = card.dataset.num || "";
                
                if (nombre.includes(filtro) || id.includes(filtro)) {
                    card.classList.remove('d-none'); 
                    card.classList.add('d-flex');    
                } else {
                    card.classList.remove('d-flex');
                    card.classList.add('d-none');   
                }
            });
        });
    }

const tabDirectorio = document.getElementById('lista-tab');
if (tabDirectorio) {
    tabDirectorio.addEventListener('shown.bs.tab', function () {
        cargarListaUsuarios();
    });
}

const tabSolicitudes = document.getElementById('solicitudes-tab');
if (tabSolicitudes) {
    tabSolicitudes.addEventListener('shown.bs.tab', function (event) {
        cargarSolicitudesPassword();
    });
}

const modalPlantas = document.getElementById('modalGestionarPlantas');
if (modalPlantas) {
    modalPlantas.addEventListener('show.bs.modal', function () {
        cargarPlantasModal();
    });
}

});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    cargarSolicitudesPassword();
    if(document.getElementById('tab-lista').classList.contains('show')){
        cargarListaUsuarios();
    }
});


/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */

async function guardarNuevoUsuario(e) {
    e.preventDefault();
    const btnGuardar = document.getElementById('btnGuardar');
    btnGuardar.disabled = true;
    
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    const msjGuardando = lang === 'en' ? 'Saving...' : 'Guardando...';
    btnGuardar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>${msjGuardando}`;

    const data = {
        numero_empleado: document.getElementById('num_empleado').value.trim(),
        nombre_completo: document.getElementById('nombre_completo').value.trim(),
        puesto: document.getElementById('puesto').value.trim(),
        departamento: document.getElementById('departamento').value.trim(),
        jefe_inmediato_id: document.querySelector('input[name="jefeSeleccionado"]:checked')?.value || null,
        es_jefe: document.getElementById('checkLider').checked,
        es_rh: document.getElementById('checkRH').checked,
        es_admin: document.getElementById('checkAdmin').checked
    };

    try {
        const token = obtenerToken(); 
        const res = await fetch(`${CONFIG.API_URL}/admin/usuarios`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(data)
        });

        const result = await res.json();
        if (res.ok) {
            Swal.fire({
                title: window.DICCIONARIO.swal_exito_tit,
                html: `${window.DICCIONARIO.swal_creado_msg1}<br><br>
                       <span class="small text-muted">${window.DICCIONARIO.swal_creado_msg2}</span><br>
                       <b style="font-size: 1.2rem; color: var(--geni-teal);">${result.password_generada}</b>`,
                icon: 'success', confirmButtonColor: '#0C8382'
            });
            document.getElementById('formCrearUsuario').reset();
        } else {
            Swal.fire(window.DICCIONARIO.swal_err_tit, result.error || window.DICCIONARIO.swal_err_msg, 'error');
        }
    } catch (error) {
        Swal.fire(window.DICCIONARIO.swal_err_tit, window.DICCIONARIO.swal_err_red, 'error');
    } finally {
        btnGuardar.disabled = false;
        btnGuardar.innerHTML = `<i class="bi bi-save-fill me-1"></i> ${window.DICCIONARIO.btn_guardar}`;
    }
}

async function cargarListaUsuarios() {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/usuarios`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const usuarios = await res.json();
        const tbody = document.getElementById('tablaUsuariosBody');
        
        if (!Array.isArray(usuarios)) return;

        if (usuarios.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">No hay usuarios registrados.</td></tr>`;
            return;
        }

        let htmlFinal = '';
        const t = window.DICCIONARIO || {};

        usuarios.forEach(u => {
            let badges = '';
            if(u.es_jefe) badges += `<span class="badge bg-primary me-1">${t.bdg_jefe || 'Jefe'}</span>`;
            if(u.es_rh) badges += `<span class="badge bg-success me-1">${t.bdg_rh || 'RH'}</span>`;
            if(u.es_admin) badges += `<span class="badge bg-danger me-1">${t.bdg_admin || 'Admin'}</span>`;
            if(badges === '') badges = `<span class="badge bg-secondary">${t.bdg_colab || 'Colaborador'}</span>`;

            const nombreMostrar = u.nombre_completo || 'Sin nombre';
            const nombreSeguro = nombreMostrar.replace(/'/g, "\\'");
            const userJSON = encodeURIComponent(JSON.stringify(u));
            
            htmlFinal += `
                <tr>
                    <td class="fw-bold text-muted">${u.numero_empleado}</td>
                    <td style="color: var(--geni-navy); font-weight: 500;">${nombreMostrar}</td>
                    <td>${u.puesto || '-'}</td>
                    <td>${badges}</td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-light border text-primary me-1 shadow-sm btn-editar" data-user="${userJSON}" title="Editar">
                            <i class="bi bi-pencil-fill"></i>
                        </button>
                        <button class="btn btn-sm btn-light border text-warning me-1 shadow-sm" onclick="resetearPasswordUsuario('${u.numero_empleado}', '${nombreSeguro}')" title="Resetear Contraseña">
                            <i class="bi bi-key-fill"></i>
                        </button>
                        <button class="btn btn-sm btn-light border text-danger shadow-sm btn-eliminar" data-num="${u.numero_empleado}" title="Eliminar">
                            <i class="bi bi-trash-fill"></i>
                        </button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = htmlFinal;

    } catch (e) {
        console.error("Error al cargar lista:", e);
    }
}

function abrirModalEditar(userJSON) {
    const u = JSON.parse(decodeURIComponent(userJSON));
    
    document.getElementById('edit_num_empleado').value = u.numero_empleado;
    document.getElementById('edit_nombre').value = u.nombre_completo;
    document.getElementById('edit_puesto').value = u.puesto || '';
    document.getElementById('edit_depto').value = u.departamento || '';
    
    document.getElementById('edit_es_jefe').checked = u.es_jefe;
    document.getElementById('edit_es_rh').checked = u.es_rh;
    document.getElementById('edit_es_admin').checked = u.es_admin;

    const modal = new bootstrap.Modal(document.getElementById('modalEditarUsuario'));
    modal.show();
}

async function guardarEdicion() {
    const num_empleado = document.getElementById('edit_num_empleado').value;
    const datos = {
        nombre_completo: document.getElementById('edit_nombre').value,
        puesto: document.getElementById('edit_puesto').value,
        departamento: document.getElementById('edit_depto').value,
        es_jefe: document.getElementById('edit_es_jefe').checked,
        es_rh: document.getElementById('edit_es_rh').checked,
        es_admin: document.getElementById('edit_es_admin').checked
    };

    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/usuarios/${num_empleado}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(datos)
        });

        if(res.ok) {
            Swal.fire({ 
                icon: 'success', 
                title: window.DICCIONARIO.swal_exito_tit, 
                text: window.DICCIONARIO.swal_exito_msg, 
                confirmButtonColor: '#0C8382' 
            });
            bootstrap.Modal.getInstance(document.getElementById('modalEditarUsuario')).hide();
            cargarListaUsuarios(); 
        } else {
            Swal.fire({ 
                icon: 'error', 
                title: window.DICCIONARIO.swal_error_tit, 
                text: window.DICCIONARIO.swal_error_msg || "Error al actualizar la información.", 
                confirmButtonColor: '#1F474E' 
            });
        }
    } catch (e) {
        console.error(e);
        Swal.fire({ 
            icon: 'error', 
            title: window.DICCIONARIO.swal_error_red_tit, 
            text: window.DICCIONARIO.swal_error_red_msg, 
            confirmButtonColor: '#1F474E' 
        });
    }
}

function confirmarEliminar(num_empleado) {
    Swal.fire({
        title: window.DICCIONARIO.swal_confir_elim,
        text: `${window.DICCIONARIO.swal_confir_elimi2}`,
        icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', cancelButtonColor: '#6c757d',
        confirmButtonText: window.DICCIONARIO.btn_si_eliminar,
        cancelButtonText: window.DICCIONARIO.btn_no_cancelar
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const token = obtenerToken();
                const res = await fetch(`${CONFIG.API_URL}/admin/usuarios/${num_empleado}`, {
                    method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
                });

                if(res.ok) {
                    Swal.fire({ icon: 'success', title: window.DICCIONARIO.swal_del_ok_tit, text: window.DICCIONARIO.swal_del_ok_msg, confirmButtonColor: '#0C8382' });
                    cargarListaUsuarios();
                } else {
                    const data = await res.json();
                    Swal.fire({ icon: 'error', title: 'Error', text: data.mensaje || 'Error desconocido.', confirmButtonColor: '#1F474E' });
                }
            } catch (e) { console.error(e); }
        }
    });
}

async function resetearPasswordUsuario(num_empleado, nombre_completo) {
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    const msjTitulo = lang === 'en' ? 'Reset Password?' : '¿Resetear contraseña?';
    const msjTexto = lang === 'en' 
        ? `A new temporary password will be generated for ${nombre_completo}. They will lose their current access.` 
        : `Se generará una nueva contraseña temporal para ${nombre_completo}. Perderá su acceso actual.`;
    const btnConfirmar = lang === 'en' ? '<i class="bi bi-arrow-clockwise"></i> Yes, generate key' : '<i class="bi bi-arrow-clockwise"></i> Sí, generar clave';

    const confirmacion = await Swal.fire({
        title: msjTitulo,
        text: msjTexto,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#E88C2C', 
        cancelButtonColor: '#6c757d',
        confirmButtonText: btnConfirmar,
        cancelButtonText: lang === 'en' ? 'Cancel' : 'Cancelar'
    });

    if (!confirmacion.isConfirmed) return;

    try {
        const token = obtenerToken(); 
        const res = await fetch(`${CONFIG.API_URL}/admin/usuarios/${num_empleado}/reset-password`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await res.json();

        if (res.ok) {
            Swal.fire({
                icon: 'success',
                title: lang === 'en' ? 'Password Reset!' : '¡Contraseña Reseteada!',
                html: `
                    <p class="mb-2 text-muted">${lang === 'en' ? 'Copy and deliver this key to' : 'Copia y entrega esta clave a'} <b>${nombre_completo}</b>:</p>
                    <div class="p-3 bg-light border border-info rounded text-center my-3 shadow-sm">
                        <h3 class="text-primary mb-0" style="letter-spacing: 2px;">${data.password_generada}</h3>
                    </div>
                    <p class="small text-danger mb-0"><i class="bi bi-exclamation-triangle-fill"></i> ${lang === 'en' ? 'The system will force a password change upon login.' : 'El sistema obligará a cambiarla al iniciar sesión.'}</p>
                `,
                confirmButtonText: lang === 'en' ? '<i class="bi bi-clipboard"></i> Copy & Close' : '<i class="bi bi-clipboard"></i> Copiar y Cerrar',
                confirmButtonColor: '#0C8382'
            }).then((result) => {
                if (result.isConfirmed) {
                    navigator.clipboard.writeText(data.password_generada);
                }
            });
        } else {
            Swal.fire('Error', data.error || (lang === 'en' ? 'Could not reset password' : 'No se pudo resetear la contraseña'), 'error');
        }
    } catch (error) {
        Swal.fire(lang === 'en' ? 'Connection Error' : 'Error de Conexión', lang === 'en' ? 'Could not connect to the server.' : 'No se pudo conectar al servidor.', 'error');
    }
}

// ==========================================
// CARGAR TICKETS DE RECUPERACIÓN DE CONTRASEÑA
// ==========================================
async function cargarSolicitudesPassword() {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/solicitudes-password`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const tbody = document.getElementById('tablaSolicitudesBody');
        if (!tbody) return;

        if (!res.ok) throw new Error("Error en red");

        const solicitudes = await res.json();
        tbody.innerHTML = '';

        if (solicitudes.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center py-5 text-muted">
                        <i class="bi bi-check2-circle text-success" style="font-size: 2.5rem;"></i>
                        <h6 class="mt-2 fw-bold">${window.DICCIONARIO.sin_solicitudes}</h6>
                    </td>
                </tr>`;
            return;
        }

        solicitudes.forEach(s => {
            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold text-muted">${s.numero_empleado}</td>
                    <td style="color: var(--geni-navy); font-weight: 500;">${s.nombre_completo}</td>
                    <td><span class="badge bg-light text-dark border">${s.departamento || '-'}</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-geni-orange shadow-sm fw-bold" onclick="aprobarSolicitudTicket('${s.numero_empleado}', '${s.nombre_completo}')">
                            <i class="bi bi-key-fill me-1"></i> <span class="d-none d-md-inline">${window.DICCIONARIO.btn_generar_clave}</span>
                        </button>
                    </td>
                </tr>
            `;
        });
    } catch (e) {
        console.error("Error al cargar solicitudes:", e);
        document.getElementById('tablaSolicitudesBody').innerHTML = `<tr><td colspan="4" class="text-center py-4 text-danger">Error de conexión</td></tr>`;
    }
}

// --- CARGAR JEFES ---
async function cargarJefes() {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/usuarios`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!res.ok) throw new Error("Error al obtener jefes");
        
        const usuarios = await res.json();
        const contenedor = document.getElementById('contenedorJefes');
        if (!contenedor) return;
        
        contenedor.innerHTML = '';
        const jefes = usuarios.filter(u => u.es_jefe);

        jefes.forEach(jefe => {
            const card = document.createElement('div');
            card.className = "jefe-card d-flex align-items-center p-2 mb-1 border rounded bg-white";
            card.dataset.nombre = jefe.nombre_completo ? jefe.nombre_completo.toLowerCase() : "";
            card.dataset.num = jefe.numero_empleado ? jefe.numero_empleado.toLowerCase() : "";
            
            card.innerHTML = `
                <input type="radio" name="jefeSeleccionado" value="${jefe.numero_empleado}" class="me-3">
                <div>
                    <div class="fw-bold small">${jefe.nombre_completo}</div>
                    <div class="text-muted" style="font-size: 0.7rem;">ID: ${jefe.numero_empleado}</div>
                </div>
            `;
            contenedor.appendChild(card);
        });
    } catch (e) { 
        console.error("Error cargando jefes:", e); 
    }
}

async function aprobarSolicitudTicket(num_empleado, nombre_completo) {
    await resetearPasswordUsuario(num_empleado, nombre_completo);
    
    cargarSolicitudesPassword();
    if (typeof cargarListaUsuarios === 'function') cargarListaUsuarios();
}
async function cargarListaPlantas() {
    const selectCrear = document.getElementById('crear_planta');
    const selectEditar = document.getElementById('edit_planta');
    
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/plantas`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const plantas = await res.json();
        
        let opcionesHTML = '<option value="" disabled selected>Selecciona una ubicación...</option>';
        plantas.forEach(p => {
            opcionesHTML += `<option value="${p.id_planta}">${p.nombre_planta}</option>`;
        });

        // Llenamos ambos selectores si existen en el HTML
        if (selectCrear) selectCrear.innerHTML = opcionesHTML;
        if (selectEditar) selectEditar.innerHTML = opcionesHTML;
        
    } catch (error) {
        console.error("Error al cargar plantas:", error);
    }
}

async function ejecutarEdicionPlanta(idActual, nombreActual) {
    const { value: nuevo_nombre } = await Swal.fire({
        title: 'Editar Nombre de Planta',
        input: 'text',
        inputValue: nombreActual,
        showCancelButton: true,
        confirmButtonColor: '#0C8382',
        cancelButtonText: window.DICCIONARIO.swal_cancel || 'Cancelar'
    });

    if (nuevo_nombre && nuevo_nombre.trim() !== nombreActual) {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/plantas/${idActual}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ nuevo_nombre: nuevo_nombre })
        });
        if(res.ok) { 
            Swal.fire('¡Éxito!', 'Nombre de planta actualizado.', 'success');
            cargarListaPlantas(); 
        } else {
            const err = await res.json();
            Swal.fire('Error', err.mensaje, 'error');
        }
    }
}
async function ejecutarEliminacionPlanta(idPlanta) {
    const resultadoConfirm = await Swal.fire({
        title: window.DICCIONARIO.swal_eliminar_tit || '¿Eliminar planta?',
        text: window.DICCIONARIO.swal_eliminar_msg || 'Esta acción no se puede deshacer.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonText: window.DICCIONARIO.swal_cancel || 'Cancelar'
    });

    if (resultadoConfirm.isConfirmed) {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/plantas/${idPlanta}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
            Swal.fire('¡Eliminado!', 'La planta ha sido removida con éxito.', 'success');
            cargarListaPlantas();
        } else {
            const err = await res.json();
            Swal.fire('Atención', err.mensaje, 'warning'); 
        }
    }
}

async function renderizarModalPlantas() {
    const contenedor = document.getElementById('listaPlantasUI');
    contenedor.innerHTML = '<div class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary mb-2"></div><br>Cargando...</div>';

    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/plantas`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const plantas = await res.json();
        
        contenedor.innerHTML = ''; 

        if (plantas.length === 0) {
            contenedor.innerHTML = '<li class="list-group-item text-center text-muted small py-3">No hay plantas registradas.</li>';
            return;
        }

        plantas.forEach(p => {
            contenedor.innerHTML += `
                <li class="list-group-item d-flex justify-content-between align-items-center py-3 border-0 border-bottom bg-transparent">
                    <span class="fw-medium text-dark"><i class="bi bi-geo-alt text-muted me-2"></i>${p.nombre_planta}</span>
                    <div>
                        <button class="btn btn-sm btn-light text-primary border shadow-sm me-1" onclick="ejecutarEdicionPlanta(${p.id_planta}, '${p.nombre_planta}')" title="Editar">
                            <i class="bi bi-pencil-square"></i>
                        </button>
                        <button class="btn btn-sm btn-light text-danger border shadow-sm" onclick="ejecutarEliminacionPlanta(${p.id_planta})" title="Eliminar">
                            <i class="bi bi-trash3-fill"></i>
                        </button>
                    </div>
                </li>
            `;
        });
    } catch (error) {
        console.error("Error al renderizar lista de plantas:", error);
        contenedor.innerHTML = '<li class="list-group-item text-center text-danger small py-3">Error al cargar la lista.</li>';
    }
}

const modalGestion = document.getElementById('modalGestionarPlantas');
if (modalGestion) {
    modalGestion.addEventListener('show.bs.modal', function () {
        renderizarModalPlantas();
    });
}

document.getElementById('btnAgregarPlanta').addEventListener('click', async () => {
    const { value: nuevaPlanta } = await Swal.fire({
        title: 'Agregar Nueva Planta',
        input: 'text',
        inputLabel: 'Nombre de la ubicación',
        inputPlaceholder: 'Ej. Michigan',
        showCancelButton: true,
        confirmButtonColor: '#0C8382',
        inputValidator: (value) => {
            if (!value) return '¡Necesitas escribir un nombre!';
        }
    });

    if (nuevaPlanta) {
        try {
            const token = obtenerToken();
            const res = await fetch(`${CONFIG.API_URL}/admin/plantas`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({ nombre_planta: nuevaPlanta.trim() })
            });

            if (res.ok) {
                Swal.fire({ icon: 'success', title: '¡Planta Agregada!', showConfirmButton: false, timer: 1500 });
                await cargarListaPlantas(); 
            } else {
                Swal.fire('Error', 'No se pudo agregar la planta.', 'error');
            }
        } catch (error) {
            Swal.fire('Error de red', 'No se pudo contactar al servidor.', 'error');
        }
    }
});

// ==========================================
// CRUD DE PLANTAS (EDICIÓN INLINE)
// ==========================================

async function cargarPlantasModal() {
    const listaUI = document.getElementById('listaPlantasUI');
    listaUI.innerHTML = `<div class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary mb-2"></div><br>Cargando...</div>`;

    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/plantas`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const plantas = await res.json();
        
        if (!Array.isArray(plantas) || plantas.length === 0) {
            listaUI.innerHTML = `<div class="text-center py-4 text-muted">No hay plantas registradas.</div>`;
            return;
        }

        let htmlPlantas = '';
        plantas.forEach(p => {
            const id = p.id_planta || p.id; 
            const nombre = p.nombre_planta || p.nombre || 'Planta sin nombre';

            htmlPlantas += `
            <li class="list-group-item px-0 py-3 border-bottom">
                
                <div id="vista_planta_${id}" class="d-flex w-100 justify-content-between align-items-center">
                    <span class="fw-medium text-dark ms-2" style="color: var(--geni-navy);">${nombre}</span>
                    <div>
                        <button class="btn btn-sm btn-light border text-primary me-1 shadow-sm" onclick="activarEdicionPlanta(${id})" title="Editar">
                            <i class="bi bi-pencil-fill"></i>
                        </button>
                        <button class="btn btn-sm btn-light border text-danger shadow-sm me-2" onclick="eliminarPlanta(${id})" title="Eliminar">
                            <i class="bi bi-trash-fill"></i>
                        </button>
                    </div>
                </div>

                <div id="edicion_planta_${id}" class="d-none w-100 px-2">
                    <div class="input-group input-group-sm shadow-sm">
                        <input type="text" class="form-control" id="input_planta_${id}" value="${nombre}">
                        <button class="btn btn-success px-3 fw-bold" onclick="guardarCambiosPlanta(${id})" title="Guardar">
                            <i class="bi bi-check-lg"></i>
                        </button>
                        <button class="btn btn-secondary px-3" onclick="cancelarEdicionPlanta(${id})" title="Cancelar">
                            <i class="bi bi-x-lg"></i>
                        </button>
                    </div>
                </div>

            </li>
            `;
        });

        listaUI.innerHTML = htmlPlantas;

    } catch (error) {
        console.error("Error al cargar las plantas:", error);
        listaUI.innerHTML = `<div class="text-center py-4 text-danger">Error al cargar ubicaciones.</div>`;
    }
}

function activarEdicionPlanta(id) {
    document.getElementById(`vista_planta_${id}`).classList.replace('d-flex', 'd-none');
    document.getElementById(`edicion_planta_${id}`).classList.replace('d-none', 'd-flex');
}

function cancelarEdicionPlanta(id) {
    document.getElementById(`edicion_planta_${id}`).classList.replace('d-flex', 'd-none');
    document.getElementById(`vista_planta_${id}`).classList.replace('d-none', 'd-flex');
}

async function guardarCambiosPlanta(id) {
    const inputElement = document.getElementById(`input_planta_${id}`);
    const nuevo_nombre = inputElement.value.trim();

    if (nuevo_nombre === '') {
        Swal.fire('Atención', 'El nombre de la planta no puede estar vacío.', 'warning');
        return;
    }

    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/admin/plantas/${id}`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ nuevo_nombre: nuevo_nombre }) 
        });

        if (res.ok) {
            Swal.fire({
                toast: true, position: 'top-end', icon: 'success',
                title: 'Planta actualizada', showConfirmButton: false, timer: 1500
            });
            
            cargarPlantasModal(); 
            if(typeof cargarListaPlantas === 'function') cargarListaPlantas();
        } else {
            const data = await res.json();
            Swal.fire('Error', data.mensaje || 'No se pudo actualizar.', 'error');
        }
    } catch (error) {
        Swal.fire('Error de red', 'Fallo la conexión con el servidor.', 'error');
    }
}

async function eliminarPlanta(id) {
    const confirmacion = await Swal.fire({
        title: '¿Estás seguro?',
        text: "Si esta planta tiene empleados asignados, la base de datos podría rechazar la eliminación.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });

    if (confirmacion.isConfirmed) {
        try {
            const token = obtenerToken();
            const res = await fetch(`${CONFIG.API_URL}/admin/plantas/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.ok) {
                Swal.fire('Eliminada', 'La planta ha sido removida.', 'success');
                cargarPlantasModal();
                if(typeof cargarListaPlantas === 'function') cargarListaPlantas();
            } else {
                const data = await res.json();
                Swal.fire('No se puede eliminar', data.error || 'Es probable que tenga usuarios activos.', 'error');
            }
        } catch (error) {
            Swal.fire('Error de red', 'Fallo la conexión con el servidor.', 'error');
        }
    }
}