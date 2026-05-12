import * as nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
import { EmailTestResult, EmailConnectionTest } from "./dto/utility.dto.js";

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Initialize your transporter here
    this.transporter = nodemailer.createTransport(this.getEmailConfig());
  }

  // --- 1. THE MISSING HELPER FUNCTION ---
  private async generatePdfBuffer(
    userName: string,
    certificateNumber: string,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
        const buffers: Buffer[] = [];

        doc.on('data', (chunk: Buffer) => buffers.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        const W = doc.page.width;
        const H = doc.page.height;

        // Base background
        doc.save();
        doc.rect(0, 0, W, H).fill('#071018');
        doc.restore();

        // Decorative subtle outer glow (thin)
        doc.save();
        doc.lineWidth(10).strokeColor('#08131B');
        doc.roundedRect(20, 20, W - 40, H - 40, 8).stroke();
        doc.restore();

        // Double gold border
        doc.save();
        doc.lineWidth(6).strokeColor('#C9A84D');
        doc.roundedRect(36, 36, W - 72, H - 72, 6).stroke();
        doc.lineWidth(2).strokeColor('#E8D2A0');
        doc.roundedRect(44, 44, W - 88, H - 88, 4).stroke();
        doc.restore();

        // Decorative 'circuit' corner art (simple stylized lines)
        const cornerOffset = 60;
        doc.save();
        doc.strokeColor('#0FA3C1').lineWidth(1);
        const drawCorner = (x: number, y: number, hor: number, ver: number, flipH = false, flipV = false) => {
          const signH = flipH ? -1 : 1;
          const signV = flipV ? -1 : 1;
          const startX = x;
          const startY = y;
          doc.moveTo(startX, startY).lineTo(startX + signH * hor * 0.4, startY).lineTo(startX + signH * hor * 0.4, startY + signV * ver * 0.25).stroke();
          doc.moveTo(startX + signH * hor * 0.6, startY).lineTo(startX + signH * hor, startY).stroke();
          doc.moveTo(startX, startY + signV * ver * 0.6).lineTo(startX, startY + signV * ver).stroke();
        };
        drawCorner(60, 60, cornerOffset, cornerOffset, false, false);
        drawCorner(W - 60, 60, -cornerOffset, cornerOffset, true, false);
        drawCorner(60, H - 60, cornerOffset, -cornerOffset, false, true);
        drawCorner(W - 60, H - 60, -cornerOffset, -cornerOffset, true, true);
        doc.restore();

        // Title block
        doc.save();
        doc.fillColor('#D4AF37').fontSize(14).font('Times-Roman');
        doc.text('MEGY AI', 0, 90, { align: 'center' });

        doc.fillColor('#D4AF37').fontSize(42).font('Times-Bold');
        doc.text('CERTIFICATE OF OWNERSHIP', 0, 120, { align: 'center' });
        doc.restore();

        // Subtitle
        doc.fillColor('rgba(255,255,255,0.6)').fontSize(12).font('Times-Roman');
        doc.text('This certifies that:', 0, 180, { align: 'center' });

        // Name
        doc.fillColor('#FFFFFF').fontSize(54).font('Times-Italic');
        doc.text(userName, 0, 210, { align: 'center' });

        // Project name
        doc.fillColor('#FFFFFF').fontSize(24).font('Times-Bold');
        doc.text('SOURCE ENERGY / MEGY AI', 0, 290, { align: 'center' });

        // Decorative separator line
        doc.save();
        doc.lineWidth(1).strokeColor('rgba(212,175,55,0.25)');
        doc.moveTo(W * 0.2, 330).lineTo(W * 0.8, 330).stroke();
        doc.restore();

        // Certificate metadata (left) and signature (right)
        const leftX = 90;
        const bottomY = H - 150;

        doc.fillColor('#D4AF37').fontSize(10).font('Times-Roman');
        doc.text('Certificate Number', leftX, bottomY);
        doc.fillColor('#FFFFFF').fontSize(16).text(`${certificateNumber} / 1000`, leftX, bottomY + 16);

        const rightX = W - 260;
        const formattedDate = new Date().toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        });

        doc.fillColor('#D4AF37').fontSize(10).text('Date of Issue', rightX, bottomY);
        doc.fillColor('#FFFFFF').fontSize(16).text(formattedDate, rightX, bottomY + 16);

        // Signature block
        doc.fillColor('#FFFFFF').fontSize(20).font('Times-Italic');
        doc.text('Ivan Lah', rightX, bottomY + 48, { align: 'left' });
        doc.fillColor('#D4AF37').fontSize(9).font('Times-Roman');
        doc.text('Founder & Visionary', rightX, bottomY + 72, { align: 'left' });

        // Wax/seal (red circular emblem)
        const sealX = W * 0.25;
        const sealY = bottomY + 40;
        doc.save();
        doc.circle(sealX, sealY, 36).fill('#7A1414');
        doc.circle(sealX, sealY, 34).stroke('#3d0000');
        doc.fillColor('#E8D2A0').fontSize(8).font('Times-Bold');
        doc.text('FOUNDER\'S SEAL', sealX - 30, sealY - 6, { width: 60, align: 'center' });
        doc.restore();

        // Small corner star decoration
        const drawStar = (cx: number, cy: number, r: number) => {
          const spikes = 5;
          let rot = (Math.PI / 2) * 3;
          let x = cx;
          let y = cy;
          const step = Math.PI / spikes;
          doc.moveTo(cx, cy - r);
          for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * r;
            y = cy + Math.sin(rot) * r;
            doc.lineTo(x, y);
            rot += step;
            x = cx + Math.cos(rot) * (r / 2);
            y = cy + Math.sin(rot) * (r / 2);
            doc.lineTo(x, y);
            rot += step;
          }
          doc.closePath();
          doc.fill('#E8D2A0');
        };

        drawStar(52, 52, 8);
        drawStar(W - 52, 52, 8);
        drawStar(52, H - 52, 8);
        drawStar(W - 52, H - 52, 8);

        doc.end();
      } catch (err) {
        console.error('[PDF-GEN] PDFKit error:', err);
        reject(new Error('Failed to generate PDF via PDFKit'));
      }
    });
  }


  private getEmailConfig(): any {
    const service = process.env.EMAIL_SERVICE;

    if (service && service !== "custom") {
      // Use predefined service (gmail, outlook, yahoo, etc.)
      return {
        service: service,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD,
        },
      };
    } else {
      // Use custom SMTP configuration
      return {
        host: process.env.EMAIL_HOST || "smtp.gmail.com",
        port: parseInt(process.env.EMAIL_PORT || "587"),
        secure: process.env.EMAIL_SECURE === "true" || false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD,
        },
      };
    }
  }


  // Test email configuration
  async testConnection(): Promise<EmailConnectionTest> {
    try {
      await this.transporter.verify();
      console.log("✅ Email service is configured correctly");
      return { success: true };
    } catch (error: any) {
      console.error("❌ Email service configuration error:", error);
      return { success: false, error: error.message };
    }
  }

  // Get formatted "from" field with name
  private getFromField(): string {
    const emailName = process.env.EMAIL_NAME;
    const emailUser = process.env.EMAIL_USER;
    return `${emailName} <${emailUser}>`;
  }

  // Send test email
  async sendTestEmail(toEmail: string): Promise<EmailTestResult> {
    try {
      const result = await this.transporter.sendMail({
        from: this.getFromField(),
        to: toEmail,
        subject: `Test Email - ${process.env.EMAIL_NAME || ""}`,
        html: `
          <h2>🎉 Email Configuration Test</h2>
          <p>If you receive this email, your Nodemailer configuration is working correctly!</p>
          <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
          <hr>
          <p><small>This is a test email from ${process.env.EMAIL_NAME || ""} backend service.</small></p>
        `,
      });

      console.log("✅ Test email sent successfully:", result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error: any) {
      console.error("❌ Failed to send test email:", error);
      return { success: false, error: error.message };
    }
  }

  // ─── 1. SIGNUP OTP ───────────────────────────────────────────────────────────
  async sendSignupOTP(
    email: string,
    userName: string = "Seeker",
    otp: string,
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Your verification code — Megi.ai`,
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f0f0;font-family:'Segoe UI',Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f0f0;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.18);">
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:44px 40px 32px;text-align:center;">
              <p style="margin:0 0 14px;font-size:11px;letter-spacing:0.3em;color:#D4AF37;text-transform:uppercase;">Source Energy — Megi.ai</p>
              <h1 style="margin:0 0 8px;font-size:24px;font-weight:300;color:#ffffff;letter-spacing:0.04em;">Verify your identity</h1>
              <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.4);font-style:italic;">One step before your path begins.</p>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:0 40px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.35),transparent);"></div></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:32px 40px 8px;">
              <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.6);line-height:1.8;">
                Dear <strong style="color:#ffffff;">${userName}</strong>, your verification code is below. Enter it to activate your account. It expires in <strong style="color:#ffffff;">10 minutes</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0B1221;padding:28px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg,rgba(212,175,55,0.07),rgba(212,175,55,0.02));border:1px solid rgba(212,175,55,0.3);border-radius:8px;">
                <tr>
                  <td style="padding:32px;text-align:center;">
                    <p style="margin:0 0 12px;font-size:10px;letter-spacing:0.25em;color:rgba(212,175,55,0.7);text-transform:uppercase;">Verification Code</p>
                    <p style="margin:0;font-size:42px;font-weight:700;color:#D4AF37;letter-spacing:0.18em;font-family:'Courier New',monospace;">${otp}</p>
                    <p style="margin:14px 0 0;font-size:12px;color:rgba(255,255,255,0.3);">Valid for 10 minutes only</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0B1221;padding:0 40px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:6px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.35);line-height:1.7;">
                      If you did not attempt to create an account on Megi.ai, disregard this email. Your address will not be used.
                      For support: <a href="mailto:ivan@megyai.com" style="color:#D4AF37;text-decoration:none;">ivan@megyai.com</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:24px 40px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);">
            <p style="margin:0 0 4px;font-size:10px;letter-spacing:0.22em;color:rgba(255,255,255,0.25);text-transform:uppercase;">Source Energy — Megi.ai</p>
            <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.2);">Puhova ulica 3, 1000 Ljubljana, Slovenia &nbsp;·&nbsp; Ivan Lah s.p.</p>
            <p style="margin:8px 0 0;font-size:11px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} Source Energy. All rights reserved.</p>
          </td></tr>
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      text: `SOURCE ENERGY — MEGI.AI\nVerify your identity\n\nDear ${userName},\n\nYour verification code: ${otp}\n\nValid for 10 minutes only.\nIf you did not attempt to sign up, disregard this email.\nSupport: ivan@megyai.com\n\n© ${new Date().getFullYear()} Source Energy — Megi.ai`,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log("[EMAIL] ✅ Signup OTP sent:", info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("[EMAIL] ❌ Signup OTP failed:", error);
      throw new Error("Failed to send signup OTP email");
    }
  }

  // ─── 2. WELCOME EMAIL ────────────────────────────────────────────────────────
  async sendWelcomeEmail(
    email: string,
    userName: string = "Seeker",
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Welcome to Megi.ai — your path begins now`,
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Megi.ai</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f0f0;font-family:'Segoe UI',Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f0f0;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.18);">
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:48px 40px 36px;text-align:center;">
              <p style="margin:0 0 16px;font-size:11px;letter-spacing:0.3em;color:#D4AF37;text-transform:uppercase;">Source Energy — Megi.ai</p>
              <h1 style="margin:0 0 10px;font-size:26px;font-weight:300;color:#ffffff;letter-spacing:0.04em;">Your path begins now.</h1>
              <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.4);font-style:italic;">Your account is verified and active.</p>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:0 40px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.35),transparent);"></div></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:36px 40px 28px;">
              <p style="margin:0 0 16px;font-size:15px;color:rgba(255,255,255,0.75);line-height:1.8;">Welcome, <strong style="color:#ffffff;">${userName}</strong>.</p>
              <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.55);line-height:1.8;">Your email has been verified. Megi is ready to read your energy, explore your natal chart, draw your cards, and map the path ahead. The stars have been waiting.</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0B1221;padding:0 40px 28px;">
              <p style="margin:0 0 18px;font-size:11px;letter-spacing:0.2em;color:#D4AF37;text-transform:uppercase;">What Awaits You</p>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;"><tr>
                <td width="36" valign="top"><div style="width:28px;height:28px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:50%;text-align:center;line-height:28px;font-size:13px;">🔮</div></td>
                <td style="padding-left:14px;"><p style="margin:0;font-size:14px;color:#ffffff;font-weight:600;">Natal Charts</p><p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.4);line-height:1.6;">Your birth chart decoded — planetary alignments, life destiny paths, zodiac soul signatures.</p></td>
              </tr></table>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;"><tr>
                <td width="36" valign="top"><div style="width:28px;height:28px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:50%;text-align:center;line-height:28px;font-size:13px;">🃏</div></td>
                <td style="padding-left:14px;"><p style="margin:0;font-size:14px;color:#ffffff;font-weight:600;">Tarot Readings</p><p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.4);line-height:1.6;">Divine card interpretation — past energies, present currents, future trajectories.</p></td>
              </tr></table>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;"><tr>
                <td width="36" valign="top"><div style="width:28px;height:28px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:50%;text-align:center;line-height:28px;font-size:13px;">🐾</div></td>
                <td style="padding-left:14px;"><p style="margin:0;font-size:14px;color:#ffffff;font-weight:600;">Animal Energy Scanning</p><p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.4);line-height:1.6;">Soul-bond readings between you and your canine companion. Karmic connections revealed.</p></td>
              </tr></table>
              <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
                <td width="36" valign="top"><div style="width:28px;height:28px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:50%;text-align:center;line-height:28px;font-size:13px;">🌙</div></td>
                <td style="padding-left:14px;"><p style="margin:0;font-size:14px;color:#ffffff;font-weight:600;">Fortune Telling & Divination</p><p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.4);line-height:1.6;">Timeline readings, life path crossroads, destiny windows, and future energy mapping.</p></td>
              </tr></table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0B1221;padding:0 40px 36px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg,rgba(212,175,55,0.08),rgba(212,175,55,0.02));border:1px solid rgba(212,175,55,0.25);border-radius:8px;">
                <tr><td style="padding:24px 28px;">
                  <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.25em;color:#D4AF37;text-transform:uppercase;">Founding Member Window — Still Open</p>
                  <p style="margin:0 0 10px;font-size:15px;color:#ffffff;font-weight:400;">Secure Lifetime Access for €400</p>
                  <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.45);line-height:1.7;">The first 1,000 members receive lifetime access and a physical card embedded with a <strong style="color:#D4AF37;">1-gram bar of Fine Gold 999.9</strong>. After card #1,000, this offer closes permanently and new members move to subscriptions.</p>
                </td></tr>
              </table>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:0 40px 28px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.3),transparent);"></div></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:0 40px 36px;">
              <p style="margin:0 0 12px;font-size:14px;color:rgba(255,255,255,0.5);line-height:1.8;font-style:italic;">"Every journey into the stars begins with a single step. Yours has already been taken."</p>
              <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.35);">Questions? <a href="mailto:ivan@megyai.com" style="color:#D4AF37;text-decoration:none;">ivan@megyai.com</a></p>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:24px 40px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);">
            <p style="margin:0 0 4px;font-size:10px;letter-spacing:0.22em;color:rgba(255,255,255,0.25);text-transform:uppercase;">Source Energy — Megi.ai</p>
            <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.2);">Puhova ulica 3, 1000 Ljubljana, Slovenia &nbsp;·&nbsp; Ivan Lah s.p.</p>
            <p style="margin:8px 0 0;font-size:11px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} Source Energy. All rights reserved.</p>
          </td></tr>
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      text: `SOURCE ENERGY — MEGI.AI\nYour path begins now.\n\nWelcome, ${userName}.\n\nYour email has been verified. Megi is ready.\n\nFOUNDING WINDOW STILL OPEN\nSecure Lifetime Access for €400. First 1,000 members only. Physical Fine Gold 999.9 card included.\n\nQuestions? ivan@megyai.com\n\n© ${new Date().getFullYear()} Source Energy — Megi.ai`,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log("[EMAIL] ✅ Welcome email sent:", info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("[EMAIL] ❌ Welcome email failed:", error);
      throw new Error("Failed to send welcome email");
    }
  }

  // ─── 3. PASSWORD RESET OTP ───────────────────────────────────────────────────
  async sendOTPEmail(
    email: string,
    otp: string,
    userName: string = "Seeker",
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Your password reset code — Megi.ai`,
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f0f0;font-family:'Segoe UI',Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f0f0;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.18);">
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:44px 40px 32px;text-align:center;">
              <p style="margin:0 0 14px;font-size:11px;letter-spacing:0.3em;color:#D4AF37;text-transform:uppercase;">Source Energy — Megi.ai</p>
              <h1 style="margin:0 0 8px;font-size:24px;font-weight:300;color:#ffffff;letter-spacing:0.04em;">Password reset requested</h1>
              <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.4);font-style:italic;">Use the code below to regain access.</p>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:0 40px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.35),transparent);"></div></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:32px 40px 8px;">
              <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.6);line-height:1.8;">
                Dear <strong style="color:#ffffff;">${userName}</strong>, a password reset was requested for your Megi.ai account. Enter the code below to proceed. It expires in <strong style="color:#ffffff;">10 minutes</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0B1221;padding:28px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg,rgba(212,175,55,0.07),rgba(212,175,55,0.02));border:1px solid rgba(212,175,55,0.3);border-radius:8px;">
                <tr>
                  <td style="padding:32px;text-align:center;">
                    <p style="margin:0 0 12px;font-size:10px;letter-spacing:0.25em;color:rgba(212,175,55,0.7);text-transform:uppercase;">Reset Code</p>
                    <p style="margin:0;font-size:42px;font-weight:700;color:#D4AF37;letter-spacing:0.18em;font-family:'Courier New',monospace;">${otp}</p>
                    <p style="margin:14px 0 0;font-size:12px;color:rgba(255,255,255,0.3);">Valid for 10 minutes only</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0B1221;padding:0 40px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:6px;">
                <tr><td style="padding:16px 20px;">
                  <p style="margin:0 0 6px;font-size:12px;color:rgba(255,255,255,0.25);line-height:1.7;">Never share this code with anyone. Megi will never ask for it.</p>
                  <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.25);line-height:1.7;">If you did not request a reset, disregard this email. Contact: <a href="mailto:ivan@megyai.com" style="color:#D4AF37;text-decoration:none;">ivan@megyai.com</a></p>
                </td></tr>
              </table>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:24px 40px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);">
            <p style="margin:0 0 4px;font-size:10px;letter-spacing:0.22em;color:rgba(255,255,255,0.25);text-transform:uppercase;">Source Energy — Megi.ai</p>
            <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.2);">Puhova ulica 3, 1000 Ljubljana, Slovenia &nbsp;·&nbsp; Ivan Lah s.p.</p>
            <p style="margin:8px 0 0;font-size:11px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} Source Energy. All rights reserved.</p>
          </td></tr>
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      text: `SOURCE ENERGY — MEGI.AI\nPassword reset requested.\n\nDear ${userName},\n\nYour reset code: ${otp}\n\nValid for 10 minutes only. Never share this code.\nIf you did not request a reset, disregard this email.\nSupport: ivan@megyai.com\n\n© ${new Date().getFullYear()} Source Energy — Megi.ai`,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log("[EMAIL] ✅ Password reset OTP sent:", info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("[EMAIL] ❌ Password reset OTP failed:", error);
      throw new Error("Failed to send OTP email");
    }
  }

  // ─── 4. PASSWORD RESET CONFIRMATION ─────────────────────────────────────────
  async sendPasswordResetConfirmation(
    email: string,
    userName: string = "Seeker",
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Your password has been reset — Megi.ai`,
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset Confirmed</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f0f0;font-family:'Segoe UI',Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f0f0;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.18);">
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:44px 40px 32px;text-align:center;">
              <p style="margin:0 0 14px;font-size:11px;letter-spacing:0.3em;color:#D4AF37;text-transform:uppercase;">Source Energy — Megi.ai</p>
              <h1 style="margin:0 0 8px;font-size:24px;font-weight:300;color:#ffffff;letter-spacing:0.04em;">Password successfully reset</h1>
              <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.4);font-style:italic;">Your access has been restored.</p>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:0 40px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.35),transparent);"></div></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:36px 40px 28px;">
              <p style="margin:0 0 20px;font-size:15px;color:rgba(255,255,255,0.7);line-height:1.8;">
                Dear <strong style="color:#ffffff;">${userName}</strong>, your Megi.ai password has been successfully changed. You may now log in with your new credentials.
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg,rgba(212,175,55,0.07),rgba(212,175,55,0.02));border:1px solid rgba(212,175,55,0.25);border-radius:8px;margin-bottom:20px;">
                <tr><td style="padding:24px 28px;text-align:center;">
                  <p style="margin:0 0 6px;font-size:22px;">✦</p>
                  <p style="margin:0;font-size:15px;color:#ffffff;font-weight:400;">Your account is secure and ready.</p>
                </td></tr>
              </table>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:6px;">
                <tr><td style="padding:18px 20px;">
                  <p style="margin:0 0 8px;font-size:12px;color:rgba(255,255,255,0.35);line-height:1.7;">If you did not make this change, contact us immediately at <a href="mailto:ivan@megyai.com" style="color:#D4AF37;text-decoration:none;">ivan@megyai.com</a> — your account may have been accessed without your knowledge.</p>
                  <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.25);line-height:1.7;">For your protection: use a strong unique password and never share your credentials.</p>
                </td></tr>
              </table>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:24px 40px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);">
            <p style="margin:0 0 4px;font-size:10px;letter-spacing:0.22em;color:rgba(255,255,255,0.25);text-transform:uppercase;">Source Energy — Megi.ai</p>
            <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.2);">Puhova ulica 3, 1000 Ljubljana, Slovenia &nbsp;·&nbsp; Ivan Lah s.p.</p>
            <p style="margin:8px 0 0;font-size:11px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} Source Energy. All rights reserved.</p>
          </td></tr>
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      text: `SOURCE ENERGY — MEGI.AI\nPassword successfully reset.\n\nDear ${userName},\n\nYour password has been changed. You may now log in.\n\nIf you did not make this change, contact ivan@megyai.com immediately.\n\n© ${new Date().getFullYear()} Source Energy — Megi.ai`,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log(
        "[EMAIL] ✅ Password reset confirmation sent:",
        info.messageId,
      );
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("[EMAIL] ❌ Password reset confirmation failed:", error);
      throw new Error("Failed to send confirmation email");
    }
  }

  // --- . THE UPDATED SEND FUNCTION ---
