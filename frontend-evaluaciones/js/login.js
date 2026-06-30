/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener('diccionarioListo', () => {
    
    const togglePassword = document.querySelector('#togglePassword');
    const passwordInput = document.querySelector('#password');

    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', function () {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.classList.toggle('bi-eye');
            this.classList.toggle('bi-eye-slash');
        });
    }

    const formLogin = document.getElementById('formularioLogin');
    if (formLogin) {
        formLogin.addEventListener('submit', realizarLogin);
    }

    const btnOlvido = document.getElementById('btnOlvidoPassword');
    if (btnOlvido) {
        btnOlvido.addEventListener('click', procesoOlvidoPassword);
    }
});

/** ==========================================
 * LÓGICA DE LOGIN Y CAMBIO DE PASSWORD
 * ========================================== */
async function realizarLogin(event) {
    event.preventDefault(); 
    
    const num_empleado = document.getElementById('numero_empleado').value.trim();
    const passwordValue = document.getElementById('password').value.trim();

    try {
        const res = await fetch(`${CONFIG.API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ numero_empleado: num_empleado, password: passwordValue })
        });

        const data = await res.json();

        if (res.status === 403 && data.requiereCambio) {
            const { value: nuevaPassword } = await Swal.fire({
                title: window.DICCIONARIO.req_tit,
                text: window.DICCIONARIO.req_msg,
                input: 'password',
                inputPlaceholder: window.DICCIONARIO.req_ph,
                icon: 'info',
                confirmButtonColor: '#0C8382',
                confirmButtonText: window.DICCIONARIO.req_btn,
                inputValidator: (value) => {
                    if (!value) return window.DICCIONARIO.req_val_1;
                    if (value.length < 6) return window.DICCIONARIO.req_val_2;
                }
            });

            if (nuevaPassword) {
                const updateRes = await fetch(`${CONFIG.API_URL}/cambiar-password`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ numero_empleado: num_empleado, nueva_password: nuevaPassword })
                });

                if (updateRes.ok) {
                    Swal.fire({
                        title: window.DICCIONARIO.cambio_exito_tit,
                        text: window.DICCIONARIO.cambio_exito_msg,
                        icon: 'success', confirmButtonColor: '#0C8382'
                    }).then(() => {
                        document.getElementById('password').value = '';
                    });
                } else {
                    Swal.fire(window.DICCIONARIO.cambio_err_tit, window.DICCIONARIO.cambio_err_msg, 'error');
                }
            }
            return; 
        }

        if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('usuarioInfo', JSON.stringify(data.usuario));

            if (data.usuario.es_admin) window.location.href = 'dashboard_admin.html';
            else if (data.usuario.es_rh) window.location.href = 'dashboard_rh.html';
            else if (data.usuario.es_jefe) window.location.href = 'dashboard.html'; 
            else window.location.href = 'dashboard_colaborador.html'; 
        } else {
            Swal.fire(window.DICCIONARIO.login_err_tit, data.mensaje || window.DICCIONARIO.login_err_msg, 'error');
        }

    } catch (error) {
        console.error("Error de red:", error);
        Swal.fire(window.DICCIONARIO.login_err_red_tit, window.DICCIONARIO.login_err_red_msg, 'error');
    }
}

async function procesoOlvidoPassword(e) {
    e.preventDefault();

    const { value: numEmpleadoRec } = await Swal.fire({
        title: window.DICCIONARIO.rec_tit,
        text: window.DICCIONARIO.rec_msg,
        input: 'text',
        inputPlaceholder: window.DICCIONARIO.rec_ph,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#0C8382',
        cancelButtonColor: '#6c757d',
        confirmButtonText: window.DICCIONARIO.rec_btn_si,
        cancelButtonText: window.DICCIONARIO.rec_btn_no,
        inputValidator: (value) => {
            if (!value) return window.DICCIONARIO.rec_val;
        }
    });

    if (numEmpleadoRec) {
        try {
            const res = await fetch(`${CONFIG.API_URL}/solicitar-recuperacion`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ numero_empleado: numEmpleadoRec })
            });

            if (res.ok) {
                Swal.fire({
                    title: window.DICCIONARIO.rec_exito_tit,
                    text: window.DICCIONARIO.rec_exito_msg,
                    icon: 'success',
                    confirmButtonColor: '#0C8382'
                });
            }
        } catch (error) {
            Swal.fire(
                window.DICCIONARIO.login_err_red_tit, 
                window.DICCIONARIO.login_err_red_msg, 
                "error"
            );
        }
    }
}