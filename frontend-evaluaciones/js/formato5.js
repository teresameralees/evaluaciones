/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
const urlParams = new URLSearchParams(window.location.search);
const empleadoID = urlParams.get('emp') || urlParams.get('EMP');
let globalExpediente = { empleado: {}, objetivos: [], funciones: [], competencias: [], resultados: {} };
const lang = localStorage.getItem('geni_idioma') || 'es';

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
            text: window.DICCIONARIO.err_no_emp || 'No se encontró el ID del empleado.', 
            confirmButtonColor: '#1F474E'
        }).then(()=> window.location.replace('lista_final.html')); 
        return; 
    }
    
    const spanNombre = document.getElementById('nombre_jefe');
    if (spanNombre) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Evaluador';
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${primerNombre}`;
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
    document.getElementById('btnGenerarPrevia').addEventListener('click', generarVistaPrevia);
    document.getElementById('btnVolverListaFinal').addEventListener('click', () => window.location.href='lista_final.html');
    document.getElementById('btnIrInicio').addEventListener('click', () => window.location.href='dashboard.html');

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

        const lang = localStorage.getItem('idiomaGeNI') || 'es';
        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${empleadoID}?lang=${lang}`, {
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

        if (!res.ok) throw new Error("Empleado no encontrado o sesión caducada");
        
        const data = await res.json();
        globalExpediente.empleado = data.empleado || {};
        globalExpediente.objetivos = data.objetivos || [];
        globalExpediente.funciones = data.funciones || [];
        globalExpediente.competencias = data.competencias || [];
        
        const resResultados = await fetch(`${CONFIG.API_URL}/evaluaciones/anuales/${empleadoID}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` } 
        });
        
        if (resResultados.ok) {
            globalExpediente.resultados = await resResultados.json() || {};
        }

        if(globalExpediente.empleado.nombre_completo) {
            document.getElementById('uiNombre').textContent = globalExpediente.empleado.nombre_completo;
            document.getElementById('uiPuesto').textContent = globalExpediente.empleado.puesto || '';
            document.getElementById('uiArea').textContent = globalExpediente.empleado.departamento || window.DICCIONARIO.txt_no_esp || 'No especificado';
            
            const areaRhInput = document.getElementById('ui_actividades_rh');
            const areaDesInput = document.getElementById('ui_actividades_area');

            if (areaRhInput) areaRhInput.value = globalExpediente.empleado.dnc_cursos || '';
            if (areaDesInput) areaDesInput.value = globalExpediente.empleado.dnc_acompanamiento || '';
        }

        if(globalExpediente.resultados.actividades_capacitacion) document.getElementById('ui_actividades_rh').value = globalExpediente.resultados.actividades_capacitacion;
        if(globalExpediente.resultados.actividades_desarrollo) document.getElementById('ui_actividades_area').value = globalExpediente.resultados.actividades_desarrollo;

        if(urlParams.get('auto') === 'true') {
            generarVistaPrevia();
        }

    } catch(e) { 
        console.error("Error al cargar datos maestros", e); 
        Swal.fire('Error', window.DICCIONARIO.err_red || 'Error de red.', 'error');
    }
} 

/** ==========================================
 * GENERACIÓN DE PDF Y GUARDADO
 * ========================================== */
