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
    
    const spanJefe = document.getElementById('nav_nombre_jefe');
    if (spanJefe) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Líder';
        spanJefe.innerHTML = `<i class="bi bi-person-circle me-1 opacity-75"></i> ${primerNombre}`;
    }

    // --- ASIGNACIÓN DE EVENTOS ---
    document.getElementById('checkTodos').addEventListener('change', toggleTodos);
    document.getElementById('btnAgregarReto').addEventListener('click', agregarObjetivoTemporal);
    document.getElementById('btnGuardarFinal').addEventListener('click', guardarPlaneacionCompleta);
    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    // Arrancar la lógica fuerte
    await verificarBloqueoRH();
    cargarEmpleadosDesdeBD(usuario.numero_empleado);
});

// Regenerar componentes dinámicos si se cambia el idioma
window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    verificarBloqueoRH();
    actualizarBarra();
    renderizarListaObjetivos();
    const usuario = validarSeguridad();
    if (usuario) cargarEmpleadosDesdeBD(usuario.numero_empleado);
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y RENDERIZADO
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
            const lang = localStorage.getItem('idiomaGeNI') || 'es';

            banner.classList.remove('d-none');
            let cerrarPantalla = false;

            if (config.planeacion_bloqueada) {
                cerrarPantalla = true;
                alerta.style.backgroundColor = "#ffebeb"; alerta.style.color = "#af233a"; alerta.style.borderLeft = "6px solid #af233a";
                titulo.textContent = lang === 'en' ? "Planning Period Closed" : "Periodo de Planeación Cerrado";
                mensaje.textContent = lang === 'en' ? "This stage has been closed. You can no longer assign challenges." : "Se ha finalizado esta etapa. Ya no puedes modificar ni asignar retos.";
                icono.innerHTML = '<i class="bi bi-lock-fill"></i>';
            }
            else if (config.fecha_cierre) {
                const hoy = new Date();
                const fechaLimpia = config.fecha_cierre.split('T')[0];
                const fechaCierre = new Date(fechaLimpia + 'T23:59:59');
                const diffTime = fechaCierre - hoy;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays < 0) {
                    cerrarPantalla = true;
                    alerta.style.backgroundColor = "#f8f9fa"; alerta.style.color = "#6c757d"; alerta.style.borderLeft = "6px solid #6c757d";
                    titulo.textContent = lang === 'en' ? "Period Ended" : "Periodo Finalizado";
                    mensaje.textContent = lang === 'en' ? "The deadline has expired. Contact HR." : "La fecha límite ha expirado. Comunícate con Recursos Humanos.";
                    icono.innerHTML = '<i class="bi bi-calendar-x"></i>';
                }
                else if (diffDays === 0) {
                    alerta.style.backgroundColor = "#fff4e5"; alerta.style.color = "#dc3545"; alerta.style.borderLeft = "6px solid #dc3545";
                    titulo.textContent = lang === 'en' ? "Closing TODAY!" : "¡Cierre HOY!";
                    mensaje.innerHTML = lang === 'en' ? "You have until midnight today to assign challenges." : "Tienes hasta la medianoche de hoy para asignar los retos.";
                    icono.innerHTML = '<i class="bi bi-exclamation-octagon-fill"></i>';
                }
                else if (diffDays <= 3) {
                    alerta.style.backgroundColor = "#fff4e5"; alerta.style.color = "#E88C2C"; alerta.style.borderLeft = "6px solid #E88C2C";
                    titulo.textContent = lang === 'en' ? "Closing Soon!" : "¡Cierre Próximo!";
                    mensaje.innerHTML = lang === 'en' ? `Exactly <strong>${diffDays} day(s)</strong> left to finalize.` : `Quedan exactamente <strong>${diffDays} día(s)</strong> para finalizar.`;
                    icono.innerHTML = '<i class="bi bi-exclamation-triangle-fill"></i>';
                } 
                else {
                    alerta.style.backgroundColor = "#e6f6f5"; alerta.style.color = "#0C8382"; alerta.style.borderLeft = "6px solid #0C8382";
                    titulo.textContent = lang === 'en' ? "Planning Period Open" : "Periodo de Planeación Abierto";
                    const localeStr = lang === 'en' ? 'en-US' : 'es-MX';
                    const fechaFormat = new Date(fechaLimpia + 'T12:00:00').toLocaleDateString(localeStr, {day:'numeric', month:'long'});
                    mensaje.textContent = lang === 'en' ? `You have until ${fechaFormat} to assign challenges.` : `Tienes hasta el ${fechaFormat} para asignar metas a tu equipo.`;
                    icono.innerHTML = '<i class="bi bi-info-circle-fill"></i>';
                }
            } else {
                alerta.style.backgroundColor = "#f0f4f8"; alerta.style.color = "#1F474E"; alerta.style.borderLeft = "6px solid #1F474E";
                titulo.textContent = lang === 'en' ? "Active Planning" : "Planeación Activa";
                mensaje.textContent = lang === 'en' ? "No closing date scheduled yet." : "Aún no hay fecha de cierre programada.";
                icono.innerHTML = '<i class="bi bi-check-all"></i>';
            }

            if (cerrarPantalla) {
                periodoCerrado = true;
                document.getElementById('descripcion').disabled = true;
                document.getElementById('kpi_medicion').disabled = true;
                document.getElementById('peso_porcentual').disabled = true;
                const btnGuardar = document.getElementById('btnGuardarFinal');
                if (btnGuardar) btnGuardar.style.display = 'none';
                const btnAdd = document.getElementById('btnAgregarReto');
                if (btnAdd) btnAdd.style.display = 'none';
                const estiloCandado = document.createElement('style');
                estiloCandado.innerHTML = '.list-group-item button { display: none !important; }';
                document.head.appendChild(estiloCandado);
            }
        }
    } catch(e) { console.error("Error al verificar bloqueo", e); }
}

