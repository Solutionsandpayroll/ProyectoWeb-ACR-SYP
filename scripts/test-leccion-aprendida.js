/**
 * Script de prueba para el correo de Lección Aprendida (ACR cerrada)
 * Lee los datos reales de una ACR desde la base de datos.
 *
 * Uso:  node scripts/test-leccion-aprendida.js [consecutivo]
 * Ej.:  node scripts/test-leccion-aprendida.js 028
 *
 * Destinatario de la prueba: automatizacion2@solutionsandpayroll.com
 */

const fs = require('fs');
const path = require('path');

// Cargar variables de entorno manualmente
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        process.env[key.trim()] = valueParts.join('=').trim();
      }
    }
  });
}

const nodemailer = require('nodemailer');
const { neon } = require('@neondatabase/serverless');

// Configuración SMTP
const SMTP_HOST = process.env.OUTLOOK_SMTP_HOST ?? 'smtp.office365.com';
const SMTP_PORT = Number(process.env.OUTLOOK_SMTP_PORT ?? 587);
const SMTP_USER = process.env.OUTLOOK_SMTP_USER ?? process.env.EMAIL_USER;
const SMTP_PASS = process.env.OUTLOOK_SMTP_PASS ?? process.env.EMAIL_PASS;
const FROM_NAME = process.env.OUTLOOK_SMTP_FROM_NAME ?? 'Solutions & Payroll';
const FROM_ADDRESS = process.env.OUTLOOK_SMTP_FROM_ADDRESS ?? SMTP_USER;
const EMAIL_FROM = `${FROM_NAME} <${FROM_ADDRESS}>`;

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: false,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

