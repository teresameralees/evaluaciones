/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let miEquipoGlobal = [];
let equipoFiltradoActual = [];
let filtroActivo = null;
let chartInstance = null;
let primerNombreGlobal = 'Líder';

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    construirMenuDinamico();
    
    primerNombreGlobal = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Líder';
    document.getElementById('nombre_jefe').innerHTML = `<i class="bi bi-person-circle me-1 opacity-75"></i> ${primerNombreGlobal}`;
    document.getElementById('texto_bienvenida').textContent = `${window.DICCIONARIO.tit_hola || '¡Hola'} ${primerNombreGlobal}!`;
    document.getElementById('ui_anio').textContent = new Date().getFullYear();

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    const buscador = document.getElementById('buscadorEquipo');
    if (buscador) {
        buscador.addEventListener('input', buscarEmpleado);
    }

    cargarDatosDashboard(usuario.numero_empleado);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    document.getElementById('texto_bienvenida').textContent = `${window.DICCIONARIO.tit_hola || '¡Hola'} ${primerNombreGlobal}!`;
    if (equipoFiltradoActual.length > 0) pintarTabla(equipoFiltradoActual);
    if (miEquipoGlobal.length > 0) dibujarCampanaGauss(miEquipoGlobal);
});

/** ==========================================
 * FUNCIONES DE BÚSQUEDA
 * ========================================== */
function buscarEmpleado(event) {
    const texto = event.target.value.toLowerCase().trim();
    if (!texto) {
        if (filtroActivo) {
            filtrarTablaPorKpi(filtroActivo); 
        } else {
            equipoFiltradoActual = miEquipoGlobal;
            pintarTabla(miEquipoGlobal);
        }
        return;
    }
    const resultadosBusqueda = miEquipoGlobal.filter(emp => {
        const nombre = emp.nombre_completo ? emp.nombre_completo.toLowerCase() : "";
        const numero = emp.numero_empleado ? emp.numero_empleado.toString() : "";
        
        return nombre.includes(texto) || numero.includes(texto);
    });
    pintarTabla(resultadosBusqueda);
}

/** ==========================================
 * LÓGICA DE DATOS Y KPIS
 * ========================================== */