function resaltarFila(checkbox, idFila) {
    const fila = document.getElementById(idFila);
    const lang = localStorage.getItem('idiomaGeNI') || 'es';

    if (checkbox.checked) {
        fila.classList.add('seleccionado');
        const retosGuardadosString = checkbox.getAttribute('data-objetivos');
        if (retosGuardadosString) {
            const retosGuardados = JSON.parse(decodeURIComponent(retosGuardadosString));
            if (retosGuardados.length > 0) {
                if (listaObjetivos.length > 0) {
                    Swal.fire({
                        title: window.DICCIONARIO.alerta_carga_tit,
                        text: window.DICCIONARIO.alerta_carga_desc,
                        icon: 'question',
                        showCancelButton: true,
                        confirmButtonColor: '#0284c7',
                        cancelButtonColor: '#6c757d',
                        confirmButtonText: lang === 'en' ? 'Yes, load them' : 'Sí, cargarlos',
                        cancelButtonText: lang === 'en' ? 'No, keep my list' : 'No, dejar mi lista actual'
                    }).then((result) => {
                        if (result.isConfirmed) {
                            listaObjetivos = retosGuardados; 
                            recalcularPesoTotal();
                        }
                    });
                } else {
                    listaObjetivos = retosGuardados;
                    recalcularPesoTotal();
                }
            }
        }
    } else {
        fila.classList.remove('seleccionado');
    }
}

function recalcularPesoTotal() {
    pesoAcumulado = listaObjetivos.reduce((sum, obj) => sum + parseInt(obj.peso), 0);
    actualizarBarra();
    renderizarListaObjetivos();
}

function toggleTodos() {
    if(periodoCerrado) return; 
    const checkTodos = document.getElementById('checkTodos').checked;
    document.querySelectorAll('.chk-empleado:not([disabled])').forEach(chk => {
        chk.checked = checkTodos;
        chk.dispatchEvent(new Event('change'));
    });
}

