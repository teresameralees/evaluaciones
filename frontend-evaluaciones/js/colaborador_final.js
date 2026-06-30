/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let calificacionActual = 0;

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    construirMenuDinamico();
    
    const spanNombre = document.getElementById('nav_nombre_colaborador');
    if (spanNombre) {
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${usuario.nombre.split(' ')[0]}`;
    }

    const uiAnio = document.getElementById('ui_anio');
    if (uiAnio) {
        uiAnio.textContent = new Date().getFullYear();
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    cargarResultado(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    actualizarTextoDesempeno(calificacionActual); 
    
    if(document.getElementById('pantalla_carga').classList.contains('d-none') && document.getElementById('contenido_final').innerHTML.includes('bi-award')) {
        mostrarError404();
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarResultado(numEmpleado) {
    try {
        const token = obtenerToken();

        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.status === 404) {
            mostrarError404();
            return;
        }
        
        if (!res.ok) throw new Error("No se pudo cargar la calificación");
        
        const data = await res.json();
        
        calificacionActual = data.empleado.calificacion_final || 0;
        const ptsReto = data.empleado.total_reto || 0;
        const ptsFuncional = data.empleado.total_funcional || 0;
        const ptsCompetencias = data.empleado.total_competencias || 0;
        
        document.getElementById('pantalla_carga').classList.add('d-none');
        document.getElementById('contenido_final').classList.remove('d-none');

        document.getElementById('display_calificacion').textContent = parseFloat(calificacionActual).toFixed(1);
        document.getElementById('puntaje_reto').textContent = parseFloat(ptsReto).toFixed(1);
        document.getElementById('puntaje_funcional').textContent = parseFloat(ptsFuncional).toFixed(1);
        document.getElementById('puntaje_competencias').textContent = parseFloat(ptsCompetencias).toFixed(1);

        const barraCalif = document.getElementById('barra_calificacion');
        setTimeout(() => { barraCalif.style.width = `${calificacionActual}%`; }, 300);

        actualizarTextoDesempeno(calificacionActual);

    } catch (error) {
        console.error(error);
        document.getElementById('pantalla_carga').innerHTML = `<p class="text-danger mt-3">${window.DICCIONARIO.err_conexion}</p>`;
    }
}

function actualizarTextoDesempeno(calificacion) {
    const txtDesempeno = document.getElementById('texto_desempeno');
    if (!txtDesempeno) return; 

    const barraCalif = document.getElementById('barra_calificacion');
    const numCalif = document.getElementById('display_calificacion');

    if (calificacion === 0) {
        txtDesempeno.textContent = window.DICCIONARIO.estado_progreso; 
        txtDesempeno.style.color = "#64748b"; 
        numCalif.style.color = "#64748b";
        barraCalif.style.backgroundColor = "#cbd5e1";
    }
    else if (calificacion >= 90) { 
        txtDesempeno.textContent = window.DICCIONARIO.estado_sobresaliente; 
        txtDesempeno.style.color = "#16a34a"; 
        numCalif.style.color = "#16a34a";
        barraCalif.style.backgroundColor = "#16a34a";
    }
    else if (calificacion >= 80) { 
        txtDesempeno.textContent = window.DICCIONARIO.estado_bueno; 
        txtDesempeno.style.color = "#0284c7"; 
        numCalif.style.color = "#0284c7";
        barraCalif.style.backgroundColor = "#0284c7";
    }
    else if (calificacion >= 70) { 
        txtDesempeno.textContent = window.DICCIONARIO.estado_esperado; 
        txtDesempeno.style.color = "#d97706"; 
        numCalif.style.color = "#d97706";
        barraCalif.style.backgroundColor = "#d97706";
    }
    else { 
        txtDesempeno.textContent = window.DICCIONARIO.estado_oportunidad; 
        txtDesempeno.style.color = "#dc2626"; 
        numCalif.style.color = "#dc2626";
        barraCalif.style.backgroundColor = "#dc2626";
    }
}

function mostrarError404() {
    document.getElementById('pantalla_carga').classList.add('d-none');
    const contenido = document.getElementById('contenido_final');
    contenido.classList.remove('d-none');
    
    contenido.innerHTML = `
        <div class="text-center text-muted" style="padding: 50px 20px;">
            <i class="bi bi-award fs-1 opacity-25 d-block mb-3"></i>
            <h4 class="fw-bold text-dark">${window.DICCIONARIO.err_no_eval_tit || 'Sin Evaluación'}</h4>
            <p class="fst-italic mt-2">${window.DICCIONARIO.err_no_eval_desc || 'Aún no tienes resultados.'}</p>
        </div>`;
}