async function cargarDatosDashboard(numJefe) {
    try {
        const token = obtenerToken();
        const res = await fetch(`${CONFIG.API_URL}/gerente/mi-equipo/${numJefe}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!res.ok) throw new Error("Error al cargar datos");
        
        miEquipoGlobal = await res.json();
        equipoFiltradoActual = miEquipoGlobal;
        
        actualizarKPIs();
        dibujarCampanaGauss(miEquipoGlobal);
        
        document.getElementById('card_todos').addEventListener('click', () => filtrarTablaPorKpi('todos'));
        document.getElementById('card_pendientes').addEventListener('click', () => filtrarTablaPorKpi('pendientes'));
        document.getElementById('card_evaluados').addEventListener('click', () => filtrarTablaPorKpi('evaluados'));
        document.getElementById('card_sobresalientes').addEventListener('click', () => filtrarTablaPorKpi('sobresalientes'));

        pintarTabla(miEquipoGlobal);

    } catch (error) {
        console.error("Error al cargar datos:", error);
    }
}

function actualizarKPIs() {
    let pendientes = 0, sumaCalificaciones = 0, conCalificacion = 0, sobresalientes = 0;

    miEquipoGlobal.forEach(emp => {
        if (emp.fase_actual !== 'Completado') pendientes++;
        if (emp.calificacion_final && emp.calificacion_final > 0) {
            sumaCalificaciones += parseFloat(emp.calificacion_final);
            conCalificacion++;
            if (emp.calificacion_final >= 90) sobresalientes++;
        }
    });

    const promedio = conCalificacion > 0 ? (sumaCalificaciones / conCalificacion).toFixed(1) : 0;
    
    document.getElementById('kpi_total_equipo').textContent = miEquipoGlobal.length;
    document.getElementById('kpi_pendientes').textContent = pendientes;
    document.getElementById('kpi_promedio').textContent = promedio > 0 ? `${promedio}%` : '-';
    document.getElementById('kpi_sobresalientes').textContent = sobresalientes;
}

/** ==========================================
 * TABLAS Y FILTROS
 * ========================================== */
function filtrarTablaPorKpi(filtro) {
    const contenedorTabla = document.getElementById('contenedor_tabla');
    const tarjeta = document.getElementById('card_' + filtro);
    
    if (tarjeta.classList.contains('kpi-activa')) {
        tarjeta.classList.remove('kpi-activa');
        contenedorTabla.classList.add('d-none');
        filtroActivo = null;
        equipoFiltradoActual = miEquipoGlobal;
    } else {
    
        document.querySelectorAll('.kpi-interactive').forEach(el => el.classList.remove('kpi-activa'));
        tarjeta.classList.add('kpi-activa');
        contenedorTabla.classList.remove('d-none');
        filtroActivo = filtro;

        if (filtro === 'pendientes') equipoFiltradoActual = miEquipoGlobal.filter(e => e.fase_actual !== 'Completado');
        else if (filtro === 'evaluados') equipoFiltradoActual = miEquipoGlobal.filter(e => e.calificacion_final > 0);
        else if (filtro === 'sobresalientes') equipoFiltradoActual = miEquipoGlobal.filter(e => e.calificacion_final >= 90);
        else equipoFiltradoActual = miEquipoGlobal;
    }

    const buscador = document.getElementById('buscadorEquipo');
    if (buscador) buscador.value = '';
    pintarTabla(equipoFiltradoActual);
}

function pintarTabla(datos) {
    const tbody = document.getElementById('tabla_equipo');
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    if (!tbody) return;
    
    tbody.innerHTML = '';

    if (datos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-muted"><i class="bi bi-inbox fs-4 d-block mb-2 text-secondary"></i>${window.DICCIONARIO.msg_sin_resultados || 'No se encontraron resultados.'}</td></tr>`;
        return;
    }

    datos.forEach(emp => {
        let badgeFase = 'bg-secondary';
        if (emp.fase_actual === 'Completado') badgeFase = 'bg-success';
        else if (emp.fase_actual !== 'Sin Iniciar') badgeFase = 'bg-warning text-dark';

        const calif = (emp.calificacion_final && emp.calificacion_final > 0) ? `${parseFloat(emp.calificacion_final).toFixed(1)}%` : '-';
        
        let textoBoton = emp.fase_actual === 'Completado' ? (window.DICCIONARIO.btn_ver || 'Ver') : (window.DICCIONARIO.btn_continuar || 'Continuar');
        let colorBoton = emp.fase_actual === 'Completado' ? 'btn-outline-success' : 'btn-outline-primary';

        let faseTrad = emp.fase_actual || 'Sin Iniciar';
        if (lang === 'en') {
            if (faseTrad === 'Completado') faseTrad = 'Ready';
            else if (faseTrad === 'Sin Iniciar') faseTrad = 'Not Started';
            else if (faseTrad) faseTrad = 'In Progress';
        }

        tbody.innerHTML += `
            <tr>
                <td class="px-4 py-3">
                    <div class="fw-bold" style="color: var(--geni-navy);">${emp.nombre_completo}</div>
                    <div class="small text-muted">${emp.numero_empleado} | ${emp.puesto || ''}</div>
                </td>
                <td class="px-4 py-3 align-middle text-center">
                    <span class="badge ${badgeFase} bg-opacity-10 border rounded-pill px-3 py-1 text-dark">${faseTrad}</span>
                </td>
                <td class="px-4 py-3 align-middle text-center fw-bold text-secondary">${calif}</td>
                <td class="px-4 py-3 align-middle text-center">
                    <button class="btn btn-sm ${colorBoton} rounded-pill fw-bold" onclick="redirigirEmpleado('${emp.fase_actual}', '${emp.numero_empleado}')">
                        ${textoBoton} <i class="bi bi-arrow-right"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

function redirigirEmpleado(faseActual, numEmpleado) {
    if (!faseActual || faseActual === 'Sin Iniciar' || faseActual === 'Planeacion') {
        window.location.href = `dashboard_Objetivos.html?emp=${numEmpleado}`;
    } else if (faseActual === 'Revision Medio Año' || faseActual === 'Seguimiento') {
        window.location.href = `seguimiento.html?emp=${numEmpleado}`;
    } else {
        window.location.href = `lista_final.html`; 
    }
}

/** ==========================================
 * GRÁFICAS (Chart.js)
 * ========================================== */
function dibujarCampanaGauss(equipo) {
    const canvas = document.getElementById('graficaDistribucion');
    const lang = localStorage.getItem('idiomaGeNI') || 'es';
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let contadores = { 'D (<70)': 0, 'C (71-84)': 0, 'B (85-99)': 0, 'A (100+)': 0 };
    equipo.forEach(emp => {
        const calif = parseFloat(emp.calificacion_final || 0);
        if (calif > 0) { 
            if (calif <= 70) contadores['D (<70)']++;
            else if (calif <= 84) contadores['C (71-84)']++;
            else if (calif < 100) contadores['B (85-99)']++;
            else contadores['A (100+)']++;
        }
    });

    const dataVisual = Object.values(contadores);
    const hayDatos = dataVisual.some(val => val > 0);

    if (chartInstance) chartInstance.destroy();

    const lblDataset = hayDatos ? (lang === 'en' ? 'Employees' : 'Empleados') : (lang === 'en' ? 'No data' : 'Sin datos');

    chartInstance = new Chart(ctx, {
        type: 'line', 
        data: {
            labels: Object.keys(contadores),
            datasets: [{
                label: lblDataset,
                data: dataVisual, 
                borderColor: 'rgba(0, 130, 138, 1)', 
                backgroundColor: 'rgba(0, 130, 138, 0.2)', 
                borderWidth: 3, fill: true, tension: 0.4, 
                pointBackgroundColor: ['rgba(220, 38, 38, 1)', 'rgba(245, 158, 11, 1)', 'rgba(0, 130, 138, 1)', 'rgba(22, 163, 74, 1)'],
                pointBorderColor: '#fff', pointBorderWidth: 2,
                pointRadius: hayDatos ? 6 : 0, pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: true, position: 'bottom' } },
            scales: {
                y: { beginAtZero: true, suggestedMax: 5, ticks: { stepSize: 1 } },
                x: { grid: { display: false } }
            }
        }
    });
}