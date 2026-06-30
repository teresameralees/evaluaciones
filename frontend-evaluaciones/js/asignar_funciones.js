let idiomaActual = localStorage.getItem('geni_idioma') || 'en';

function aplicarTraduccion() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (window.DICCIONARIO[key]) el.innerHTML = window.DICCIONARIO[key];
    });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (window.DICCIONARIO && window.DICCIONARIO[key]) {
            el.placeholder = window.DICCIONARIO[key];
        }
    });

    const btnIdioma = document.getElementById('textoIdiomaActual');
    if (btnIdioma) {
        btnIdioma.innerText = (idiomaActual === 'en') ? 'English' : 'Español';
    }
}

/** ==========================================
 * VARIABLES GLOBALES Y ARRANQUE
 * ========================================== */
let periodoCerrado = false;
let listaFunciones = [];

window.addEventListener("diccionarioListo", async function() {
    
    const usuario = validarSeguridad(); 
    if (!usuario) return; 
    
    construirMenuDinamico();

    const spanNombre = document.getElementById('nombre_jefe');
    if (spanNombre) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Líder';
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${primerNombre}`;
    }

    document.getElementById('checkTodos').addEventListener('change', toggleTodos);
    document.getElementById('btnAgregarFuncion').addEventListener('click', agregarFuncionTemporal);
    document.getElementById('btnGuardarFinal').addEventListener('click', guardarFunciones);
    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    await verificarBloqueoRH();
    cargarEmpleadosDesdeBD(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    verificarBloqueoRH();
});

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
                titulo.textContent = idiomaActual === 'en' ? "Planning Period Closed" : "Periodo de Planeación Cerrado";
                mensaje.textContent = idiomaActual === 'en' ? "This stage has been closed. You can no longer assign functions." : "Se ha finalizado esta etapa. Ya no puedes modificar ni asignar funciones.";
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
                    titulo.textContent = idiomaActual === 'en' ? "Period Ended" : "Periodo Finalizado";
                    mensaje.textContent = idiomaActual === 'en' ? "The deadline has expired. Contact HR." : "La fecha límite ha expirado. Comunícate con Recursos Humanos.";
                    icono.innerHTML = '<i class="bi bi-calendar-x"></i>';
                }
                else if (diffDays === 0) {
                    alerta.style.backgroundColor = "#fff4e5"; alerta.style.color = "#dc3545"; alerta.style.borderLeft = "6px solid #dc3545";
                    titulo.textContent = idiomaActual === 'en' ? "Closing TODAY!" : "¡Cierre HOY!";
                    mensaje.innerHTML = idiomaActual === 'en' ? "You have until midnight today to assign goals." : "Tienes hasta la medianoche de hoy para asignar los retos.";
                    icono.innerHTML = '<i class="bi bi-exclamation-octagon-fill"></i>';
                }
                else if (diffDays <= 3) {
                    alerta.style.backgroundColor = "#fff4e5"; alerta.style.color = "#E88C2C"; alerta.style.borderLeft = "6px solid #E88C2C";
                    titulo.textContent = idiomaActual === 'en' ? "Closing Soon!" : "¡Cierre Próximo!";
                    mensaje.innerHTML = idiomaActual === 'en' ? `Exactly <strong>${diffDays} day(s)</strong> left to finalize.` : `Quedan exactamente <strong>${diffDays} día(s)</strong> para finalizar.`;
                    icono.innerHTML = '<i class="bi bi-exclamation-triangle-fill"></i>';
                } 
                else {
                    alerta.style.backgroundColor = "#e6f6f5"; alerta.style.color = "#0C8382"; alerta.style.borderLeft = "6px solid #0C8382";
                    titulo.textContent = idiomaActual === 'en' ? "Planning Period Open" : "Periodo de Planeación Abierto";
                    
                    // Formatear la fecha según el idioma
                    const localeStr = idiomaActual === 'en' ? 'en-US' : 'es-MX';
                    const fechaFormat = new Date(fechaLimpia + 'T12:00:00').toLocaleDateString(localeStr, {day:'numeric', month:'long'});
                    
                    mensaje.textContent = idiomaActual === 'en' ? `You have until ${fechaFormat} to assign goals to your team.` : `Tienes hasta el ${fechaFormat} para asignar metas a tu equipo.`;
                    icono.innerHTML = '<i class="bi bi-info-circle-fill"></i>';
                }
            } else {
                alerta.style.backgroundColor = "#f0f4f8"; alerta.style.color = "#1F474E"; alerta.style.borderLeft = "6px solid #1F474E";
                titulo.textContent = idiomaActual === 'en' ? "Active Planning" : "Planeación Activa";
                mensaje.textContent = idiomaActual === 'en' ? "No closing date scheduled yet." : "Aún no hay fecha de cierre programada.";
                icono.innerHTML = '<i class="bi bi-check-all"></i>';
            }

            if (cerrarPantalla) {
                periodoCerrado = true;
                document.getElementById('descripcion').disabled = true;
                
                const btnGuardar = document.getElementById('btnGuardarFinal');
                if (btnGuardar) btnGuardar.style.display = 'none';
                
                const btnAdd = document.getElementById('btnAgregarFuncion');
                if (btnAdd) btnAdd.style.display = 'none';

                const estiloCandado = document.createElement('style');
                estiloCandado.innerHTML = '.list-group-item button { display: none !important; }';
                document.head.appendChild(estiloCandado);
            }
        }
    } catch(e) { console.error("Error al verificar bloqueo", e); }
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
        
        contenedor.innerHTML = `<div class="p-4 text-center text-muted"><span class="spinner-border spinner-border-sm text-success mb-2"></span><br>${window.DICCIONARIO.estado_verificando}</div>`; 

        if (empleados.length === 0) {
            contenedor.innerHTML = `<div class="p-4 text-success text-center fw-bold"><i class="bi bi-check-circle-fill me-2"></i>${window.DICCIONARIO.estado_equipo_listo}</div>`;
            return;
        }

        let htmlLista = '';
        let disponiblesCount = 0; 

        await Promise.all(empleados.map(async (emp, index) => {
            try {
                const resExp = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${emp.numero_empleado}`, {
                    method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
                }); 
                
                let funcionesPreexistentes = [];
                if (resExp.ok) {
                    const dataExp = await resExp.json();
                    if (dataExp.funciones && dataExp.funciones.length > 0) {
                        funcionesPreexistentes = dataExp.funciones.map(f => ({
                            categoria: "Funcional", descripcion: f.descripcion_funcion, kpi: "Operativo", peso: 0, id_funcion: f.id_funcion 
                        }));
                    }
                }

                const idFila = `fila_emp_${index}`;
                const idCheck = `chk_emp_${index}`;
                const funcionesJSON = encodeURIComponent(JSON.stringify(funcionesPreexistentes));
                
                if (funcionesPreexistentes.length > 0 && typeof periodoCerrado !== 'undefined' && periodoCerrado) {
                    htmlLista += `
                        <label class="d-flex align-items-center p-3 empleado-item bg-light" style="cursor: not-allowed; opacity: 0.7;">
                            <input class="form-check-input chk-custom m-0 me-3" type="checkbox" disabled>
                            <i class="bi bi-person-badge fs-3 text-secondary me-3"></i>
                            <div class="flex-grow-1">
                                <h6 class="mb-0 fw-bold text-muted">${emp.nombre_completo}</h6>
                                <small class="text-muted">${emp.puesto}</small>
                            </div>
                            <span class="badge bg-secondary shadow-sm"><i class="bi bi-lock-fill"></i> ${window.DICCIONARIO.badge_bloqueado}</span>
                        </label>`;
                } else {
                    disponiblesCount++;
                    htmlLista += `
                        <label class="d-flex align-items-center p-3 empleado-item" for="${idCheck}" id="${idFila}">
                            <input class="form-check-input chk-custom chk-empleado m-0 me-3" type="checkbox" value="${emp.numero_empleado}" id="${idCheck}" data-funciones="${funcionesJSON}" onchange="resaltarFila(this, '${idFila}')" ${typeof periodoCerrado !== 'undefined' && periodoCerrado ? 'disabled' : ''}>
                            <i class="bi bi-person-badge fs-3 text-secondary me-3"></i>
                            <div class="flex-grow-1">
                                <h6 class="mb-0 fw-bold" style="color: var(--geni-navy);">${emp.nombre_completo}</h6>
                                <small class="text-muted">${emp.puesto}</small>
                            </div>
                            ${funcionesPreexistentes.length > 0 ? `<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-2"><i class="bi bi-pencil-square"></i> ${window.DICCIONARIO.badge_editable}</span>` : `<span class="badge bg-light border text-muted px-2">${window.DICCIONARIO.badge_nuevo}</span>`}
                        </label>`;
                }
            } catch (error) { console.error("Error consultando:", emp.numero_empleado); }
        }));

        contenedor.innerHTML = htmlLista;

        const checkTodosBtn = document.getElementById('checkTodos');
        if (checkTodosBtn && (disponiblesCount === 0 || (typeof periodoCerrado !== 'undefined' && periodoCerrado))) {
            checkTodosBtn.disabled = true;
        }

        const urlParams = new URLSearchParams(window.location.search);
        const empParaSeleccionar = urlParams.get('emp');
        
        if (empParaSeleccionar) {
            const checkbox = document.querySelector(`input[value="${empParaSeleccionar}"]`);
            if (checkbox && !checkbox.disabled) {
                checkbox.checked = true;
                checkbox.dispatchEvent(new Event('change'));
                
                Swal.fire({
                    toast: true, position: 'top-end', icon: 'info',
                    title: window.DICCIONARIO.toast_auto_seleccion,
                    showConfirmButton: false, timer: 3000
                });
            }
        }
    } catch (error) {
        document.getElementById('listaEmpleadosDOM').innerHTML = `<div class="p-3 text-danger text-center">${window.DICCIONARIO.estado_error_red}</div>`;
    }
}
function resaltarFila(checkbox, idFila) {
    const fila = document.getElementById(idFila);
    
    if (checkbox.checked) {
        fila.classList.add('seleccionado');
        
        const funcionesGuardadasString = checkbox.getAttribute('data-funciones');
        if (funcionesGuardadasString) {
            const funcionesGuardadas = JSON.parse(decodeURIComponent(funcionesGuardadasString));
            
            if (funcionesGuardadas.length > 0) {
                if (listaFunciones.length > 0) {
                    Swal.fire({
                        title: window.DICCIONARIO.alerta_cargar_tit,
                        text: window.DICCIONARIO.alerta_cargar_desc,
                        icon: 'question',
                        showCancelButton: true,
                        confirmButtonColor: '#16a34a',
                        cancelButtonColor: '#6c757d',
                        confirmButtonText: window.DICCIONARIO.btn_si_cargar,
                        cancelButtonText: window.DICCIONARIO.btn_no_cargar
                    }).then((result) => {
                        if (result.isConfirmed) {
                            listaFunciones = funcionesGuardadas; 
                            renderizarListaFunciones();
                        }
                    });
                } else {
                    listaFunciones = funcionesGuardadas;
                    renderizarListaFunciones();
                }
            }
        }
    } else {
        fila.classList.remove('seleccionado');
    }
}

    function toggleTodos() {
        const checkTodos = document.getElementById('checkTodos').checked;
        const checkboxes = document.querySelectorAll('.chk-empleado');
        checkboxes.forEach(chk => {
            chk.checked = checkTodos;
            chk.dispatchEvent(new Event('change'));
        });
    }

    async function cargarEmpleadosDesdeBD(numJefe) {
        try {
            const token = obtenerToken();

            const respuesta = await fetch(`${CONFIG.API_URL}/gerente/empleados-disponibles/${numJefe}`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if(!respuesta.ok) throw new Error("Acceso denegado");
            
            const empleados = await respuesta.json();
            const contenedor = document.getElementById('listaEmpleadosDOM');
            
            contenedor.innerHTML = '<div class="p-4 text-center text-muted"><span class="spinner-border spinner-border-sm text-success mb-2"></span><br>Verificando funciones del equipo...</div>'; 

            if (empleados.length === 0) {
                contenedor.innerHTML = '<div class="p-4 text-success text-center fw-bold"><i class="bi bi-check-circle-fill me-2"></i>Todo el equipo ya tiene funciones asignadas.</div>';
                return;
            }

            let htmlLista = '';
            let disponiblesCount = 0; 

            await Promise.all(empleados.map(async (emp, index) => {
                try {
                    const resExp = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${emp.numero_empleado}`, {
                        method: 'GET',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    
                    let funcionesPreexistentes = [];
                    
                    if (resExp.ok) {
                        const dataExp = await resExp.json();
                        if (dataExp.funciones && dataExp.funciones.length > 0) {
                            funcionesPreexistentes = dataExp.funciones.map(f => ({
                                categoria: "Funcional",
                                descripcion: f.descripcion_funcion,
                                kpi: "Operativo",
                                peso: 0,
                                id_funcion: f.id_funcion 
                            }));
                        }
                    }

                    const idFila = `fila_emp_${index}`;
                    const idCheck = `chk_emp_${index}`;
                    const funcionesJSON = encodeURIComponent(JSON.stringify(funcionesPreexistentes));
                    
           
                    if (funcionesPreexistentes.length > 0 && typeof periodoCerrado !== 'undefined' && periodoCerrado) {
                        htmlLista += `
                            <label class="d-flex align-items-center p-3 empleado-item bg-light" style="cursor: not-allowed; opacity: 0.7;" onclick="mostrarAlertaBloqueado(event)">
                                <input class="form-check-input chk-custom m-0 me-3" type="checkbox" disabled>
                                <i class="bi bi-person-badge fs-3 text-secondary me-3"></i>
                                <div class="flex-grow-1">
                                    <h6 class="mb-0 fw-bold text-muted">${emp.nombre_completo}</h6>
                                    <small class="text-muted">${emp.puesto}</small>
                                </div>
                                <span class="badge bg-secondary shadow-sm"><i class="bi bi-lock-fill"></i> Bloqueado por RH</span>
                            </label>
                        `;
                    } else {
                        disponiblesCount++;
                        htmlLista += `
                            <label class="d-flex align-items-center p-3 empleado-item" for="${idCheck}" id="${idFila}">
                                <input class="form-check-input chk-custom chk-empleado m-0 me-3" type="checkbox" value="${emp.numero_empleado}" id="${idCheck}" data-funciones="${funcionesJSON}" onchange="resaltarFila(this, '${idFila}')" ${typeof periodoCerrado !== 'undefined' && periodoCerrado ? 'disabled' : ''}>
                                <i class="bi bi-person-badge fs-3 text-secondary me-3"></i>
                                <div class="flex-grow-1">
                                    <h6 class="mb-0 fw-bold" style="color: var(--geni-navy);">${emp.nombre_completo}</h6>
                                    <small class="text-muted">${emp.puesto}</small>
                                </div>
                                ${funcionesPreexistentes.length > 0 ? '<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-2"><i class="bi bi-pencil-square"></i> Editable</span>' : '<span class="badge bg-light border text-muted px-2">Nuevo</span>'}
                            </label>
                        `;
                    }
                } catch (error) { console.error("Error consultando empleado:", emp.numero_empleado); }
            }));

            contenedor.innerHTML = htmlLista;

            const checkTodosBtn = document.getElementById('checkTodos');
            if (checkTodosBtn && (disponiblesCount === 0 || (typeof periodoCerrado !== 'undefined' && periodoCerrado))) {
                checkTodosBtn.disabled = true;
            }

            const urlParams = new URLSearchParams(window.location.search);
            const empParaSeleccionar = urlParams.get('emp');
            
            if (empParaSeleccionar) {
                const checkbox = document.querySelector(`input[value="${empParaSeleccionar}"]`);
                if (checkbox && !checkbox.disabled) {
                    checkbox.checked = true;
                    checkbox.dispatchEvent(new Event('change'));
                    
                    Swal.fire({
                        toast: true, position: 'top-end', icon: 'info',
                        title: 'Colaborador seleccionado automáticamente',
                        showConfirmButton: false, timer: 3000
                    });
                }
            }

        } catch (error) {
            document.getElementById('listaEmpleadosDOM').innerHTML = '<div class="p-3 text-danger text-center">Error de conexión o sesión expirada.</div>'; 
        }
    }