async function generarVistaPrevia() {
    const usuario = validarSeguridad();
    if (!usuario) return;

    const actRH = document.getElementById('ui_actividades_rh').value.trim();
    const actArea = document.getElementById('ui_actividades_area').value.trim();
    const lang = localStorage.getItem('geni_idioma') || 'es'; // Obtenemos el idioma en vivo

    if (!actRH || !actArea) {
        Swal.fire({
            icon: 'warning', 
            title: window.DICCIONARIO.warn_vacios_tit || 'Campos vacíos', 
            text: window.DICCIONARIO.warn_vacios_msg || 'Llena las actividades de desarrollo.', 
            confirmButtonColor: '#E88C2C'
        });
        return;
    }

    const res = globalExpediente.resultados;
    const emp = globalExpediente.empleado;
    const token = obtenerToken(); 

    Swal.fire({
        title: window.DICCIONARIO.msg_ensamblando_tit || 'Generando...',
        text: window.DICCIONARIO.msg_ensamblando_desc || 'Por favor espera',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading() }
    });

    try {
        await fetch(`${CONFIG.API_URL}/evaluaciones/guardar_f5`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({
                numero_empleado: emp.numero_empleado,
                dnc_cursos: actRH,
                dnc_acompanamiento: actArea
            })
        });
    } catch (error) { console.error("Error en auto-guardado F5", error); }

    const fechaHoy = new Date().toLocaleDateString('es-MX');
    let superHTML = '';
    const logoGediaBase64 = 'data:image/png;base64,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';
    
    const t = window.DICCIONARIO || {};
    const tablaPersonalHTML = `
        <table class="gedia-info-table">
            <tr>
                <td class="gedia-info-label">${t.pdf_nombre || 'Nombre:'}</td><td class="gedia-info-value">${limpiarTexto(emp.nombre_completo) || ''}</td>
                <td class="gedia-info-label">${t.pdf_fecha || 'Fecha:'}</td><td class="gedia-info-value">${fechaHoy}</td>
            </tr>
            <tr>
                <td class="gedia-info-label">${t.pdf_depto || 'Departamento:'}</td><td class="gedia-info-value">${limpiarTexto(emp.departamento) || ''}</td>
                <td class="gedia-info-label">${t.pdf_evaluador || 'Evaluador:'}</td><td class="gedia-info-value">${limpiarTexto(usuario.nombre)}</td>
            </tr>
            <tr>
                <td class="gedia-info-label">${t.pdf_puesto || 'Puesto:'}</td><td class="gedia-info-value">${limpiarTexto(emp.puesto) || ''}</td>
                <td></td><td></td>
            </tr>
        </table>
    `;

    // === ENCABEZADO ===
    superHTML += `
        <div class="gedia-title-bar" style="margin-bottom: 15px;">${t.pdf_tit_eval || 'EVALUACIÓN DE DESEMPEÑO'}</div>
        ${tablaPersonalHTML}
    `;

    // === SECCIÓN 1: OBJETIVOS ===
    if(globalExpediente.objetivos && globalExpediente.objetivos.length > 0) {
        superHTML += `<div class="pdf-seccion-intocable">`;
        superHTML += `<table class="gedia-table"><tr><td class="gedia-th-orange" style="width: 35%;">${t.pdf_th_cat || 'Categoría'}</td><td class="gedia-th-orange" style="width: 25%;">${t.pdf_th_kpi || 'KPI'}</td><td class="gedia-th-orange" style="width: 10%;">${t.pdf_th_peso || 'Peso'}</td><td class="gedia-th-orange" style="width: 15%;">${t.pdf_th_logro || '% Logro'}</td><td class="gedia-th-orange" style="width: 15%;">${t.pdf_th_res || 'Resultado'}</td></tr><tr><td class="gedia-th-teal">A</td><td class="gedia-th-teal" colspan="4">${t.pdf_cat_a || 'Objetivos de Reto'}</td></tr>`;
        
        globalExpediente.objetivos.forEach((obj, index) => {
            let valLogro = parseFloat(obj.logro_porcentual) || 0;
            let colorTexto = (valLogro === 0) ? "red" : (valLogro === 80) ? "#c55a11" : "green";
            let ptos = ((valLogro / 100) * parseFloat(obj.peso_porcentual)).toFixed(1);
            
            superHTML += `<tr><td class="gedia-td-white"><strong>${index + 1}.</strong> ${obj.descripcion}</td><td class="gedia-td-white">${obj.kpi_medicion || 'N/A'}</td><td class="gedia-td-gray">${obj.peso_porcentual}%</td><td class="gedia-td-light" style="color: ${colorTexto};">${valLogro}%</td><td class="gedia-td-gray">${ptos}%</td></tr><tr><td colspan="5" class="gedia-td-white" style="border-bottom: 2px solid #a6a6a6; padding-bottom: 8px; font-style: italic; color: #444;"><strong>${t.pdf_comentarios || 'Comentarios:'}</strong> ${obj.comentarios || '--------------'}</td></tr>`;
        });
        
        superHTML += `<tr><td class="gedia-th-teal">B</td><td class="gedia-th-teal" style="text-align: right;">${t.pdf_total_result || 'Resultado Parcial'}</td><td class="gedia-th-teal" style="text-align: center;">100%</td><td class="gedia-td-gray"></td><td class="gedia-td-gray">${res.total_reto || 0}%</td></tr></table>`;
        superHTML += `</div>`;
    }

    // === SECCIÓN 2: FUNCIONES ===
    if(globalExpediente.funciones && globalExpediente.funciones.length > 0) {
        superHTML += `<div class="pdf-seccion-intocable">`;
        superHTML += `<table class="gedia-table"><tr><td class="gedia-th-orange" style="width: 70%;">${t.pdf_cat_func || 'Funciones del Puesto'}</td><td class="gedia-th-orange" style="width: 15%;">${t.pdf_th_dominio || 'Dominio'}</td><td class="gedia-th-orange" style="width: 15%;">${t.pdf_th_nivel || 'Nivel'}</td></tr><tr><td class="gedia-th-teal">C</td><td class="gedia-th-teal" colspan="2">${t.pdf_cat_c || 'Evaluación de Funciones'}</td></tr>`;
        
        globalExpediente.funciones.forEach((func, index) => {
            let calif = parseInt(func.calificacion_obtenida) || 0;
            let dom = (calif === 2) ? (t.calif_cumple || 'Cumple') : (calif === 1) ? (t.calif_parcial || 'Parcial') : (t.calif_no_cumple || 'No Cumple');
            let letra = (calif === 2) ? "A" : (calif === 1) ? "B" : "C";
            let col = (calif === 2) ? "#16a34a" : (calif === 1) ? "#E88C2C" : "#dc3545"; 
            
            superHTML += `<tr><td class="gedia-td-white"><strong>${index + 1}.</strong> ${func.descripcion_funcion}</td><td class="gedia-td-light" style="color: ${col}; font-weight: bold;">${dom}</td><td class="gedia-td-gray" style="font-weight: bold;">${letra}</td></tr>`;
        });
        
        superHTML += `<tr><td class="gedia-th-teal">D</td><td class="gedia-th-teal" style="text-align: right;">${t.pdf_total_func || 'Resultado Funciones'}</td><td class="gedia-td-gray">${res.total_funcional || 0}%</td></tr></table>`;
        superHTML += `</div>`;
    }

    // === SECCIÓN 3: COMPETENCIAS ===
