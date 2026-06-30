require('dotenv').config();
const app = require('./src/app');

// ==========================================
//  ARRANQUE DEL SERVIDOR
// ==========================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor GeNI corriendo en el puerto ${PORT}`);
});