async function cargarEmpleadosDesdeBD(numJefe) {
    try {
        const token = obtenerToken(); 
        const respuesta = await fetch(`${CONFIG.API_URL}/gerente/empleados-disponibles/${numJefe}`, {
            method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if(!respuesta.ok) throw new Error("Acceso denegado");
        
        const empleados = await respuesta.json();
        const contenedor = document.getElementById('listaEmpleadosDOM');
        const lang = localStorage.getItem('idiomaGeNI') || 'es';
        const msjBuscando = lang === 'en' ? "Checking team goals status..." : "Verificando estado de los retos del equipo...";
        
        contenedor.innerHTML = `<div class="p-4 text-center text-muted"><span class="spinner-border spinner-border-sm text-primary mb-2"></span><br>${msjBuscando}</div>`; 

        if (empleados.length === 0) {
            const msjVacio = lang === 'en' ? "All team members have their challenges assigned." : "Todo el equipo ya tiene retos asignados.";
            contenedor.innerHTML = `<div class="p-4 text-success text-center fw-bold"><i class="bi bi-check-circle-fill me-2"></i>${msjVacio}</div>`;
            return;
        }

        let htmlLista = '';
        let disponiblesCount = 0;
        const txtBloqueado = lang === 'en' ? "Locked by HR" : "Bloqueado por RH";
        const txtEditable = lang === 'en' ? "Editable" : "Editable";
        const txtNuevo = lang === 'en' ? "New" : "Nuevo";

        await Promise.all(empleados.map(async (emp, index) => {
            try {
                const resExp = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${emp.numero_empleado}`, {
                    method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
                });
                
                let retosPreexistentes = [];
                if (resExp.ok) {
                    const dataExp = await resExp.json();
                    if (dataExp.objetivos && dataExp.objetivos.length > 0) {
                        retosPreexistentes = dataExp.objetivos.map(o => ({
                            categoria: "De Reto", descripcion: o.descripcion, kpi: o.kpi_medicion, peso: o.peso_porcentual
                        }));
                    }
                }

                const idFila = `fila_emp_${index}`;
                const idCheck = `chk_emp_${index}`;
                const retosJSON = encodeURIComponent(JSON.stringify(retosPreexistentes));
                
                if (retosPreexistentes.length > 0 && periodoCerrado) {
                    htmlLista += `
                        <label class="d-flex align-items-center p-3 empleado-item bg-light" style="cursor: not-allowed; opacity: 0.7;" onclick="mostrarAlertaBloqueado(event)">
                            <input class="form-check-input chk-custom m-0 me-3" type="checkbox" disabled>
                            <i class="bi bi-person-badge fs-3 text-secondary me-3"></i>
                            <div class="flex-grow-1">
                                <h6 class="mb-0 fw-bold text-muted">${emp.nombre_completo}</h6>
                                <small class="text-muted">${emp.puesto}</small>
                            </div>
                            <span class="badge bg-secondary shadow-sm"><i class="bi bi-lock-fill"></i> ${txtBloqueado}</span>
                        </label>`;
                } else {
                    disponiblesCount++;
                    htmlLista += `
                        <label class="d-flex align-items-center p-3 empleado-item" for="${idCheck}" id="${idFila}">
                            <input class="form-check-input chk-custom chk-empleado m-0 me-3" type="checkbox" value="${emp.numero_empleado}" id="${idCheck}" data-objetivos="${retosJSON}" ${periodoCerrado ? 'disabled' : ''}>
                            <i class="bi bi-person-badge fs-3 text-secondary me-3"></i>
                            <div class="flex-grow-1">
                                <h6 class="mb-0 fw-bold" style="color: var(--geni-navy);">${emp.nombre_completo}</h6>
                                <small class="text-muted">${emp.puesto}</small>
                            </div>
                            ${retosPreexistentes.length > 0 ? `<span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-2"><i class="bi bi-pencil-square"></i> ${txtEditable}</span>` : `<span class="badge bg-light border text-muted px-2">${txtNuevo}</span>`}
                        </label>`;
                }
            } catch (error) { console.error("Error", e); }
        }));

        contenedor.innerHTML = htmlLista;

        // Listeners dinámicos
        document.querySelectorAll('.chk-empleado').forEach(chk => {
            chk.addEventListener('change', function() { resaltarFila(this, this.closest('label').id); });
        });

        if (disponiblesCount === 0 || periodoCerrado) {
            document.getElementById('checkTodos').disabled = true;
        }

        const urlParams = new URLSearchParams(window.location.search);
        const empParaSeleccionar = urlParams.get('emp');
        if (empParaSeleccionar) {
            const checkbox = document.querySelector(`input[value="${empParaSeleccionar}"]`);
            if (checkbox && !checkbox.disabled) {
                checkbox.checked = true;
                checkbox.dispatchEvent(new Event('change'));
            }
        }
    } catch (error) {
        const lang = localStorage.getItem('idiomaGeNI') || 'es';
        document.getElementById('listaEmpleadosDOM').innerHTML = `<div class="p-3 text-danger text-center">${lang === 'en' ? 'Connection error. Please log in again.' : 'Error de conexión. Inicia sesión nuevamente.'}</div>`;
    }
}

function mostrarAlertaBloqueado(event) {
    event.preventDefault(); 
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    Swal.fire({ icon: 'info', title: lang === 'en' ? 'Locked' : 'Retos Bloqueados', text: lang === 'en' ? 'This period has been closed.' : 'El periodo de planeación ha sido cerrado.', confirmButtonColor: '#1F474E' });
}

function agregarObjetivoTemporal() {
    const descripcion = document.getElementById('descripcion').value.trim();
    const kpi = document.getElementById('kpi_medicion').value.trim();
    const peso = parseInt(document.getElementById('peso_porcentual').value);
    const lang = localStorage.getItem('idiomaGeNI') || 'es';

    if(!descripcion || !kpi || isNaN(peso)) {
        Swal.fire({ icon: 'warning', title: window.DICCIONARIO.alerta_faltan_tit, text: window.DICCIONARIO.alerta_faltan_desc, confirmButtonColor: '#0284c7' }); return;
    }
    if (listaObjetivos.length >= 4) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.alerta_limite_tit, text: window.DICCIONARIO.alerta_limite_desc, confirmButtonColor: '#1F474E' }); return;
    }
    if (pesoAcumulado + peso > 100) {
        const errorMsg = lang === 'en' ? `You only have ${100 - pesoAcumulado}% left. Please adjust.` : `Solo te queda ${100 - pesoAcumulado}% disponible. Trata de ajustarlo.`;
        Swal.fire({ icon: 'error', title: lang === 'en' ? 'Exceeded 100%' : 'Te pasaste del 100%', text: errorMsg, confirmButtonColor: '#E88C2C' }); return;
    }

    listaObjetivos.push({ categoria: "De Reto", descripcion, kpi, peso });
    pesoAcumulado += peso;
    actualizarBarra();
    renderizarListaObjetivos();
    document.getElementById('formularioObjetivo').reset();
    document.getElementById('descripcion').focus();
}

function editarObjetivo(index) {
    const obj = listaObjetivos[index];
    document.getElementById('descripcion').value = obj.descripcion;
    document.getElementById('kpi_medicion').value = obj.kpi;
    document.getElementById('peso_porcentual').value = obj.peso;
    pesoAcumulado = parseFloat((pesoAcumulado - obj.peso).toFixed(2));
    listaObjetivos.splice(index, 1);
    actualizarBarra();
    renderizarListaObjetivos();
}

function eliminarObjetivo(index) {
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    Swal.fire({
        title: window.DICCIONARIO.alerta_eliminar_tit,
        text: window.DICCIONARIO.alerta_eliminar_desc,
        icon: 'warning', showCancelButton: true, confirmButtonColor: '#E88C2C', cancelButtonColor: '#656565', 
        confirmButtonText: `<i class="bi bi-trash-fill me-1"></i> ${lang === 'en' ? 'Yes, delete' : 'Sí, eliminar'}`,
        cancelButtonText: lang === 'en' ? 'Cancel' : 'Cancelar'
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
    const lang = localStorage.getItem('idiomaGeNI') || 'es';

    barra.style.width = pesoAcumulado + '%';
    barra.textContent = pesoAcumulado > 0 ? pesoAcumulado + '%' : '';
    
    if (pesoAcumulado === 100) {
        barra.classList.replace('btn-accent-blue', 'bg-success');
        txtMate.innerHTML = lang === 'en' ? '<i class="bi bi-check-circle-fill"></i> Perfect sum (100%)!' : '<i class="bi bi-check-circle-fill"></i> ¡Suma perfecta (100%)!';
        txtMate.className = 'small fw-bold text-success';
    } else {
        barra.classList.replace('bg-success', 'btn-accent-blue');
        txtMate.innerHTML = lang === 'en' ? `<strong>${100 - pesoAcumulado}%</strong> left to assign` : `Te falta <strong>${100 - pesoAcumulado}%</strong> por asignar`;
        txtMate.className = 'small fw-bold text-danger';
    }
}

function renderizarListaObjetivos() {
    const ul = document.getElementById('listaObjetivosVisual');
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    ul.innerHTML = '';
    
    if(listaObjetivos.length === 0) {
        ul.innerHTML = `
            <div class="empty-state m-3 text-center py-4">
                <i class="bi bi-inbox-fill text-muted opacity-50 fs-1 d-block mb-2"></i>
                <h6 class="fw-bold text-dark mb-1">${window.DICCIONARIO.paso3_vacio_titulo || 'Sin retos'}</h6>
                <span class="small text-muted">${window.DICCIONARIO.paso3_vacio_desc || 'Usa el formulario para añadir.'}</span>
            </div>`;
        return;
    }
    const txtVale = lang === 'en' ? 'Worth' : 'Vale';
    listaObjetivos.forEach((obj, index) => {
        ul.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center py-3 px-4 border-bottom">
                <div class="pe-3">
                    <span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill mb-2 px-2 py-1">${txtVale}: ${obj.peso}%</span><br>
                    <span style="color: var(--geni-navy); font-weight: 600; font-size:0.95rem;">${obj.descripcion}</span>
                    <br><small class="text-muted" style="font-size: 0.8rem;"><i class="bi bi-rulers text-secondary"></i> KPI: ${obj.kpi}</small>
                </div>
                <div class="d-flex flex-column gap-2 ms-2">
                    <button class="btn btn-sm btn-light text-primary border shadow-sm rounded-circle" style="width:32px; height:32px;" onclick="editarObjetivo(${index})" title="Editar"><i class="bi bi-pencil-fill"></i></button>
                    <button class="btn btn-sm btn-light text-danger border shadow-sm rounded-circle" style="width:32px; height:32px;" onclick="eliminarObjetivo(${index})" title="Eliminar"><i class="bi bi-trash-fill"></i></button>
                </div>
            </li>
        `;
    });
}

async function guardarPlaneacionCompleta() {
    const checkboxes = document.querySelectorAll('.chk-empleado:checked');
    const empleados = Array.from(checkboxes).map(chk => chk.value);
    const lang = localStorage.getItem('idiomaGeNI') || 'es';

    if (empleados.length === 0) {
        Swal.fire({ icon: 'warning', title: lang === 'en' ? 'Missing Collaborator' : 'Falta Colaborador', text: lang === 'en' ? 'Check the box of at least one person.' : 'Marca la casilla de al menos una persona.', confirmButtonColor: '#0284c7' }); return;
    }
    if (pesoAcumulado !== 100) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.alerta_mate_tit, text: window.DICCIONARIO.alerta_mate_desc, confirmButtonColor: '#E88C2C' }); return;
    }

    const usuarioSesion = validarSeguridad(); 
    if(!usuarioSesion) return;

    const paqueteFinal = { num_empleados: empleados, num_jefe: usuarioSesion.numero_empleado, objetivos: listaObjetivos, plan_desarrollo: [] };
    const btnGuardar = document.getElementById('btnGuardarFinal');
    const token = obtenerToken(); 
    const textoOriginal = btnGuardar.innerHTML;
    
    btnGuardar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${lang === 'en' ? 'Saving to database...' : 'Guardando en base de datos...'}`;
    btnGuardar.disabled = true;

    try {
        const respuesta = await fetch(`${CONFIG.API_URL}/evaluaciones/planeacion/guardar`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(paqueteFinal)
        });
        if (respuesta.ok) {
            Swal.fire({
                icon: 'success', title: lang === 'en' ? 'Challenges Assigned!' : '¡Retos Asignados!', text: lang === 'en' ? 'The team has their goals set for the year.' : 'El equipo ya tiene sus metas listas para el año.',
                confirmButtonColor: '#0284c7', timer: 2500, showConfirmButton: false
            }).then(() => window.location.replace("lista_objetivos.html"));
        } else {
            const resultado = await respuesta.json();
            Swal.fire({ icon: 'error', title: lang === 'en' ? 'An error occurred' : 'Hubo un problema', text: `Error: ${resultado.mensaje}`, confirmButtonColor: '#1F474E' });
            btnGuardar.innerHTML = textoOriginal; btnGuardar.disabled = false;
        }
    } catch (error) {
        Swal.fire({ icon: 'error', title: lang === 'en' ? 'Connection Error' : 'Error de Conexión', text: lang === 'en' ? 'Could not connect to the server.' : 'No se pudo conectar al servidor.', confirmButtonColor: '#1F474E' });
        btnGuardar.innerHTML = textoOriginal; btnGuardar.disabled = false;
    }
}