function agregarFuncionTemporal() {
    const descripcion = document.getElementById('descripcion').value.trim();

    if(!descripcion) {
        Swal.fire({ icon: 'warning', title: window.DICCIONARIO.alerta_vacio_tit, text: window.DICCIONARIO.alerta_vacio_desc, confirmButtonColor: '#16a34a' }); 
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


function eliminarFuncion(index) {
    Swal.fire({
        title: window.DICCIONARIO.alerta_eliminar_tit,
        text: window.DICCIONARIO.alerta_eliminar_desc,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: `<i class="bi bi-trash-fill me-1"></i> ${window.DICCIONARIO.btn_si_eliminar}`,
        cancelButtonText: window.DICCIONARIO.btn_cancelar
    }).then((result) => {
        if (result.isConfirmed) {
            listaFunciones.splice(index, 1);
            renderizarListaFunciones();
        }
    });
}

function renderizarListaFunciones() {
    const ul = document.getElementById('listaFuncionesVisual');
    document.getElementById('contadorFunciones').innerText = `${listaFunciones.length}`;
    ul.innerHTML = '';
    
    if(listaFunciones.length === 0) {
        ul.innerHTML = `
            <div class="empty-state m-3">
                <i class="bi bi-inbox-fill"></i>
                <h6 class="fw-bold text-dark mb-1">${window.DICCIONARIO.paso3_vacio_titulo}</h6>
                <span class="small">${window.DICCIONARIO.paso3_vacio_desc}</span>
            </div>`;
        return;
    }
    listaFunciones.forEach((obj, index) => {
        ul.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center py-3 px-4 border-bottom">
                <div class="pe-3">
                    <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill mb-2 px-2 py-1">${window.DICCIONARIO.lbl_funcion_num}${index + 1}</span><br>
                    <span style="color: var(--geni-navy); font-weight: 600; font-size:0.95rem;">${obj.descripcion}</span>
                </div>
                <div class="d-flex flex-column gap-2 ms-2">
                    <button class="btn btn-sm btn-light text-success border shadow-sm rounded-circle" style="width:32px; height:32px;" onclick="editarFuncion(${index})" title="Editar"><i class="bi bi-pencil-fill"></i></button>
                    <button class="btn btn-sm btn-light text-danger border shadow-sm rounded-circle" style="width:32px; height:32px;" onclick="eliminarFuncion(${index})" title="Eliminar"><i class="bi bi-trash-fill"></i></button>
                </div>
            </li>
        `;
    });
}

 async function guardarFunciones() {
    const checkboxes = document.querySelectorAll('.chk-empleado:checked');
    const empleados = Array.from(checkboxes).map(chk => chk.value);

    if (empleados.length === 0) {
        Swal.fire({ icon: 'warning', title: window.DICCIONARIO.alerta_falta_emp_tit, text: window.DICCIONARIO.alerta_falta_emp_desc, confirmButtonColor: '#16a34a' }); 
        return;
    }
    if (listaFunciones.length === 0) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.alerta_caja_vacia_tit, text: window.DICCIONARIO.alerta_caja_vacia_desc, confirmButtonColor: '#E88C2C' }); 
        return;
    }

    const usuarioSesion = validarSeguridad(); 
    if(!usuarioSesion) return;

    const paqueteFinal = { 
        num_empleados: empleados, 
        num_jefe: usuarioSesion.numero_empleado,
        objetivos: listaFunciones, 
        plan_desarrollo: [] 
    };
    
    const btnGuardar = document.getElementById('btnGuardarFinal');
    const token = obtenerToken(); 

    const textoOriginal = btnGuardar.innerHTML;
    
    btnGuardar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${window.DICCIONARIO.btn_guardando}`;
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
                icon: 'success', title: window.DICCIONARIO.alerta_exito_tit, text: window.DICCIONARIO.alerta_exito_desc,
                confirmButtonColor: '#16a34a', timer: 2500, showConfirmButton: false
            }).then(() => window.location.replace("lista_funciones.html"));
        } else {
            const resultado = await respuesta.json();
            Swal.fire({ icon: 'error', title: window.DICCIONARIO.alerta_error_tit, text: `Error: ${resultado.mensaje || resultado.error}`, confirmButtonColor: '#1F474E' });
            btnGuardar.innerHTML = textoOriginal; btnGuardar.disabled = false;
        }
    } catch (error) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.alerta_red_tit, text: window.DICCIONARIO.alerta_red_desc, confirmButtonColor: '#1F474E' });
        btnGuardar.innerHTML = textoOriginal; btnGuardar.disabled = false;
    }
}