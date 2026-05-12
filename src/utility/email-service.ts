import { createRequire } from "module";
import * as nodemailer from 'nodemailer';

const require = createRequire(import.meta.url);
const html_to_pdf = require('html-pdf-node');
import { EmailTestResult, EmailConnectionTest } from "./dto/utility.dto.js";

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Initialize your transporter here
    this.transporter = nodemailer.createTransport(this.getEmailConfig());
  }

  // --- 1. THE MISSING HELPER FUNCTION ---
  private async generatePdfBuffer(htmlContent: string): Promise<Buffer> {
    const options = {
      format: 'A4',
      landscape: true,
      printBackground: true,
      margin: { top: "0px", right: "0px", bottom: "0px", left: "0px" }
    };

    const file = { content: htmlContent };

    try {
      // Returns a Buffer of the generated PDF
      return await html_to_pdf.generatePdf(file, options);
    } catch (error) {
      console.error("[PDF-GEN] Error creating PDF buffer:", error);
      throw new Error("Failed to generate PDF attachment.");
    }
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

//   async sendEnergyCardPurchaseEmail(
//     email: string,
//     userName: string = "Founding Member",
//   ): Promise<{ success: boolean; messageId?: string }> {
//     const mailOptions = {
//       from: this.getFromField(),
//       to: email,
//       subject: `Your Energy Card is confirmed — Welcome, Founding Member`,
//       html: `<!DOCTYPE html>
// <html lang="en">
// <head>
//   <meta charset="utf-8">
//   <meta name="viewport" content="width=device-width, initial-scale=1.0">
//   <title>Energy Card Confirmed</title>
// </head>
// <body style="margin:0;padding:0;background-color:#f0f0f0;font-family:'Segoe UI',Georgia,serif;">
//   <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f0f0;">
//     <tr>
//       <td align="center" style="padding:40px 16px;">
//         <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.18);">
//           <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
//           <tr>
//             <td style="background-color:#0B1221;padding:48px 40px 36px;text-align:center;">
//               <p style="margin:0 0 16px;font-size:11px;letter-spacing:0.3em;color:#D4AF37;text-transform:uppercase;">Source Energy</p>
//               <h1 style="margin:0 0 8px;font-size:28px;font-weight:300;color:#ffffff;letter-spacing:0.05em;">You are now a Founding Member.</h1>
//               <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.45);font-style:italic;">The window you entered through will not open again.</p>
//             </td>
//           </tr>
//           <tr><td style="background-color:#0B1221;padding:0 40px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.4),transparent);"></div></td></tr>
//           <tr>
//             <td style="background-color:#0B1221;padding:36px 40px 8px;">
//               <p style="margin:0 0 16px;font-size:15px;color:rgba(255,255,255,0.75);line-height:1.7;">Dear <strong style="color:#ffffff;">${userName}</strong>,</p>
//               <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.6);line-height:1.8;">Your Energy Card has been confirmed. Your payment has been processed securely via Stripe, and your Lifetime Access is now active. You are among the first 1,000 visionaries who secured this — before the founding window closes forever.</p>
//             </td>
//           </tr>
//           <tr>
//             <td style="background-color:#0B1221;padding:28px 40px;">
//               <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg,rgba(212,175,55,0.08),rgba(212,175,55,0.03));border:1px solid rgba(212,175,55,0.25);border-radius:8px;">
//                 <tr><td style="padding:28px 28px 8px;text-align:center;">
//                   <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.25em;color:#D4AF37;text-transform:uppercase;">Physical Reward</p>
//                   <p style="margin:0;font-size:18px;color:#ffffff;font-weight:400;">Energy Card — Founding Member Edition</p>
//                 </td></tr>
//                 <tr><td style="padding:16px 28px 28px;text-align:center;">
//                   <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.55);line-height:1.7;">Your physical card — embedded with a <strong style="color:#D4AF37;">1-gram bar of Fine Gold 999.9</strong> — will be shipped to you. Issued only to the first 1,000 founding members. No further cards will ever be produced.</p>
//                 </td></tr>
//               </table>
//             </td>
//           </tr>
//           <tr>
//             <td style="background-color:#0B1221;padding:0 40px 28px;">
//               <p style="margin:0 0 20px;font-size:11px;letter-spacing:0.2em;color:#D4AF37;text-transform:uppercase;">What You Now Hold</p>
//               <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;"><tr>
//                 <td width="36" valign="top"><div style="width:28px;height:28px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:50%;text-align:center;line-height:28px;font-size:13px;">🔮</div></td>
//                 <td style="padding-left:14px;"><p style="margin:0;font-size:14px;color:#ffffff;font-weight:600;">Lifetime Access — All 4 Pillars</p><p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.45);line-height:1.6;">Natal Charts, Tarot Readings, Animal Energy Scanning, Fortune Telling. No subscriptions. No renewals. Ever.</p></td>
//               </tr></table>
//               <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;"><tr>
//                 <td width="36" valign="top"><div style="width:28px;height:28px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:50%;text-align:center;line-height:28px;font-size:13px;">✦</div></td>
//                 <td style="padding-left:14px;"><p style="margin:0;font-size:14px;color:#ffffff;font-weight:600;">Founding Member Status — Permanent</p><p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.45);line-height:1.6;">After card #1,000, all new members move to subscriptions. Your access is grandfathered — it never expires.</p></td>
//               </tr></table>
//               <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;"><tr>
//                 <td width="36" valign="top"><div style="width:28px;height:28px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:50%;text-align:center;line-height:28px;font-size:13px;">🪙</div></td>
//                 <td style="padding-left:14px;"><p style="margin:0;font-size:14px;color:#ffffff;font-weight:600;">1g Fine Gold 999.9 — Physical Asset</p><p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.45);line-height:1.6;">Real certified fine gold embedded in your card. A tangible asset that holds value beyond the digital realm.</p></td>
//               </tr></table>
//               <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
//                 <td width="36" valign="top"><div style="width:28px;height:28px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:50%;text-align:center;line-height:28px;font-size:13px;">↗</div></td>
//                 <td style="padding-left:14px;"><p style="margin:0;font-size:14px;color:#ffffff;font-weight:600;">Referral Path — Optional</p><p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.45);line-height:1.6;">Refer 10 members → full €400 refund. From referral 11 onward → 5% commission per sale.</p></td>
//               </tr></table>
//             </td>
//           </tr>
//           <tr><td style="background-color:#0B1221;padding:0 40px 28px;"><div style="height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.3),transparent);"></div></td></tr>
//           <tr>
//             <td style="background-color:#0B1221;padding:0 40px 36px;">
//               <p style="margin:0 0 12px;font-size:14px;color:rgba(255,255,255,0.55);line-height:1.8;font-style:italic;">"The stars aligned for this moment. You recognized it. That is not coincidence — that is destiny in motion."</p>
//               <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.4);">Questions? <a href="mailto:ivan@megyai.com" style="color:#D4AF37;text-decoration:none;">ivan@megyai.com</a></p>
//             </td>
//           </tr>
//           <tr><td style="background-color:#0B1221;padding:24px 40px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);">
//             <p style="margin:0 0 4px;font-size:10px;letter-spacing:0.22em;color:rgba(255,255,255,0.25);text-transform:uppercase;">Source Energy — Megi.ai</p>
//             <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.2);">Puhova ulica 3, 1000 Ljubljana, Slovenia &nbsp;·&nbsp; Ivan Lah s.p.</p>
//             <p style="margin:8px 0 0;font-size:11px;color:rgba(255,255,255,0.2);">© ${new Date().getFullYear()} Source Energy. All rights reserved.</p>
//           </td></tr>
//           <tr><td style="height:3px;background:linear-gradient(90deg,transparent,#D4AF37,transparent);"></td></tr>
//         </table>
//       </td>
//     </tr>
//   </table>
// </body>
// </html>`,
//       text: `SOURCE ENERGY — MEGI.AI\nYou are now a Founding Member.\n\nDear ${userName},\n\nYour Energy Card is confirmed. Lifetime Access is now active.\nPhysical card with 1-gram bar of Fine Gold 999.9 will be shipped to you.\n\nReferral: Refer 10 members → full €400 refund. From #11 → 5% commission.\n\n"The stars aligned for this moment. That is not coincidence — that is destiny in motion."\n\nQuestions? ivan@megyai.com\n\n© ${new Date().getFullYear()} Source Energy — Megi.ai`,
//     };

//     try {
//       const info = await this.transporter.sendMail(mailOptions);
//       console.log(
//         "[EMAIL] ✅ Energy card purchase email sent:",
//         info.messageId,
//       );
//       return { success: true, messageId: info.messageId };
//     } catch (error) {
//       console.error("[EMAIL] ❌ Energy card purchase email failed:", error);
//       return { success: false };
//     }
//   }


  // --- 2. THE UPDATED SEND FUNCTION ---
async sendEnergyCardPurchaseEmail(
  email: string,
  userName: string = "Founding Member",
  certificateNumber: string = "0001",
): Promise<{ success: boolean; messageId?: string }> {

  // 1. EVALUATE DATA FIRST: Create local variables to ensure they are injected
  const formattedDate = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
  const certDisplay = `${certificateNumber} / 1000`;

  // 2. DEFINE HTML: Use a template literal to bake the values into the string
  const certificateHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { margin: 0; padding: 0; background-color: #05080A; color: #ffffff; font-family: serif; }
        .cert-container {
          width: 1000px; height: 700px; padding: 20px;
          background-color: #0B1221; border: 12px solid #05080A;
          box-sizing: border-box; display: flex; align-items: center; justify-content: center;
        }
        .inner-border {
          border: 1px solid #D4AF37; height: 90%; width: 94%;
          box-sizing: border-box; padding: 40px; text-align: center;
          display: flex; flex-direction: column;
        }
        .header { color: #D4AF37; letter-spacing: 6px; font-weight: bold; margin-bottom: 20px; font-family: sans-serif; }
        .title { color: #D4AF37; font-size: 44px; text-transform: uppercase; margin: 0; letter-spacing: 2px; }
        .name { font-size: 55px; font-style: italic; margin: 25px 0; border-bottom: 1px solid rgba(212,175,55,0.5); display: inline-block; padding: 0 50px; color: #ffffff; }
        .project { font-size: 28px; letter-spacing: 4px; text-transform: uppercase; margin: 15px 0; color: #ffffff; }

        /* FOOTER FIX: Uses a table to guarantee no overlap like in image_911c5f.png */
        .footer-table { width: 100%; margin-top: auto; border-collapse: collapse; }
        .label { color: #D4AF37; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; font-family: sans-serif; }
        .val { font-size: 16px; margin: 5px 0 0; color: #ffffff; }
        .sig-box { border-top: 1px solid #ffffff; display: inline-block; padding-top: 10px; width: 220px; text-align: right; }
      </style>
    </head>
    <body>
      <div class="cert-container">
        <div class="inner-border">
          <div class="header">MEGY AI</div>
          <h1 class="title">Certificate of Ownership</h1>
          <p style="color: rgba(255,255,255,0.5); margin-top: 30px;">This certifies that:</p>
          <div class="name">${userName}</div>
          <p style="color: rgba(255,255,255,0.5);">is the official holder of 1 (one) share in the project:</p>
          <div class="project">SOURCE ENERGY / MEGY AI</div>

          <table class="footer-table">
            <tr>
              <td align="left" valign="bottom" style="width: 50%; padding-bottom: 10px;">
                <p class="label">Certificate Number</p>
                <p class="val">${certDisplay}</p>
                <div style="height: 25px;"></div>
                <p class="label">Date of Issue</p>
                <p class="val">${formattedDate}</p>
              </td>
              <td align="right" valign="bottom" style="width: 50%; padding-bottom: 10px;">
                <div class="sig-box">
                  <p style="font-size: 24px; font-style: italic; margin: 0;">Ivan Lah</p>
                  <p class="label" style="font-size: 9px;">Founder & Visionary</p>
                </div>
              </td>
            </tr>
          </table>
        </div>
      </div>
    </body>
    </html>
  `;

  // 3. GENERATE BUFFER: Pass the already evaluated HTML string
  const pdfBuffer = await this.generatePdfBuffer(certificateHtml);

  // 4. SEND EMAIL
  const mailOptions = {
    from: this.getFromField(),
    to: email,
    subject: `Your Founding Equity Certificate — #${certificateNumber}`,
    html: `<p>Dear ${userName}, please find your official equity certificate attached for Source Energy.</p>`,
    attachments: [
      {
        filename: `MegyAI_Certificate_${certificateNumber}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }
    ]
  };

  try {
    const info = await this.transporter.sendMail(mailOptions);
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
