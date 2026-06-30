/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
const urlParams = new URLSearchParams(window.location.search);
const empleadoID = urlParams.get('emp') || urlParams.get('EMP');

let retosArr = [];
let funcionesArr = [];

/** ==========================================
 * INICIALIZACIÓN
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    construirMenuDinamico();
    
    const spanNombre = document.getElementById('nombre_jefe');
    if (spanNombre) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Líder';
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${primerNombre}`;
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    document.getElementById('btnSiguiente').addEventListener('click', avanzarPaso2);
    document.getElementById('btnRegresarPaso1').addEventListener('click', regresarPaso1);
    document.getElementById('btnAgregarReto').addEventListener('click', agregarReto);
    document.getElementById('btnAgregarFuncion').addEventListener('click', agregarFuncion);
    document.getElementById('btnGuardarGlobal').addEventListener('click', guardarPlaneacionCompleta);

    document.getElementById('lista_retos_dom').addEventListener('click', (e) => {
        const btnEdit = e.target.closest('.btn-edit-reto');
        const btnDel = e.target.closest('.btn-del-reto');
        if (btnEdit) editarReto(btnEdit.getAttribute('data-index'));
        if (btnDel) eliminarReto(btnDel.getAttribute('data-index'));
    });

    document.getElementById('lista_funciones_dom').addEventListener('click', (e) => {
        const btnEdit = e.target.closest('.btn-edit-func');
        const btnDel = e.target.closest('.btn-del-func');
        if (btnEdit) editarFuncion(btnEdit.getAttribute('data-index'));
        if (btnDel) eliminarFuncion(btnDel.getAttribute('data-index'));
    });

    if (!empleadoID) { 
        Swal.fire({icon: 'error', title: 'Error', text: window.DICCIONARIO.err_no_emp || 'Falta ID'})
            .then(()=> window.location.replace('lista_final.html'));
        return; 
    }
    
    document.getElementById('ui_num_empleado').textContent = empleadoID;
    actualizarPlaceholders();
    cargarDatosBasicosEmpleado(empleadoID);
    verificarBloqueoRH();
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    actualizarPlaceholders();
    pintarRetos();
    pintarFunciones();
    verificarBloqueoRH();
});

function actualizarPlaceholders() {
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    const rDesc = document.getElementById('r_desc');
    const rKpi = document.getElementById('r_kpi');
    const rPeso = document.getElementById('r_peso');
    const fDesc = document.getElementById('f_desc');

    if (rDesc) rDesc.placeholder = window.DICCIONARIO.ph_r_desc || 'Ej. Reducir defectos...';
    if (rKpi) rKpi.placeholder = window.DICCIONARIO.ph_r_kpi || 'Ej. Resultado KPI...';
    if (rPeso) rPeso.placeholder = window.DICCIONARIO.ph_r_peso || '0-100';
    if (fDesc) fDesc.placeholder = window.DICCIONARIO.ph_f_desc || 'Ej. Procesar nómina...';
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
            
            if (config.planeacion_bloqueada) {
                document.getElementById('r_desc').disabled = true;
                document.getElementById('r_kpi').disabled = true;
                document.getElementById('r_peso').disabled = true;
                document.getElementById('f_desc').disabled = true;
                
                const btnGuardar = document.getElementById('btnGuardarGlobal');
                if (btnGuardar) btnGuardar.style.display = 'none';
                
                document.getElementById('btnAgregarReto').style.display = 'none';
                document.getElementById('btnAgregarFuncion').style.display = 'none';
                
                const bannerInfo = document.querySelector('.alert.border-0.shadow-sm');
                if (bannerInfo) {
                    bannerInfo.style.backgroundColor = "#fff5f5";
                    bannerInfo.style.borderLeft = "5px solid #dc3545";
                    bannerInfo.innerHTML = `
                        <i class="bi bi-lock-fill fs-2 me-3 mt-1 text-danger"></i>
                        <div>
                            <strong class="d-block mb-1 fs-5 text-danger">${window.DICCIONARIO.rh_bloqueado_tit || 'Bloqueado'}</strong>
                            <span class="text-muted">${window.DICCIONARIO.rh_bloqueado_msg || 'Recursos Humanos ha cerrado el sistema.'}</span>
                        </div>`;
                }
            }
        }
    } catch(e) { console.error("Error al verificar bloqueo", e); }
}

async function cargarDatosBasicosEmpleado(numEmpleado) {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.status === 403) {
            Swal.fire({
                icon: 'error', title: window.DICCIONARIO.err_auth_tit || 'Error', text: window.DICCIONARIO.err_auth_msg || 'Sin permiso', confirmButtonColor: '#E88C2C'
            }).then(() => { window.location.replace('lista_final.html'); });
            return; 
        }

        if (res.ok) {
            const data = await res.json();
            document.getElementById('ui_nombre_empleado').textContent = data.empleado.nombre_completo;

            if (data.objetivos && data.objetivos.length > 0) {
                retosArr = data.objetivos.map(obj => ({ descripcion: obj.descripcion, kpi: obj.kpi_medicion, peso: obj.peso_porcentual }));
                pintarRetos(); 
            }
            if (data.funciones && data.funciones.length > 0) {
                funcionesArr = data.funciones.map(func => ({ descripcion: func.descripcion_funcion }));
                pintarFunciones(); 
            }
        } else {
            document.getElementById('ui_nombre_empleado').textContent = window.DICCIONARIO.txt_colab_nuevo || 'Nuevo';
        }
    } catch (e) { console.error(e); }
}

function avanzarPaso2() {
    const sumaRetos = retosArr.reduce((acc, curr) => acc + curr.peso, 0);
    if (sumaRetos !== 100) {
        Swal.fire({
            icon: 'warning', title: window.DICCIONARIO.warn_mate_tit, 
            text: `${window.DICCIONARIO.warn_mate_msg} ${sumaRetos}%.`, confirmButtonColor: '#0C8382'
        });
        return;
    }

    document.getElementById('pantalla_retos').classList.add('d-none');
    document.getElementById('pantalla_funciones').classList.remove('d-none');

    document.getElementById('indicador_paso1').classList.replace('btn-primary', 'btn-success');
    document.getElementById('indicador_paso1').innerHTML = '<i class="bi bi-check-lg"></i>';
    
    document.getElementById('indicador_paso2').classList.replace('btn-secondary', 'btn-success');
    document.getElementById('indicador_paso2').classList.remove('opacity-50');
    document.getElementById('texto_paso2').classList.replace('text-secondary', 'text-success');
    document.getElementById('texto_paso2').classList.remove('opacity-50');
}

function regresarPaso1() {
    document.getElementById('pantalla_funciones').classList.add('d-none');
    document.getElementById('pantalla_retos').classList.remove('d-none');

    document.getElementById('indicador_paso1').classList.replace('btn-success', 'btn-primary');
    document.getElementById('indicador_paso1').innerHTML = '1';
    
    document.getElementById('indicador_paso2').classList.replace('btn-success', 'btn-secondary');
    document.getElementById('indicador_paso2').classList.add('opacity-50');
    document.getElementById('texto_paso2').classList.replace('text-success', 'text-secondary');
    document.getElementById('texto_paso2').classList.add('opacity-50');
}

function agregarReto() {
    const desc = document.getElementById('r_desc').value.trim();
    const kpi = document.getElementById('r_kpi').value.trim();
    const peso = parseFloat(document.getElementById('r_peso').value);

    if (!desc || !kpi || isNaN(peso) || peso <= 0) {
        Swal.fire({icon: 'warning', title: window.DICCIONARIO.warn_vacios_tit, text: window.DICCIONARIO.warn_vacios_msg_reto});
        return;
    }

    const sumaActual = retosArr.reduce((acc, curr) => acc + curr.peso, 0);
    if (sumaActual + peso > 100) {
        Swal.fire({icon: 'error', title: window.DICCIONARIO.err_excede_tit, text: `${window.DICCIONARIO.err_excede_msg} ${100 - sumaActual}% ${window.DICCIONARIO.err_excede_msg2}`});
        return;
    }

    retosArr.push({ descripcion: desc, kpi: kpi, peso: peso });
    document.getElementById('r_desc').value = ''; document.getElementById('r_kpi').value = ''; document.getElementById('r_peso').value = '';
    pintarRetos();
}

function editarReto(index) {
    document.getElementById('r_desc').value = retosArr[index].descripcion;
    document.getElementById('r_kpi').value = retosArr[index].kpi;
    document.getElementById('r_peso').value = retosArr[index].peso;
    eliminarReto(index);
    document.getElementById('r_desc').focus();
}

function eliminarReto(index) {
    retosArr.splice(index, 1);
    pintarRetos();
}

function pintarRetos() {
    const ul = document.getElementById('lista_retos_dom');
    ul.innerHTML = '';
    let suma = 0;

    if (retosArr.length === 0) {
        ul.innerHTML = `<div class="text-center p-4 text-muted small"><i class="bi bi-inbox fs-3 d-block mb-1 opacity-50"></i> ${window.DICCIONARIO.msg_sin_retos || 'Sin retos'}</div>`;
    } else {
        retosArr.forEach((reto, index) => {
            suma += reto.peso;
            ul.innerHTML += `
                <li class="list-group-item d-flex justify-content-between align-items-center py-3 bg-light">
                    <div>
                        <span class="badge bg-primary rounded-pill me-2">${reto.peso}%</span>
                        <strong>${reto.kpi}</strong>
                        <div class="small text-muted mt-1" style="max-width: 250px;">${reto.descripcion}</div>
                    </div>
                    <div class="d-flex gap-2">
                        <button class="btn btn-sm btn-outline-primary border-0 btn-edit-reto" data-index="${index}"><i class="bi bi-pencil-fill"></i></button>
                        <button class="btn btn-sm btn-outline-danger border-0 btn-del-reto" data-index="${index}"><i class="bi bi-trash-fill"></i></button>
                    </div>
                </li>
            `;
        });
    }

    const barra = document.getElementById('ui_barra_retos');
    const textoSuma = document.getElementById('ui_suma_retos');
    
    barra.style.width = `${suma}%`;
    barra.textContent = `${suma}%`;
    
    if (suma === 100) {
        barra.classList.replace('bg-primary', 'bg-success');
        textoSuma.textContent = window.DICCIONARIO.msg_100_alcanzado || '¡Suma perfecta!';
        textoSuma.classList.replace('text-danger', 'text-success');
    } else {
        barra.classList.replace('bg-success', 'bg-primary');
        textoSuma.textContent = `${window.DICCIONARIO.msg_falta || 'Falta'} ${100 - suma}%`;
        textoSuma.classList.replace('text-success', 'text-danger');
    }
}

function agregarFuncion() {
    const desc = document.getElementById('f_desc').value.trim();
    if (!desc) { Swal.fire({icon: 'warning', title: window.DICCIONARIO.warn_vacios_tit, text: window.DICCIONARIO.warn_vacios_msg_func}); return; }
    funcionesArr.push({ descripcion: desc });
    document.getElementById('f_desc').value = '';
    pintarFunciones();
}

function editarFuncion(index) {
    document.getElementById('f_desc').value = funcionesArr[index].descripcion;
    eliminarFuncion(index);
    document.getElementById('f_desc').focus();
}

function eliminarFuncion(index) {
    funcionesArr.splice(index, 1);
    pintarFunciones();
}

function pintarFunciones() {
    const ul = document.getElementById('lista_funciones_dom');
    ul.innerHTML = '';
    if (funcionesArr.length === 0) {
        ul.innerHTML = `<div class="text-center p-4 text-muted small"><i class="bi bi-inbox fs-3 d-block mb-1 opacity-50"></i> ${window.DICCIONARIO.msg_sin_func || 'Sin funciones'}</div>`;
    } else {
        funcionesArr.forEach((func, index) => {
            ul.innerHTML += `
                <li class="list-group-item d-flex justify-content-between align-items-center py-3 bg-light">
                    <div class="pe-3">
                        <i class="bi bi-check-circle-fill text-success me-2"></i>
                        <span class="small fw-medium">${func.descripcion}</span>
                    </div>
                    <div class="d-flex gap-2">
                        <button class="btn btn-sm btn-outline-primary border-0 btn-edit-func" data-index="${index}"><i class="bi bi-pencil-fill"></i></button>
                        <button class="btn btn-sm btn-outline-danger border-0 btn-del-func" data-index="${index}"><i class="bi bi-trash-fill"></i></button>
                    </div>
                </li>
            `;
        });
    }
}

async function guardarPlaneacionCompleta() {
    if (funcionesArr.length === 0) {
        Swal.fire({icon: 'warning', title: window.DICCIONARIO.warn_faltan_func_tit, text: window.DICCIONARIO.warn_faltan_func_msg});
        return;
    }

    const token = obtenerToken();
    const usuarioSesion = validarSeguridad();
    if (!usuarioSesion) return;

    const paqueteData = {
        num_empleados: [empleadoID], 
        num_jefe: usuarioSesion.numero_empleado,
        retos: retosArr,
        funciones: funcionesArr
    };

    const btnGuardar = document.getElementById('btnGuardarGlobal');
    const textoOriginal = btnGuardar.innerHTML;
    btnGuardar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${window.DICCIONARIO.msg_guardando}`;
    btnGuardar.disabled = true;

    try {
        const respuesta = await fetch(`${CONFIG.API_URL}/evaluaciones/planeacion/guardar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(paqueteData)
        });

        if (respuesta.ok) {
            Swal.fire({
                icon: 'success', title: window.DICCIONARIO.exito_tit, text: window.DICCIONARIO.exito_msg, confirmButtonColor: '#0C8382'
            }).then(() => {
                window.location.replace('dashboard_Objetivos.html');
            });
        } else {
            const res = await respuesta.json();
            Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_servidor, text: res.mensaje });
            btnGuardar.innerHTML = textoOriginal;
            btnGuardar.disabled = false;
        }
    } catch (error) {
        Swal.fire({ icon: 'error', title: window.DICCIONARIO.err_red, text: window.DICCIONARIO.err_red_msg });
        btnGuardar.innerHTML = textoOriginal;
        btnGuardar.disabled = false;
    }
}