async sendEnergyCardPurchaseEmail(
  email: string,
  userName: string = "Founding Member",
  certificateNumber: string = "0001",
): Promise<{ success: boolean; messageId?: string }> {
  console.log("[EMAIL] Starting energy card email send:" );

  // 1. EVALUATE DATA FIRST: (no in-email metadata required; PDF contains full layout)
  // Use a simple transactional email body; the styled certificate is sent as a PDF attachment.
  const certificateHtml = `
    <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width,initial-scale=1" />
            <title>Your Founding Equity Certificate</title>
          </head>
          <body style="margin:0;padding:0;background-color:#f0f0f0;font-family:Segoe UI,Arial,Helvetica,sans-serif;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f0f0f0;padding:28px 12px;">
              <tr>
                <td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="border-radius:12px;overflow:hidden;box-shadow:0 6px 30px rgba(0,0,0,0.12);">
                    <tr><td style="height:4px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
                    <tr>
                      <td style="background-color:#0B1221;padding:36px 36px 24px;text-align:center;">
                        <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.3em;color:#D4AF37;text-transform:uppercase;">Source Energy — Megy.ai</p>
                        <h1 style="margin:0;font-weight:300;color:#ffffff;font-size:20px;">Your Founding Equity Certificate</h1>
                        <p style="margin:8px 0 0;color:rgba(255,255,255,0.55);font-size:13px;">Thank you for becoming a Founding Member. Your official certificate is attached as a PDF.</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="background-color:#ffffff;padding:22px 28px;border-bottom:1px solid rgba(0,0,0,0.04);">
                        <p style="margin:0 0 12px;color:#111;font-size:14px;">Hi <strong>${userName}</strong>,</p>
                        <p style="margin:0 0 12px;color:#333;font-size:13px;">Attached is your certificate for the Founding Energy Card. Keep this file for your records — it contains your certificate number and issue date.</p>

                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-top:8px;">
                          <tr>
                            <td style="vertical-align:top;padding:12px;background:linear-gradient(135deg,rgba(212,175,55,0.04),rgba(212,175,55,0.01));border:1px solid rgba(212,175,55,0.12);border-radius:8px;width:55%;">
                              <p style="margin:0;color:#A67C1A;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;">Certificate Number</p>
                              <p style="margin:6px 0 0;font-size:18px;color:#111;font-weight:700;">${certificateNumber}</p>
                            </td>
                            <td style="width:8px"></td>
                            <td style="vertical-align:top;padding:12px;border-radius:8px;">
                              <p style="margin:0;color:#A67C1A;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;">Support</p>
                              <p style="margin:6px 0 0;font-size:13px;color:#333;">Reply to this email or contact <a href="mailto:ivan@megyai.com" style="color:#D4AF37;text-decoration:none;">ivan@megyai.com</a></p>
                            </td>
                          </tr>
                        </table>

                        <p style="margin:16px 0 0;color:#666;font-size:12px;">If you did not request this or need help, contact us immediately.</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="background-color:#0B1221;padding:18px 28px;text-align:center;border-top:1px solid rgba(212,175,55,0.08);">
                        <p style="margin:0;color:rgba(255,255,255,0.45);font-size:12px;">© ${new Date().getFullYear()} Source Energy — Megy.ai</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>`
  ;

  const certificateText = `Hi ${userName},

Thank you for becoming a Founding member. Attached to this email is your official certificate (PDF).

Certificate Number: ${certificateNumber}

If you have any questions or need assistance, reply to this email and we'll help you.

Best regards,
Megy AI Team`;

  try {
    let attachments:
      | Array<{
          filename: string;
          content: Buffer;
          contentType: string;
        }>
      | undefined;

    try {
      const pdfBuffer = await this.generatePdfBuffer(userName, certificateNumber);
      console.log("[EMAIL] PDF generated for energy card email");
      attachments = [
        {
          filename: `MegyAI_Certificate_${certificateNumber}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ];
    } catch (pdfError) {
      console.warn("[EMAIL] PDF generation failed, sending without attachment:", pdfError);
      attachments = undefined;
    }

    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Your Founding Equity Certificate — #${certificateNumber}`,
      html: certificateHtml,
      text: certificateText,
      ...(attachments ? { attachments } : {}),
    };

    const info = await this.transporter.sendMail(mailOptions);
    console.log("[EMAIL] Energy card email sent:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("[EMAIL ERROR]:", error);
    return { success: false };
  }
}

  // ─── 6. WISHLIST WELCOME ─────────────────────────────────────────────────────
  async sendWishlistWelcomeEmail(
    email: string,
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `You're in — Megi.ai Founding 1,000`,
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to the Founding 1,000</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f0f0;font-family:'Segoe UI',Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f0f0;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.18);">
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:48px 40px 36px;text-align:center;">
              <p style="margin:0 0 16px;font-size:11px;letter-spacing:0.3em;color:#D4AF37;text-transform:uppercase;">Source Energy — Megi.ai</p>
              <h1 style="margin:0 0 8px;font-size:28px;font-weight:300;color:#ffffff;letter-spacing:0.05em;">You are among the Founding 1,000.</h1>
              <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.45);font-style:italic;">This window was not open to everyone. You found it.</p>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:0 40px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.4),transparent);"></div></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:36px 40px 28px;">
              <p style="margin:0 0 16px;font-size:15px;color:rgba(255,255,255,0.65);line-height:1.8;">You have joined the priority waitlist for Megi.ai. As a Founding 1,000 member, you will receive access <strong style="color:#ffffff;">24 hours before the general public</strong> — giving you first right to secure your place before the founding window closes forever.</p>
              <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.55);line-height:1.8;">More details are on their way. Stay aligned.</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#0B1221;padding:0 40px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg,rgba(212,175,55,0.08),rgba(212,175,55,0.02));border:1px solid rgba(212,175,55,0.25);border-radius:8px;">
                <tr><td style="padding:28px;">
                  <p style="margin:0 0 10px;font-size:10px;letter-spacing:0.25em;color:#D4AF37;text-transform:uppercase;">What You Are Securing</p>
                  <p style="margin:0 0 12px;font-size:15px;color:#ffffff;font-weight:400;">Energy Card — Founding Member Edition</p>
                  <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.5);line-height:1.7;">Lifetime access to all 4 Megi AI pillars — Natal Charts, Tarot, Animal Energy Scanning, and Divination — for a single one-time investment of <strong style="color:#ffffff;">€400</strong>. Each card is embedded with a <strong style="color:#D4AF37;">1-gram bar of Fine Gold 999.9</strong>. After card #1,000, this offer closes permanently and new members move to subscriptions.</p>
                </td></tr>
              </table>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:0 40px 28px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.3),transparent);"></div></td></tr>
          <tr>
            <td style="background-color:#0B1221;padding:0 40px 36px;">
              <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.4);line-height:1.8;">Questions? <a href="mailto:ivan@megyai.com" style="color:#D4AF37;text-decoration:none;">ivan@megyai.com</a></p>
            </td>
          </tr>
          <tr><td style="background-color:#0B1221;padding:24px 40px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);">
            <p style="margin:0 0 4px;font-size:10px;letter-spacing:0.22em;color:rgba(255,255,255,0.25);text-transform:uppercase;">Source Energy — Megi.ai</p>
            <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.2);">Puhova ulica 3, 1000 Ljubljana, Slovenia &nbsp;·&nbsp; Ivan Lah s.p.</p>
            <p style="margin:8px 0 0;font-size:11px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} Source Energy. All rights reserved.</p>
          </td></tr>
          <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      text: `SOURCE ENERGY — MEGI.AI\nYou are among the Founding 1,000.\n\nYou have joined the priority waitlist for Megi.ai. As a Founding 1,000 member, you will receive access 24 hours before the general public.\n\nWHAT YOU ARE SECURING\nEnergy Card — Founding Member Edition\nLifetime access to all 4 Megi AI pillars for €400 (one-time). Each card is embedded with a 1-gram bar of Fine Gold 999.9. After card #1,000, this offer closes permanently.\n\nMore details coming soon. Stay aligned.\n\nQuestions? ivan@megyai.com\n\n© ${new Date().getFullYear()} Source Energy — Megi.ai | Puhova ulica 3, 1000 Ljubljana | Ivan Lah s.p.`,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log("[EMAIL] ✅ Wishlist welcome email sent:", info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("[EMAIL] ❌ Wishlist welcome email failed:", error);
      return { success: false };
    }
  }
}

export default new EmailService();