if(globalExpediente.competencias && globalExpediente.competencias.length > 0) {
        superHTML += `<div class="pdf-seccion-intocable">`;
        superHTML += `<div style="background-color: #ed7d31; color: white; padding: 4px; font-weight: bold; text-align: center; font-size: 8.5px; margin-bottom: 2px;">${t.pdf_comp_org || 'Competencias Organizacionales'}</div><div style="background-color: #00828a; color: white; padding: 4px; font-weight: bold; font-size: 8.5px; margin-bottom: 15px;">${t.pdf_cat_e || 'Evaluación de Competencias'}</div>`;

        const idiomaOficial = localStorage.getItem('geni_idioma') || localStorage.getItem('idiomaGeNI') || 'es';
        const nivelesBase = idiomaOficial === 'en' ? [
            { nivel: 1, titulo: "1 - Requires Improvement", desc: "Does not demonstrate the behavior. Avoids or struggles to apply the competency daily." },
            { nivel: 2, titulo: "2 - In Development", desc: "Demonstrates the behavior inconsistently. Still requires supervision or guidance." },
            { nivel: 3, titulo: "3 - Expected", desc: "Demonstrates the behavior consistently, naturally, and independently." },
            { nivel: 4, titulo: "4 - Outstanding", desc: "Exceeds expectations. Is a role model and promotes the competency in the team." }
        ] : [
            { nivel: 1, titulo: "1 - Requiere Mejora", desc: "No demuestra el comportamiento. Evita o se le dificulta aplicar la competencia en el día a día." },
            { nivel: 2, titulo: "2 - En Desarrollo", desc: "Demuestra el comportamiento de forma inconsistente. Aún requiere supervisión o guía." },
            { nivel: 3, titulo: "3 - Esperado", desc: "Demuestra el comportamiento de forma consistente, natural e independiente en sus tareas." },
            { nivel: 4, titulo: "4 - Sobresaliente", desc: "Supera expectativas. Es un modelo a seguir y promueve la competencia en su equipo." }
        ];

        globalExpediente.competencias.forEach((comp, index) => {
            let calif = comp.calificacion_obtenida || 0;
            
            let descripcionComp = comp.descripcion_competencia || `${t.lbl_comp_num || 'Competencia'} #${index + 1}`;            
            if (!descripcionComp) descripcionComp = `${t.lbl_comp_num || 'Competencia'} #${index + 1}`;
        
            superHTML += `<div class="comp-card pdf-seccion-intocable"><div class="comp-header"><span><strong>${index + 1}. ${descripcionComp}</strong></span><span class="comp-score">${t.lbl_calif || 'Puntaje:'} ${calif}</span></div><div class="comp-body">`;
            
            nivelesBase.forEach(n => {
                let isSelected = (calif == n.nivel);
                let selectClass = isSelected ? `comp-selected-${n.nivel}` : '';
                superHTML += `<div class="comp-option ${selectClass}"><div class="comp-opt-title">${n.titulo}</div><div>${n.desc}</div></div>`;
            });
            superHTML += `</div></div>`;
        });
        
        superHTML += `<table class="gedia-table" style="margin-top: 10px;"><tr><td class="gedia-th-teal">F</td><td class="gedia-th-teal" style="text-align: right;">${t.pdf_total_comp || 'Total Competencias'}</td><td class="gedia-td-gray" style="width: 15%;">${res.total_competencias || 0}%</td></tr></table>`;
        superHTML += `</div>`;
    }

    // === SECCIÓN 4: DASHBOARD RESUMEN ===
    superHTML += `<div class="pdf-seccion-intocable">`;
    superHTML += `<div style="background: linear-gradient(90deg, #00828a 0%, #005f65 100%); color: white; padding: 6px; font-weight: bold; font-size: 9px; margin-bottom: 15px; text-transform: uppercase; text-align: center; border-radius: 4px; letter-spacing: 1px;">${t.pdf_resumen || 'Resumen de Desempeño'}</div>`;
    
    let pctRetos = parseFloat(res.total_reto || 0);
    let pctFunciones = parseFloat(res.total_funcional || 0);
    let pctComps = parseFloat(res.total_competencias || 0);

    let ptsRetos = pctRetos * 0.30;
    let ptsFunciones = pctFunciones * 0.40;
    let ptsComps = pctComps * 0.30;

    let puntajeFinal = (ptsRetos + ptsFunciones + ptsComps).toFixed(1);

    let textoNivel = t.nivel_atencion || 'Atención'; 
    let colorNivel = "#d32f2f"; 
    let letraNivel = "D"; 

    if (puntajeFinal >= 101) { textoNivel = t.nivel_sobresaliente || 'Sobresaliente'; colorNivel = "#388e3c"; letraNivel = "A"; } 
    else if (puntajeFinal >= 85) { textoNivel = t.nivel_confiable || 'Confiable'; colorNivel = "#00828a"; letraNivel = "B"; } 
    else if (puntajeFinal >= 71) { textoNivel = t.nivel_desarrollo || 'En Desarrollo'; colorNivel = "#fbc02d"; letraNivel = "C"; } 
    else { textoNivel = t.nivel_atencion || 'Atención'; colorNivel = "#d32f2f"; letraNivel = "D"; }

    superHTML += `<div class="dashboard-grid">
        <div class="dash-card" style="border-top: 4px solid ${colorNivel}; background-color: #f8fafc;">
            <div class="dash-title">${t.pdf_calif_global || 'CALIFICACIÓN GLOBAL'}</div>
            <div class="dash-letter" style="color: ${colorNivel}; font-size: 32px; margin-top: 15px;">${letraNivel}</div>
             <div class="dash-number" style="color: ${colorNivel}; font-size: 32px; margin-top: 15px;"> ${puntajeFinal}%</div>
            <div style="font-size: 9px; font-weight: 900; color: ${colorNivel}; text-transform: uppercase; margin-top: 8px;">${textoNivel}</div>
        </div>
            
        <div class="dash-card">
            <div class="dash-title">${t.pdf_dash_retos || 'RETOS'}</div>
            <svg viewBox="0 0 36 36" class="circular-chart">
                <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path class="circle circle-orange" stroke-dasharray="${pctRetos}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <text x="18" y="19" class="svg-percentage">${ptsRetos.toFixed(1)}%</text>
                <text x="18" y="24" class="svg-label">${t.pdf_de_30 || 'de 30%'}</text>
            </svg>
        </div>
            
        <div class="dash-card">
            <div class="dash-title">${t.pdf_dash_operativo || 'OPERATIVO'}</div>
            <svg viewBox="0 0 36 36" class="circular-chart">
                <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path class="circle circle-teal" stroke-dasharray="${pctFunciones}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <text x="18" y="19" class="svg-percentage">${ptsFunciones.toFixed(1)}%</text>
                <text x="18" y="24" class="svg-label">${t.pdf_de_40 || 'de 40%'}</text>
            </svg>
        </div>
            
        <div class="dash-card">
            <div class="dash-title">${t.pdf_dash_comp || 'COMPETENCIAS'}</div>
            <svg viewBox="0 0 36 36" class="circular-chart">
                <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path class="circle circle-blue" stroke-dasharray="${pctComps}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <text x="18" y="19" class="svg-percentage">${ptsComps.toFixed(1)}%</text>
                <text x="18" y="24" class="svg-label">${t.pdf_de_30 || 'de 30%'}</text>
            </svg>
        </div>
    </div>`;

    superHTML += `<table class="gedia-table" style="margin-bottom: 0;"><tr><td class="gedia-th-orange" colspan="2" style="text-align: left; padding-left: 15px; letter-spacing: 0.5px;">${t.pdf_desglose_comp || 'Desglose de Competencias'}</td></tr></table><div style="border: 1px solid #e5e7eb; border-top: none; padding: 20px 15px; background: white; border-radius: 0 0 6px 6px;">`;

    if(globalExpediente.competencias && globalExpediente.competencias.length > 0) {
        globalExpediente.competencias.forEach((comp, index) => {
            let calif = comp.calificacion_obtenida || 0; let widthPorcentaje = (calif / 4) * 100;
            let barColor = (calif >= 3) ? "#388e3c" : (calif == 2) ? "#fbc02d" : "#d32f2f";
            let descripcionComp = comp.descripcion_competencia || `${t.lbl_comp_num || 'Competencia'} #${index + 1}`;        
            if (!descripcionComp) descripcionComp = `${t.lbl_comp_num || 'Competencia'} #${index + 1}`;
            superHTML += `<div class="comp-bar-row"><div class="comp-bar-label">${index + 1}. ${descripcionComp}</div><div class="comp-bar-track"><div class="comp-bar-value" style="width: ${widthPorcentaje}%; background-color: ${barColor};"></div></div><div class="comp-bar-score">${calif} <span style="color:#94a3b8; font-size:7px;">/ 4</span></div></div>`;
        });
    }
    superHTML += `</div>`;
    superHTML += `</div>`;

    // === SECCIÓN 5: DNC Y FIRMAS ===
    superHTML += `<div class="pdf-seccion-intocable">`;
    superHTML += `<div class="gedia-title-bar" style="margin-bottom: 15px;">${t.pdf_tit_final || 'PLAN DE DESARROLLO Y FIRMAS'}</div>`;
    superHTML += `<table class="gedia-table" style="margin-bottom: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);"><tr><td class="gedia-th-teal" colspan="2" style="font-size: 10px; padding: 8px; text-transform: uppercase;">${t.pdf_tit_dnc || 'Necesidades de Capacitación (DNC)'}</td></tr><tr><td class="gedia-td-white" style="width: 50%; vertical-align: top; padding: 20px; border-right: 1px solid #e5e7eb;"><div style="color: #0C8382; font-size: 9px; font-weight: 900; text-transform: uppercase; margin-bottom: 10px;">${t.pdf_dnc_a || 'A. Actividades en el Área'}</div><div style="min-height: 80px; font-size: 9.5px; color: #334155; line-height: 1.5;">${actArea ? actArea.replace(/\n/g, '<br>') : `<i style="color: #94a3b8;">${t.pdf_sin_reg || 'Sin registros'}</i>`}</div></td><td class="gedia-td-white" style="width: 50%; vertical-align: top; padding: 20px;"><div style="color: #0C8382; font-size: 9px; font-weight: 900; text-transform: uppercase; margin-bottom: 10px;">${t.pdf_dnc_b || 'B. Cursos / RH'}</div><div style="min-height: 80px; font-size: 9.5px; color: #334155; line-height: 1.5;">${actRH ? actRH.replace(/\n/g, '<br>') : `<i style="color: #94a3b8;">${t.pdf_sin_reg || 'Sin registros'}</i>`}</div></td></tr></table><table class="gedia-table" style="box-shadow: 0 2px 4px rgba(0,0,0,0.05);"><tr><td class="gedia-th-orange" colspan="2" style="font-size: 10px; padding: 8px; text-transform: uppercase;">${t.pdf_tit_firmas || 'Firmas de Conformidad'}</td></tr><tr><td style="width: 50%; padding: 70px 30px 20px 30px; background: white; border: 1px solid #e5e7eb; border-top: none; text-align: center;"><div style="border-bottom: 1px solid #334155; width: 70%; margin: 0 auto 10px auto;"></div><div style="font-size: 11px; font-weight: 900; color: #0f172a;">${usuario.nombre}</div><div style="font-size: 8.5px; color: #64748b; text-transform: uppercase; margin-top: 4px; font-weight: bold;">${t.pdf_firma_sup || 'Firma del Supervisor'}</div><div style="font-size: 8.5px; color: #64748b; margin-top: 3px;">${t.pdf_fecha || 'Fecha'}: ${fechaHoy}</div></td><td style="width: 50%; padding: 70px 30px 20px 30px; background: white; border: 1px solid #e5e7eb; border-top: none; border-left: none; text-align: center;"><div style="border-bottom: 1px solid #334155; width: 70%; margin: 0 auto 10px auto;"></div><div style="font-size: 11px; font-weight: 900; color: #0f172a;">${globalExpediente.empleado.nombre_completo}</div><div style="font-size: 8.5px; color: #64748b; text-transform: uppercase; margin-top: 4px; font-weight: bold;">${t.pdf_firma_emp || 'Firma del Colaborador'}</div><div style="font-size: 8.5px; color: #64748b; margin-top: 3px;">${t.pdf_fecha || 'Fecha'}: ${fechaHoy}</div></td></tr></table>`; 
    superHTML += `</div>`;

    const htmlParaPuppeteer = `
        <!DOCTYPE html>
        <html lang="es">
        <head><meta charset="UTF-8"></head>
        <body style="background-color: white; margin: 0; padding: 0;">
            <style>
                @page { margin: 40px 30px; }
                body { font-family: 'Segoe UI', system-ui, sans-serif; color: #333; }
                
                .gedia-title-bar { background-color: #d1d5db; color: black; text-align: center; font-weight: 900; font-size: 13px; padding: 4px; margin-bottom: 12px; text-transform: uppercase; border-radius: 2px;}
                .gedia-info-table { width: 100%; font-size: 8.5px; margin-bottom: 15px; border-collapse: collapse; }
                .gedia-info-table td { padding: 2px 4px; }
                .gedia-info-label { font-weight: 900; width: 15%; background-color: #e5e7eb; border: 1px solid white; text-align: left;}
                .gedia-info-value { border-bottom: 1px solid #000; width: 35%; font-weight: 600;}
                .gedia-table { width: 100%; border-collapse: collapse; font-size: 8.5px; border: 1px solid white; margin-bottom: 15px;}
                .gedia-th-orange { background-color: #ed7d31; color: white; padding: 4px; font-weight: bold; text-align: center; border: 1px solid white; }
                .gedia-th-teal { background-color: #00828a; color: white; padding: 4px; font-weight: bold; text-align: left; border: 1px solid white; }
                .gedia-td-gray { background-color: #a6a6a6; color: black; border: 1px solid white; padding: 4px 6px; text-align: center; font-weight: bold;}
                .gedia-td-light { background-color: #dbe2e9; color: black; border: 1px solid white; padding: 4px 6px; text-align: center; font-weight: bold;}
                .gedia-td-white { background-color: #ffffff; color: #333; padding: 4px 6px; border-bottom: 1px dashed #a6a6a6; border-left: 2px solid #ed7d31;}
                .pdf-seccion-intocable { page-break-inside: avoid !important; margin-bottom: 15px; }
                .comp-card { border: 1px solid #d1d5db; border-radius: 4px; margin-bottom: 10px; }
                .comp-header { background-color: #f8fafc; padding: 6px 10px; display: flex; justify-content: space-between; font-size: 9px; color: #334155; border-bottom: 1px solid #d1d5db; border-radius: 4px 4px 0 0;}
                .comp-score { font-weight: 900; color: #ed7d31; background: white; padding: 2px 8px; border-radius: 10px; border: 1px solid #ed7d31;}
                .comp-body { display: flex; width: 100%; }
                .comp-option { flex: 1; padding: 6px; border-right: 1px solid #e5e7eb; font-size: 7px; color: #9ca3af; }
                .comp-option:last-child { border-right: none; }
                .comp-opt-title { font-weight: bold; margin-bottom: 5px; font-size: 8px; text-align: center; padding: 4px; border-radius: 4px; }
                .comp-selected-1 { border: 1.5px solid #dc3545; background-color: #ffebee; color: #333; border-radius: 4px; margin: 2px; padding: 4px;}
                .comp-selected-1 .comp-opt-title { background-color: #dc3545; color: white; }
                .comp-selected-2 { border: 1.5px solid #fd7e14; background-color: #fff3e0; color: #333; border-radius: 4px; margin: 2px; padding: 4px;}
                .comp-selected-2 .comp-opt-title { background-color: #fd7e14; color: white; }
                .comp-selected-3 { border: 1.5px solid #0d6efd; background-color: #e7f1ff; color: #333; border-radius: 4px; margin: 2px; padding: 4px;}
                .comp-selected-3 .comp-opt-title { background-color: #0d6efd; color: white; }
                .comp-selected-4 { border: 1.5px solid #198754; background-color: #e8f5e9; color: #333; border-radius: 4px; margin: 2px; padding: 4px;}
                .comp-selected-4 .comp-opt-title { background-color: #198754; color: white; }
                .dashboard-grid { display: flex; gap: 15px; margin-bottom: 20px; }
                .dash-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; background: #ffffff; flex: 1; text-align: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);}
                .dash-title { font-size: 8px; color: #64748b; text-transform: uppercase; font-weight: 900; margin-bottom: 8px; letter-spacing: 0.5px;}
                .dash-number { font-size: 26px; font-weight: 900; text-align: center; color: #00828a; margin-top: 10px;}
                .dash-letter { font-size: 26px; font-weight: 900; text-align: center; color: #00828a; margin-top: 10px;} 
                .circular-chart { display: block; margin: 0 auto; max-width: 70px; max-height: 70px; }
                .circle-bg { fill: none; stroke: #f1f5f9; stroke-width: 3.5; }
                .circle { fill: none; stroke-width: 3.5; stroke-linecap: round; transition: stroke-dasharray 1s ease-out; }
                .circle-orange { stroke: #ed7d31; }
                .circle-teal { stroke: #00828a; }
                .circle-blue { stroke: #3b82f6; }
                .svg-percentage { fill: #334155; font-family: 'Segoe UI', sans-serif; font-size: 9px; font-weight: 900; text-anchor: middle; }
                .svg-label { fill: #94a3b8; font-family: 'Segoe UI', sans-serif; font-size: 4.5px; font-weight: bold; text-anchor: middle; }
                .comp-bar-row { display: flex; align-items: center; margin-bottom: 12px; font-size: 8.5px; }
                .comp-bar-label { width: 45%; font-weight: bold; color: #334155; }
                .comp-bar-track { width: 45%; background: #f1f5f9; height: 14px; border-radius: 10px; margin: 0 10px; overflow: hidden; box-shadow: inset 0 1px 2px rgba(0,0,0,0.06);}
                .comp-bar-value { height: 100%; border-radius: 10px; background-image: linear-gradient(90deg, rgba(255,255,255,0.15) 0%, rgba(0,0,0,0.05) 100%); }
                .comp-bar-score { width: 10%; text-align: right; font-weight: 900; color: #334155; font-size: 9px;}
            </style>
            
            <table style="width: 100%; border: none; border-collapse: collapse;">
                <thead>
                    <tr>
                        <td style="text-align: right; padding-bottom: 15px; border: none;">
                            <img src="${logoGediaBase64}" style="height: 25px;" alt="GEDIA">
                        </td>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="border: none; padding: 0;">
                            ${superHTML}
                        </td>
                    </tr>
                </tbody>
            </table>

        </body>
        </html>
    `;

    await guardarTextosEnBD(actRH, actArea);
    await enviarPDFAlServidor(htmlParaPuppeteer, `Evaluacion_Final_${globalExpediente.empleado.nombre_completo.replace(/ /g, '_')}.pdf`);
}

