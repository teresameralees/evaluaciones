/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
const urlParams = new URLSearchParams(window.location.search);
const empleadoID = urlParams.get('emp') || urlParams.get('EMP');

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    construirMenuDinamico();

    if (!empleadoID) { 
        Swal.fire({
            icon: 'error', 
            title: 'Error', 
            text: window.DICCIONARIO.err_no_emp || 'No se encontró el ID del empleado.'
        }).then(()=> window.location.replace('lista_final.html'));
        return; 
    }
    
    const spanNombre = document.getElementById('nombre_jefe');
    if (spanNombre) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Evaluador';
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${primerNombre}`;
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    document.getElementById('btnGuardar').addEventListener('click', guardarYContinuar);

    cargarDatosBasicos(usuario);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarDatosBasicos(usuario) {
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
            }).then(() => { window.location.replace('lista_final.html'); });
            return; 
        }

        if (!res.ok) throw new Error(window.DICCIONARIO.err_red || 'Error de conexión');
          
        const data = await res.json();
        
        if(data && data.empleado) {
            document.getElementById('uiNombre').textContent = data.empleado.nombre_completo;
            document.getElementById('uiPuesto').textContent = data.empleado.puesto;
            document.getElementById('uiArea').textContent = data.empleado.departamento || "No especificado";
        }

        const resCompetencias = await fetch(`${CONFIG.API_URL}/evaluaciones/anuales/${empleadoID}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (resCompetencias.ok) {
            const dataComp = await resCompetencias.json();
            
            if (dataComp) {
                if(dataComp.comp_1 !== undefined && dataComp.comp_1 !== null) document.getElementById('comp_1').value = dataComp.comp_1;
                if(dataComp.comp_2 !== undefined && dataComp.comp_2 !== null) document.getElementById('comp_2').value = dataComp.comp_2;
                if(dataComp.comp_3 !== undefined && dataComp.comp_3 !== null) document.getElementById('comp_3').value = dataComp.comp_3;
                if(dataComp.comp_4 !== undefined && dataComp.comp_4 !== null) document.getElementById('comp_4').value = dataComp.comp_4;
                if(dataComp.comp_5 !== undefined && dataComp.comp_5 !== null) document.getElementById('comp_5').value = dataComp.comp_5;
                if(dataComp.comp_6 !== undefined && dataComp.comp_6 !== null) document.getElementById('comp_6').value = dataComp.comp_6;
                if(dataComp.comp_7 !== undefined && dataComp.comp_7 !== null) document.getElementById('comp_7').value = dataComp.comp_7;
            }
        }
    } catch(e) {
        Swal.fire({icon: 'error', title: 'Error', text: window.DICCIONARIO.err_conexion || 'Error de conexión. Revisa tu internet.'});
    }
}

async function guardarYContinuar() {
    if (!empleadoID) return false;
    
    const tokenActual = obtenerToken();
    let sumaTotal = 0;
    let faltaLlenar = false;
    let valoresComp = {};

    for(let i = 1; i <= 7; i++) {
        const selectDom = document.getElementById(`comp_${i}`);
        const valorSeleccionado = selectDom.value; 

        if(valorSeleccionado === "") {
            faltaLlenar = true;
            selectDom.classList.add('border-danger', 'border-2');
            continue;
        } else {
            selectDom.classList.remove('border-danger', 'border-2');
        }

        let valorNumerico = 0;
        if (valorSeleccionado === "A" || valorSeleccionado === "4") valorNumerico = 110; 
        else if (valorSeleccionado === "B" || valorSeleccionado === "3") valorNumerico = 100;
        else if (valorSeleccionado === "C" || valorSeleccionado === "2") valorNumerico = 80; 
        else if (valorSeleccionado === "D" || valorSeleccionado === "1") valorNumerico = 0; 
        
        sumaTotal += valorNumerico;
        valoresComp[`c${i}`] = valorSeleccionado; 
    }

    if (faltaLlenar) {
        Swal.fire({ 
            icon: 'warning', 
            title: window.DICCIONARIO.warn_incomp_tit || 'Incompleto', 
            text: window.DICCIONARIO.warn_incomp_msg || 'Faltan calificaciones por asignar.', 
            confirmButtonColor: '#E88C2C' 
        });
        return;
    }

    const usuarioSesion = validarSeguridad();
    if (!usuarioSesion) return;
    
    const porcentaje = Math.round(sumaTotal / 7);

    const btnCalcular = document.getElementById('btnGuardar');
    const textoOriginal = btnCalcular.innerHTML;
    btnCalcular.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${window.DICCIONARIO.msg_guardando || 'Guardando...'}`;
    btnCalcular.disabled = true;

    try {
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/guardar_f3`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenActual}` 
            },
            body: JSON.stringify({ 
                num_jefe: usuarioSesion.numero_empleado,
                numero_empleado: empleadoID, 
                total: porcentaje,
                c1: valoresComp.c1, c2: valoresComp.c2, c3: valoresComp.c3,
                c4: valoresComp.c4, c5: valoresComp.c5, c6: valoresComp.c6, c7: valoresComp.c7
            })
        });
        
        if(res.ok) {
            await fetch(`${CONFIG.API_URL}/evaluaciones/calcular-total/${empleadoID}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${tokenActual}` }
            });

            window.location.href = `formato5.html?emp=${empleadoID}`; 
        } else {
            const errorInfo = await res.json();
            Swal.fire({
                icon: 'error', 
                title: 'Error', 
                text: errorInfo.mensaje || window.DICCIONARIO.err_bd || 'No se pudo guardar la evaluación en la base de datos.'
            });
            btnCalcular.innerHTML = textoOriginal;
            btnCalcular.disabled = false;
        }
    } catch(e) { 
        Swal.fire({
            icon: 'error', 
            title: 'Error', 
            text: window.DICCIONARIO.err_conexion || 'Hubo un error de conexión.'
        }); 
        btnCalcular.innerHTML = textoOriginal;
        btnCalcular.disabled = false;
    }
}