// Plantilla HTML (copiada de acr-leccion-aprendida.ts)
function buildAcrLeccionAprendidaHtml(data) {
  const { consecutivo, cliente, proceso, descripcion, correcciones, causasRaiz, planAccion, acr_url } = data;

  const correccionesHtml = correcciones.length > 0
    ? correcciones.map((c, i) => `<div class="acr-card"><div class="acr-card-label">Corrección Inmediata ${i + 1}</div><div class="acr-card-value">${c}</div></div>`).join('\n')
    : '<div class="acr-card full"><div class="acr-card-value text-slate-400 italic">No se registraron actividades de corrección</div></div>';

  const causasHtml = causasRaiz.length > 0
    ? causasRaiz.map((c, i) => `<div class="acr-card"><div class="acr-card-label">Causa Raíz ${i + 1}</div><div class="acr-card-value">${c}</div></div>`).join('\n')
    : '<div class="acr-card full"><div class="acr-card-value text-slate-400 italic">No se registraron causas raíz</div></div>';

  const planHtml = planAccion.length > 0
    ? planAccion.map((p, i) => `<div class="acr-card"><div class="acr-card-label">Actividad ${i + 1}</div><div class="acr-card-value">${p}</div></div>`).join('\n')
    : '<div class="acr-card full"><div class="acr-card-value text-slate-400 italic">No se registraron actividades en el plan de acción</div></div>';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Lección Aprendida — ACR ${consecutivo}</title>
<style>
  body { margin:0; padding:0; font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif; background-color:#f5f5f5; }
  .email-container { max-width:600px; margin:20px auto; background-color:#ffffff; border-radius:8px; overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,0.08); }
  .header { background-color:#1e3a8a; padding:30px 30px 25px 30px; text-align:center; color:#ffffff; position:relative; }
  .logo-container img { height:100px; width:auto; }
  .header::after { content:''; position:absolute; bottom:0; left:0; right:0; height:3px; background-color:#10b981; }
  .header p { margin:8px 0 0 0; font-size:20px; opacity:0.95; font-weight:400; }
  .content { padding:40px 35px; }
  .alert-badge { display:inline-flex; align-items:center; gap:8px; background-color:#ecfdf5; border:1px solid #a7f3d0; color:#065f46; font-size:13px; font-weight:700; padding:6px 14px; border-radius:20px; margin-bottom:20px; letter-spacing:0.4px; text-transform:uppercase; }
  .alert-badge .dot { width:8px; height:8px; border-radius:50%; background-color:#10b981; display:inline-block; }
  .message-box { background-color:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #10b981; padding:24px; margin:25px 0; border-radius:6px; }
  .message-box p { margin:0 0 10px 0; color:#334155; font-size:15px; line-height:1.6; }
  .message-box p:last-child { margin-bottom:0; }
  .highlight { font-weight:600; color:#1e3a8a; }
  .section-title { font-size:14px; font-weight:700; color:#1e3a8a; margin:25px 0 12px 0; padding-bottom:6px; border-bottom:2px solid #e2e8f0; }
  .acr-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:12px 0; }
  .acr-card { background-color:#ffffff; border:1px solid #e2e8f0; border-radius:6px; padding:14px 16px; }
  .acr-card.full { grid-column:1 / -1; }
  .acr-card-label { font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:6px; }
  .acr-card-value { font-size:15px; font-weight:600; color:#1e293b; }
  .status-pill { display:inline-block; padding:3px 12px; border-radius:12px; font-size:13px; font-weight:700; background-color:#ecfdf5; color:#065f46; border:1px solid #a7f3d0; }
  .button-container { text-align:center; margin:35px 0; }
  .button { display:inline-block; background-color:#10b981; color:#ffffff; padding:15px 40px; text-decoration:none; border-radius:6px; font-weight:600; font-size:15px; box-shadow:0 4px 12px rgba(16,185,129,0.3); }
  .notice-text { color:#64748b; font-size:14px; text-align:center; margin-top:25px; padding:15px; background-color:#f8fafc; border-radius:6px; line-height:1.6; }
  .footer { background-color:#f8fafc; padding:30px 35px; text-align:center; border-top:2px solid #e2e8f0; }
  .footer p { margin:8px 0; color:#64748b; font-size:13px; line-height:1.5; }
  .footer-brand { color:#1e3a8a; font-weight:600; font-size:14px; }
</style>
</head>
<body>
<div class="email-container">

  <div class="header">
    <div class="logo-container">
      <img src="https://i.imgur.com/JXCWaXF.png" alt="Solutions &amp; Payroll Logo" />
    </div>
    <p>Sistema de Gestión de ACR</p>
  </div>

  <div class="content">

    <div class="alert-badge">
      <span class="dot"></span>
      ACR Cerrada — Lección Aprendida
    </div>

    <div class="message-box">
      <p>
        La <span class="highlight">ACR N.° ${consecutivo}</span> ha sido <strong>cerrada exitosamente</strong>.
        A continuación se presenta el resumen de la lección aprendida.
      </p>

      <div class="acr-grid">
        <div class="acr-card">
          <div class="acr-card-label">Número de ACR</div>
          <div class="acr-card-value">${consecutivo}</div>
        </div>
        <div class="acr-card">
          <div class="acr-card-label">Estado</div>
          <div class="acr-card-value">
            <span class="status-pill">● Cerrada</span>
          </div>
        </div>
        <div class="acr-card">
          <div class="acr-card-label">Cliente</div>
          <div class="acr-card-value">${cliente || '—'}</div>
        </div>
        <div class="acr-card">
          <div class="acr-card-label">Proceso</div>
          <div class="acr-card-value">${proceso}</div>
        </div>
      </div>
    </div>

    <div class="section-title">Descripción de la Situación</div>
    <div class="message-box">
      <p>${descripcion || '<span class="text-slate-400 italic">Sin descripción</span>'}</p>
    </div>

    <div class="section-title">Correcciones Inmediatas</div>
    <div class="acr-grid">
      ${correccionesHtml}
    </div>

    <div class="section-title">Causas Raíz</div>
    <div class="acr-grid">
      ${causasHtml}
    </div>

    <div class="section-title">Plan de Acción (Lo que se hizo)</div>
    <div class="acr-grid">
      ${planHtml}
    </div>

    <div class="button-container">
      <a href="${acr_url}" class="button" style="color:#ffffff !important;">📋&nbsp; Ver ACR completa</a>
    </div>

    <div class="notice-text">
      Este correo se envía automáticamente cuando una ACR es cerrada,
      como parte del proceso de lecciones aprendidas.
    </div>

  </div>

  <div class="footer">
    <p class="footer-brand">Solutions &amp; Payroll</p>
    <p>Este es un mensaje automático, por favor no responder a este correo.</p>
    <p style="margin-top:15px;font-size:12px;color:#94a3b8;">
      © 2026 Solutions &amp; Payroll. Todos los derechos reservados.
    </p>
  </div>

</div>
</body>
</html>`;
}

// Cargar datos reales de la ACR desde la base de datos
async function loadAcrData(consecutivo) {
  const sql = neon(process.env.DATABASE_URL);

  const [registro] = await sql`
    SELECT id, consecutivo, cliente, proceso, descripcion
    FROM acr_registros
    WHERE consecutivo = ${consecutivo}
  `;
  if (!registro) throw new Error(`No se encontró una ACR con consecutivo "${consecutivo}"`);

  const correcciones = await sql`
    SELECT actividad FROM actividades_correccion WHERE acr_id = ${registro.id} ORDER BY orden
  `;
  const causasRaiz = await sql`
    SELECT descripcion FROM causas_raiz WHERE acr_id = ${registro.id} ORDER BY orden
  `;
  const planAccion = await sql`
    SELECT descripcion FROM actividades_plan WHERE acr_id = ${registro.id} ORDER BY orden
  `;

  return {
    consecutivo: registro.consecutivo,
    cliente: registro.cliente ?? '',
    proceso: registro.proceso ?? '',
    descripcion: registro.descripcion ?? '',
    correcciones: correcciones.map((r) => r.actividad),
    causasRaiz: causasRaiz.map((r) => r.descripcion),
    planAccion: planAccion.map((r) => r.descripcion),
    acr_url: `https://acr.solutionsandpayroll.com/dashboard/historial-acr/${registro.id}`,
  };
}

// Enviar correo de prueba
async function sendTestEmail() {
  const consecutivo = process.argv[2] ?? '028';
  const destinatario = 'automatizacion2@solutionsandpayroll.com';

  console.log('=== PRUEBA DE CORREO DE LECCIÓN APRENDIDA (ACR CERRADA) ===\n');
  console.log('Buscando ACR:', consecutivo);

  let testData;
  try {
    testData = await loadAcrData(consecutivo);
  } catch (error) {
    console.error('✗ Error al consultar la base de datos:');
    console.error(error.message);
    process.exit(1);
  }

  console.log('Enviando correo a:', destinatario);
  console.log('Cliente:', testData.cliente);
  console.log('Proceso:', testData.proceso);
  console.log('Correcciones:', testData.correcciones.length);
  console.log('Causas raíz:', testData.causasRaiz.length);
  console.log('Plan de acción:', testData.planAccion.length);
  console.log('');

  try {
    const htmlContent = buildAcrLeccionAprendidaHtml(testData);
    
    const info = await transporter.sendMail({
      from: EMAIL_FROM,
      to: destinatario,
      subject: `LECCION APRENDIDA ACR ${testData.consecutivo}`,
      html: htmlContent,
    });

    console.log('✓ Correo enviado exitosamente');
    console.log('Message ID:', info.messageId);
    console.log(`\nPuedes revisar la bandeja de entrada en: ${destinatario}`);
  } catch (error) {
    console.error('✗ Error al enviar el correo:');
    console.error(error);
    process.exit(1);
  }
}

sendTestEmail();
