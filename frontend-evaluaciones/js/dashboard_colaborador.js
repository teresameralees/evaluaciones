/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let nivelFaseActual = 0; 
let datosUsuarioActual = null; 

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    datosUsuarioActual = usuario.numero_empleado;
    construirMenuDinamico();
    
    const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Colaborador';
    
    const spanNombre = document.getElementById('nav_nombre_colaborador');
    if (spanNombre) {
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${primerNombre}`;
    }

    const uiNombreGrande = document.getElementById('ui_nombre_grande');
    if (uiNombreGrande) {
        uiNombreGrande.textContent = primerNombre;
    }
    
    const uiAnio = document.getElementById('ui_anio');
    if (uiAnio) {
        uiAnio.textContent = new Date().getFullYear();
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    cargarMiExpediente(datosUsuarioActual);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    if (nivelFaseActual > 0) {
        actualizarBadgesVisuales();
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarMiExpediente(numEmpleado) {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        document.getElementById('pantalla_carga').classList.add('d-none');

        if (!res.ok) {
            if (res.status === 404) {
                document.getElementById('pantalla_vacia').classList.remove('d-none');
            } else {
                throw new Error("Acceso denegado o sesión caducada");
            }
            return;
        }

        const data = await res.json();
        document.getElementById('pantalla_dashboard').classList.remove('d-none');

        const fase = data.empleado.fase_actual;
        const nivelesFase = { 'Planeacion': 1, 'Seguimiento': 2, 'Revision Final': 3, 'Completado': 4 };
        nivelFaseActual = nivelesFase[fase] || 0;

        actualizarBadgesVisuales();
        asignarComportamientoTarjetas();

    } catch (error) {
        console.error("Error:", error);
        Swal.fire({
            icon: 'error', 
            title: window.DICCIONARIO.alerta_err_tit || 'Error de Conexión', 
            text: window.DICCIONARIO.alerta_err_msg || 'No se pudo cargar la información.'
        }).then(() => window.location.replace('login.html'));
    }
}

function actualizarBadgesVisuales() {
    if (nivelFaseActual === 0) return; 

    const txtDisponible = window.DICCIONARIO.badge_disponible || 'Disponible';
    const txtBloqueado = window.DICCIONARIO.badge_bloqueado || 'Bloqueado';

    const badgeMetas = document.getElementById('badge_metas');
    const iconMetas = document.getElementById('icon_metas');
    const tarjetaMetas = document.getElementById('tarjeta_metas');
    
    if (nivelFaseActual >= 1) {
        tarjetaMetas.classList.replace('locked', 'active');
        badgeMetas.className = 'status-badge bg-success bg-opacity-10 text-success border border-success border-opacity-25';
        badgeMetas.innerHTML = `<i class="bi bi-unlock-fill me-1"></i> <span class="badge-text">${txtDisponible}</span>`;
        iconMetas.className = 'module-icon bg-teal-light';
    } else {
        badgeMetas.innerHTML = `<i class="bi bi-lock-fill me-1"></i> <span class="badge-text">${txtBloqueado}</span>`;
    }

    const badgeSeg = document.getElementById('badge_seguimiento');
    const iconSeg = document.getElementById('icon_seguimiento');
    const tarjetaSeg = document.getElementById('tarjeta_seguimiento');
    
    if (nivelFaseActual >= 2) {
        tarjetaSeg.classList.replace('locked', 'active');
        badgeSeg.className = 'status-badge bg-success bg-opacity-10 text-success border border-success border-opacity-25';
        badgeSeg.innerHTML = `<i class="bi bi-unlock-fill me-1"></i> <span class="badge-text">${txtDisponible}</span>`;
        iconSeg.className = 'module-icon bg-blue-light';
    } else {
        badgeSeg.innerHTML = `<i class="bi bi-lock-fill me-1"></i> <span class="badge-text">${txtBloqueado}</span>`;
    }

    const badgeFin = document.getElementById('badge_final');
    const iconFin = document.getElementById('icon_final');
    const tarjetaFin = document.getElementById('tarjeta_final');
    
    if (nivelFaseActual >= 3) {
        tarjetaFin.classList.replace('locked', 'active');
        badgeFin.className = 'status-badge bg-success bg-opacity-10 text-success border border-success border-opacity-25';
        badgeFin.innerHTML = `<i class="bi bi-unlock-fill me-1"></i> <span class="badge-text">${txtDisponible}</span>`;
        iconFin.className = 'module-icon bg-orange-light';
    } else {
        badgeFin.innerHTML = `<i class="bi bi-lock-fill me-1"></i> <span class="badge-text">${txtBloqueado}</span>`;
    }
}

function asignarComportamientoTarjetas() {
    const tarjetaMetas = document.getElementById('tarjeta_metas');
    const tarjetaSeg = document.getElementById('tarjeta_seguimiento');
    const tarjetaFin = document.getElementById('tarjeta_final');

    const titBloqueado = window.DICCIONARIO.alerta_bloq_tit || 'Aún no disponible';

    tarjetaMetas.addEventListener('click', () => {
        if (nivelFaseActual >= 1) window.location.href = 'colaborador_metas.html';
        else Swal.fire({icon: 'warning', title: titBloqueado, text: window.DICCIONARIO.alerta_metas_msg || 'Tu jefe aún no ha cerrado esta etapa.', confirmButtonColor: '#1F474E'});
    });

    tarjetaSeg.addEventListener('click', () => {
        if (nivelFaseActual >= 2) window.location.href = 'colaborador_seguimiento.html'; 
        else Swal.fire({icon: 'warning', title: titBloqueado, text: window.DICCIONARIO.alerta_seg_msg || 'Tu jefe debe completar la asignación primero.', confirmButtonColor: '#1F474E'});
    });

    tarjetaFin.addEventListener('click', () => {
        if (nivelFaseActual >= 3) window.location.href = 'colaborador_final.html';
        else Swal.fire({icon: 'warning', title: titBloqueado, text: window.DICCIONARIO.alerta_fin_msg || 'Esta etapa se habilitará a fin de año.', confirmButtonColor: '#1F474E'});
    });
}