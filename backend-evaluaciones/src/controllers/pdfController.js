const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const { PDFDocument } = require('pdf-lib');

// ==========================================
// 1. GENERAR PDF DESDE HTML (CORREGIDO)
// ==========================================
const generarPDF = async (req, res) => {
    const empleadoID = req.params.empleadoID;
    const { html, nombreArchivo } = req.body;

    try {
        const dirPath = path.join(process.cwd(), 'temp_pdfs', empleadoID);
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
        }

        const filePath = path.join(dirPath, nombreArchivo);

        const browser = await puppeteer.launch({ 
            headless: "new",
            executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            args: ['--no-sandbox', '--disable-setuid-sandbox'] 
        });

        const page = await browser.newPage();

        await page.setContent(html, { waitUntil: 'domcontentloaded' }); 
        await new Promise(r => setTimeout(r, 2000));

        await page.pdf({
            path: filePath,
            format: 'Letter',
            printBackground: true, 
            margin: { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' }
        });

        await browser.close();

        // --- RESPUESTA LIMPIA ---
        res.json({ 
            success: true, 
            rutaDescarga: `/temp_pdfs/${empleadoID}/${nombreArchivo}`
        });

    } catch (error) {
        res.status(500).json({ success: false, error: 'Fallo al fabricar el PDF' });
    }
};
// ==========================================
// 2. SUBIR PDF INDIVIDUAL 
// ==========================================
const subirPDF = (req, res) => {
    res.json({ mensaje: `Archivo ${req.file.originalname} guardado.` });
};

// ==========================================
// 3. UNIR PDFs 
// ==========================================

const descargarFinal = async (req, res) => {
    try {
        const num = req.params.num_empleado || req.params.num || req.params.empleadoID; 
        const folderPath = path.join(process.cwd(), `temp_pdfs/${num}`);
        
        if (!fs.existsSync(folderPath)) {
            return res.status(404).json({ error: "Este colaborador aún no tiene su evaluación final generada." });
        }
        const archivosEnCarpeta = fs.readdirSync(folderPath);
        const archivoPdf = archivosEnCarpeta.find(archivo => archivo.endsWith('.pdf'));
        if (!archivoPdf) {
            return res.status(404).json({ error: "La carpeta existe, pero no contiene ningún formato PDF." });
        }

        const filePath = path.join(folderPath, archivoPdf);

        res.sendFile(filePath, (err) => {
            if (err) {
                if (!res.headersSent) {
                    res.status(500).json({ error: "Hubo una falla de red al intentar cargar el documento." });
                }
            }
        });

    } catch (error) {
        res.status(500).json({ error: "Error interno al procesar el expediente." });
    }
};

module.exports = { generarPDF, subirPDF, descargarFinal };