async function guardarTextosEnBD(actRH, actArea) {
    const token = obtenerToken(); 
    try {
        await fetch(`${CONFIG.API_URL}/evaluaciones/finalizar`, { 
           method: 'PUT', 
            headers: { 
                'Content-Type': 'application/json; charset=utf-8', 
                'Authorization': `Bearer ${token}` 
            }, 
            body: JSON.stringify({ numero_empleado: empleadoID }) 
        });
    } catch (error) { console.error("Error guardando textos en la BD", error); }
}

async function enviarPDFAlServidor(htmlCompleto, nombreArchivo) {
    try {
        const token = obtenerToken(); 
        
        const response = await fetch(`${CONFIG.API_URL}/expediente/generar-pdf/${empleadoID}`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json; charset= utf-8', 
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ html: htmlCompleto, nombreArchivo: nombreArchivo })
        });

        const data = await response.json();

        if (data.success) {
            const resPdf = await fetch(`${CONFIG.API_URL}/expediente/descargar-final/${empleadoID}`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!resPdf.ok) throw new Error("No se pudo cargar el documento seguro.");

            const contentType = resPdf.headers.get("content-type");
            const blob = await resPdf.blob();
            
            if (contentType && contentType.includes("application/json")) {
                const textError = await blob.text();
                console.error("El servidor devolvió un JSON en vez de un PDF:", textError);
                throw new Error("El servidor no envió el archivo PDF, envió un texto.");
            }
            
            if (blob.size < 1000) {
                 const textError = await blob.text();
                 console.error("Contenido sospechoso:", textError);
                 throw new Error("El PDF devuelto está dañado o vacío.");
            }

            const fileUrl = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
            window.open(fileUrl, '_blank');

            Swal.close(); 
            document.getElementById('ui_nombre_archivo_final').innerText = nombreArchivo;
            document.getElementById('pantalla_edicion').classList.add('d-none');
            document.getElementById('pantalla_previa').classList.add('d-none'); 
            document.getElementById('pantalla_final').classList.remove('d-none');
            window.scrollTo(0,0);
            
            setTimeout(() => window.URL.revokeObjectURL(fileUrl), 10000);
        } else {
            throw new Error("El servidor no pudo generar el PDF");
        }
        
    } catch (error) {
        console.error("Error crítico generando PDF:", error);
        Swal.fire({
            icon: 'error', 
            title: window.DICCIONARIO.err_pdf_tit || 'Error de PDF', 
            text: window.DICCIONARIO.err_pdf_msg || 'Ocurrió un problema al generar el documento.', 
            confirmButtonColor: '#E88C2C'
        });
    }
}

function limpiarTexto(texto) {
    if (!texto) return "";
    return String(texto)
        .replace(/[\u200B-\u200D\uFEFF]/g, '') 
        .replace(/[\r\n]+/g, ' ')            
        .replace(/'/g, "&#39;")               
        .trim();
}