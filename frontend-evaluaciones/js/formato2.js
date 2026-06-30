/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
const urlParams = new URLSearchParams(window.location.search);
const empleadoID = urlParams.get('emp') || urlParams.get('EMP');
let funcionesAsignadas = [];

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if(!usuario) return;
    
    construirMenuDinamico();
    
    const spanNombre = document.getElementById('nombre_jefe');
    if (spanNombre) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Evaluador';
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${primerNombre}`;
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    document.getElementById('btnGuardar').addEventListener('click', guardarYContinuar);

    if (!empleadoID) { 
        Swal.fire({icon: 'error', title: 'Error', text: window.DICCIONARIO.err_no_emp || 'No se encontró el ID del empleado.'})
            .then(()=> window.location.replace('lista_final.html')); 
        return; 
    }
    
    cargarDatosBasicos();
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    if (funcionesAsignadas.length > 0) {
        pintarFuncionesVisuales();
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarDatosBasicos() {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${empleadoID}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.status === 403) {
            Swal.fire({
                icon: 'error', 
                title: window.DICCIONARIO.err_auth_tit || 'No Autorizado', 
                text: window.DICCIONARIO.err_auth_msg || 'No tienes permiso.', 
                confirmButtonColor: '#E88C2C'
            }).then(() => window.location.replace('lista_final.html'));
            return; 
        }

        if(!res.ok) throw new Error(window.DICCIONARIO.err_red || 'Error de red');
        
        const data = await res.json();
        
        document.getElementById('uiNombre').textContent = data.empleado.nombre_completo;
        document.getElementById('uiPuesto').textContent = data.empleado.puesto;
        document.getElementById('ui_area').textContent = data.empleado.departamento || "Sin Asignar";

        let retardos = null, faltas = null;
        if (data.evaluacion && data.evaluacion.disciplina_retardos !== undefined) {
            retardos = data.evaluacion.disciplina_retardos;
            faltas = data.evaluacion.disciplina_faltas;
        } else if (data.empleado && data.empleado.disciplina_retardos !== undefined) {
            retardos = data.empleado.disciplina_retardos;
            faltas = data.empleado.disciplina_faltas;
        } else if (data.disciplina_retardos !== undefined) {
            retardos = data.disciplina_retardos;
            faltas = data.disciplina_faltas;
        }

        if (retardos !== null && retardos !== undefined) {
            document.getElementById('disc_1').value = retardos.toString();
        }
        if (faltas !== null && faltas !== undefined) {
            document.getElementById('disc_2').value = faltas.toString();
        }

        funcionesAsignadas = data.funciones || [];
        pintarFuncionesVisuales();

    } catch(e) { 
        console.error(e); 
        document.getElementById('tbody_funciones').innerHTML = `<tr><td colspan="3" class="text-center py-4 text-danger fw-bold"><i class="bi bi-x-circle-fill me-2"></i> ${window.DICCIONARIO.err_guardado || 'Error al cargar.'}</td></tr>`;
    }
}

function pintarFuncionesVisuales() {
    const tbodyUI = document.getElementById('tbody_funciones');
    tbodyUI.innerHTML = '';

    if (funcionesAsignadas.length === 0) {
        tbodyUI.innerHTML = `<tr><td colspan="3" class="text-center py-4 text-warning fw-bold"><i class="bi bi-exclamation-triangle-fill me-2"></i> ${window.DICCIONARIO.msg_sin_func || 'No hay funciones asignadas.'}</td></tr>`;
        return;
    }

    funcionesAsignadas.forEach((func, index) => {
        const i = index + 1;
        
        const selectExistente = document.getElementById(`calif_func_${func.id_funcion}`);
        let califGuardada = '';
        if (selectExistente && selectExistente.value !== '') califGuardada = parseInt(selectExistente.value);
        else if (func.calificacion_obtenida !== null && func.calificacion_obtenida !== undefined) califGuardada = func.calificacion_obtenida;

        tbodyUI.innerHTML += `
            <tr>
                <td class="fw-bold align-middle text-center text-muted border-end" style="background-color: #f8fafc;">${i}</td>
                <td class="py-3 px-3 fw-medium" style="color: var(--geni-navy);" id="texto_func_${i}">${func.descripcion_funcion}</td>
                <td class="py-3 px-4 border-start" style="background-color: #f8fafc;">
                    <select class="form-select text-center fw-bold shadow-sm" id="calif_func_${func.id_funcion}">
                        <option value="" ${califGuardada === '' ? 'selected' : ''} disabled hidden>${window.DICCIONARIO.opt_elegir || '- Elegir -'}</option>
                        <option value="0" ${califGuardada === 0 ? 'selected' : ''}>${window.DICCIONARIO.opt_c_no_cumple || '0 - No Cumple'}</option>
                        <option value="1" ${califGuardada === 1 ? 'selected' : ''}>${window.DICCIONARIO.opt_b_parcial || '1 - Cumplimiento Parcial'}</option>
                        <option value="2" ${califGuardada === 2 ? 'selected' : ''}>${window.DICCIONARIO.opt_a_cumple || '2 - Cumple / Supera'}</option>
                    </select>
                </td>
            </tr>
        `;
    });
}

async function guardarYContinuar() {
    const token = obtenerToken(); 
    let faltaLlenar = false;
    
    for (let index = 0; index < funcionesAsignadas.length; index++) {
        const func = funcionesAsignadas[index];
        const selector = document.getElementById(`calif_func_${func.id_funcion}`);
        if (selector.value === "") {
            faltaLlenar = true;
            selector.style.borderColor = "red";
        } else {
            selector.style.borderColor = "#edf2f7"; 
        }
    }
    
    const disc1 = document.getElementById('disc_1');
    const disc2 = document.getElementById('disc_2');
    
    if (disc1.value === "") { faltaLlenar = true; disc1.style.borderColor = "red"; } 
    else { disc1.style.borderColor = "#edf2f7"; }

    if (disc2.value === "") { faltaLlenar = true; disc2.style.borderColor = "red"; } 
    else { disc2.style.borderColor = "#edf2f7"; }

    if (faltaLlenar) {
        Swal.fire({
            icon: 'warning', 
            title: window.DICCIONARIO.warn_incomp_tit || 'Incompleto', 
            text: window.DICCIONARIO.warn_incomp_msg || 'Por favor completa todas las calificaciones.', 
            confirmButtonColor: '#E88C2C'
        });
        return;
    }

    const btnCalcular = document.getElementById('btnGuardar');
    const textoOriginal = btnCalcular.innerHTML;
    btnCalcular.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${window.DICCIONARIO.msg_guardando || 'Guardando...'}`;
    btnCalcular.disabled = true;

    if (funcionesAsignadas.length === 0) {
         const exito = await guardarCalificacionEnBD('total_funcional', 0);
         if(exito) { window.location.href = `formato3.html?emp=${empleadoID}`; } 
         return;
    }

    let sumaFunciones = 0;
    const total = funcionesAsignadas.length;

    for (let index = 0; index < total; index++) {
        const func = funcionesAsignadas[index];
        const calif = parseInt(document.getElementById(`calif_func_${func.id_funcion}`).value);
        sumaFunciones += calif;
        
        try {
            await fetch(`${CONFIG.API_URL}/evaluaciones/funciones/guardar`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ id_funcion: func.id_funcion, calificacion: calif })
            });
        } catch (err) {}
    }

    const avgFunciones = sumaFunciones / total;
    const porcFunciones = (avgFunciones / 2) * 90; 

    const d1 = parseInt(disc1.value);
    const d2 = parseInt(disc2.value);
    const avgDisciplina = (d1 + d2) / 2;
    const porcDisciplina = (avgDisciplina / 2) * 10; 
    
    const granTotal = porcFunciones + porcDisciplina;
    const totalRedondeado = Math.round(granTotal);

    await guardarCalificacionEnBD('disciplina_retardos', d1);
    await guardarCalificacionEnBD('disciplina_faltas', d2);
    const guardadoExitoso = await guardarCalificacionEnBD('total_funcional', totalRedondeado);

    if (guardadoExitoso) {
        window.location.href = `formato3.html?emp=${empleadoID}`;
    } else {
        Swal.fire({icon: 'error', title: 'Error', text: window.DICCIONARIO.err_bd || 'Hubo un error de base de datos.'});
        btnCalcular.innerHTML = textoOriginal;
        btnCalcular.disabled = false;
    }
}

async function guardarCalificacionEnBD(columna, valor) {
    if (!empleadoID) return false;
    
    const usuarioSesion = validarSeguridad();
    if(!usuarioSesion) return false;

    const tokenBD = obtenerToken(); 
    
    try {
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/guardar`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenBD}` },
            body: JSON.stringify({ 
                numero_empleado: empleadoID, 
                num_jefe: usuarioSesion.numero_empleado,
                columna_a_actualizar: columna, 
                calificacion: valor 
            })
        });
        return res.ok;
    } catch (error) { 
        console.error("Error guardando calificación en BD", error); 
        return false; 
    }
}