import nodemailer, { Transporter } from "nodemailer";
import { EmailTestResult, EmailConnectionTest } from "./dto/utility.dto.js";

class EmailService {
  private transporter: Transporter;

  constructor() {
    // Configure transporter based on EMAIL_SERVICE or custom SMTP
    const emailConfig = this.getEmailConfig();
    this.transporter = nodemailer.createTransport(emailConfig);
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

  async sendOTPEmail(
    email: string,
    otp: string,
    userName: string = "User",
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Password Reset OTP - ${process.env.EMAIL_NAME || ""}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Password Reset OTP</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 20px auto;
              background: white;
              border-radius: 10px;
              box-shadow: 0 0 20px rgba(0,0,0,0.1);
              overflow: hidden;
            }
            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .header h1 {
              margin: 0;
              font-size: 28px;
              font-weight: 300;
            }
            .content {
              padding: 40px 30px;
            }
            .otp-box {
              background: #f8f9fa;
              border: 2px dashed #667eea;
              border-radius: 8px;
              padding: 20px;
              text-align: center;
              margin: 20px 0;
            }
            .otp-code {
              font-size: 32px;
              font-weight: bold;
              color: #667eea;
              letter-spacing: 5px;
              font-family: 'Courier New', monospace;
            }
            .warning {
              background: #fff3cd;
              border: 1px solid #ffeaa7;
              border-radius: 5px;
              padding: 15px;
              margin: 20px 0;
              color: #856404;
            }
            .footer {
              background: #f8f9fa;
              padding: 20px 30px;
              text-align: center;
              color: #6c757d;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Password Reset Request</h1>
            </div>
            <div class="content">
              <h2>Hello ${userName}!</h2>
              <p>We received a request to reset your password for your ${process.env.EMAIL_NAME || ""} account.</p>

              <div class="otp-box">
                <p><strong>Your OTP Code:</strong></p>
                <div class="otp-code">${otp}</div>
                <p style="margin: 10px 0 0 0; font-size: 14px; color: #666;">
                  This code expires in 10 minutes
                </p>
              </div>

              <p>Please enter this OTP code in the password reset form to continue.</p>

              <div class="warning">
                <strong>⚠️ Security Notice:</strong><br>
                • Never share this OTP with anyone<br>
                • This code expires in 10 minutes<br>
                • If you didn't request this reset, please ignore this email
              </div>

              <p>If you're having trouble, contact our support team.</p>
            </div>
            <div class="footer">
              <p>This is an automated email from ${process.env.EMAIL_NAME || ""}</p>
              <p>© ${new Date().getFullYear()} ${process.env.EMAIL_NAME || ""}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
Password Reset OTP - ${process.env.EMAIL_NAME || ""}

Hello ${userName}!

We received a request to reset your password for your ${process.env.EMAIL_NAME || ""} account.

Your OTP Code: ${otp}

This code expires in 10 minutes.

Please enter this OTP code in the password reset form to continue.

Security Notice:
- Never share this OTP with anyone
- This code expires in 10 minutes
- If you didn't request this reset, please ignore this email

© ${new Date().getFullYear()} ${process.env.EMAIL_NAME || ""}. All rights reserved.
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log("OTP email sent successfully:", info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("Failed to send OTP email:", error);
      throw new Error("Failed to send OTP email");
    }
  }

  async sendPasswordResetConfirmation(
    email: string,
    userName: string = "User",
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Password Reset Successful - ${process.env.EMAIL_NAME || ""}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Password Reset Successful</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 20px auto;
              background: white;
              border-radius: 10px;
              box-shadow: 0 0 20px rgba(0,0,0,0.1);
              overflow: hidden;
            }
            .header {
              background: linear-gradient(135deg, #00b894 0%, #00a085 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .header h1 {
              margin: 0;
              font-size: 28px;
              font-weight: 300;
            }
            .content {
              padding: 40px 30px;
            }
            .success-box {
              background: #d4edda;
              border: 1px solid #c3e6cb;
              border-radius: 8px;
              padding: 20px;
              text-align: center;
              margin: 20px 0;
              color: #155724;
            }
            .footer {
              background: #f8f9fa;
              padding: 20px 30px;
              text-align: center;
              color: #6c757d;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ Password Reset Successful</h1>
            </div>
            <div class="content">
              <h2>Hello ${userName}!</h2>
              <p>Your password has been successfully reset for your ${process.env.EMAIL_NAME || ""} account.</p>

              <div class="success-box">
                <h3>🎉 All Done!</h3>
                <p>You can now log in with your new password.</p>
              </div>

              <p>If you didn't make this change, please contact our support team immediately.</p>

              <p>For your security, we recommend:</p>
              <ul>
                <li>Using a strong, unique password</li>
                <li>Enabling two-factor authentication if available</li>
                <li>Logging out of all devices and logging back in</li>
              </ul>
            </div>
            <div class="footer">
              <p>This is an automated email from ${process.env.EMAIL_NAME || ""}</p>
              <p>© ${new Date().getFullYear()} ${process.env.EMAIL_NAME || ""}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
Password Reset Successful - ${process.env.EMAIL_NAME || ""}

Hello ${userName}!

Your password has been successfully reset for your ${process.env.EMAIL_NAME || ""} account.

You can now log in with your new password.

If you didn't make this change, please contact our support team immediately.

For your security, we recommend:
- Using a strong, unique password
- Enabling two-factor authentication if available
- Logging out of all devices and logging back in

© ${new Date().getFullYear()} ${process.env.EMAIL_NAME || ""}. All rights reserved.
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log(
        "Password reset confirmation email sent successfully:",
        info.messageId,
      );
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("Failed to send confirmation email:", error);
      throw new Error("Failed to send confirmation email");
    }
  }

  // Send signup OTP email
  async sendSignupOTP(
    email: string,
    userName: string = "User",
    otp: string,
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Verify Your Email - ${process.env.EMAIL_NAME || ""}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Email Verification</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background-color: #ffffff;
              padding: 20px;
              border-radius: 8px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              padding: 20px 0;
              border-bottom: 2px solid #007bff;
            }
            .header h2 {
              color: #007bff;
              margin: 0;
            }
            .content {
              padding: 20px 0;
            }
            .otp-box {
              background-color: #f8f9fa;
              border-left: 4px solid #007bff;
              padding: 15px;
              margin: 20px 0;
              text-align: center;
            }
            .otp-code {
              font-size: 32px;
              font-weight: bold;
              color: #007bff;
              letter-spacing: 5px;
              font-family: 'Courier New', monospace;
            }
            .note {
              background-color: #fff3cd;
              border-left: 4px solid #ffc107;
              padding: 15px;
              margin: 20px 0;
              color: #856404;
            }
            .footer {
              text-align: center;
              padding: 20px 0;
              border-top: 1px solid #e0e0e0;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>Welcome to ${process.env.EMAIL_NAME || ""}! 🎉</h2>
            </div>
            <div class="content">
              <p>Hello <strong>${userName}</strong>,</p>
              <p>Thank you for signing up! To complete your registration and verify your email address, please use the following OTP:</p>

              <div class="otp-box">
                <p style="margin: 0 0 10px 0; color: #666; font-size: 14px;">Your Verification Code</p>
                <div class="otp-code">${otp}</div>
              </div>

              <p><strong>This OTP will expire in 10 minutes.</strong></p>

              <div class="note">
                <p><strong>⚠️ Security Notice:</strong></p>
                <p>If you didn't create an account on ${process.env.EMAIL_NAME || ""}, you can safely ignore this email or contact our support team.</p>
              </div>

              <p>Steps to verify your email:</p>
              <ol>
                <li>Copy the OTP code above</li>
                <li>Go to the verification page</li>
                <li>Paste the OTP and submit</li>
              </ol>
            </div>
            <div class="footer">
              <p>This is an automated email from ${process.env.EMAIL_NAME || ""}</p>
              <p>© ${new Date().getFullYear()} ${process.env.EMAIL_NAME || ""}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
Welcome to ${process.env.EMAIL_NAME || ""}!

Hello ${userName},

Thank you for signing up! To complete your registration and verify your email address, please use the following OTP:

${otp}

This OTP will expire in 10 minutes.

Security Notice:
If you didn't create an account on ${process.env.EMAIL_NAME || ""}, you can safely ignore this email or contact our support team.

Steps to verify your email:
1. Copy the OTP code
2. Go to the verification page
3. Paste the OTP and submit

© ${new Date().getFullYear()} ${process.env.EMAIL_NAME || ""}. All rights reserved.
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log("Signup OTP email sent successfully:", info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("Failed to send signup OTP email:", error);
      throw new Error("Failed to send signup OTP email");
    }
  }

  // Send welcome email after successful signup
  async sendWelcomeEmail(
    email: string,
    userName: string = "User",
  ): Promise<{ success: boolean; messageId?: string }> {
    const mailOptions = {
      from: this.getFromField(),
      to: email,
      subject: `Welcome to ${process.env.EMAIL_NAME || ""}!`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background-color: #ffffff;
              padding: 20px;
              border-radius: 8px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              padding: 20px 0;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              border-radius: 8px;
              color: white;
            }
            .header h2 {
              margin: 0;
              font-size: 28px;
            }
            .content {
              padding: 20px 0;
            }
            .highlight {
              background-color: #f0f7ff;
              border-left: 4px solid #007bff;
              padding: 15px;
              margin: 20px 0;
            }
            .footer {
              text-align: center;
              padding: 20px 0;
              border-top: 1px solid #e0e0e0;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>Welcome, ${userName}! 🚀</h2>
            </div>
            <div class="content">
              <p>Your email has been successfully verified!</p>
              <p>You're all set to explore ${process.env.EMAIL_NAME || ""}. Your account is now active and ready to use.</p>

              <div class="highlight">
                <p><strong>What's next?</strong></p>
                <ul>
                  <li>Complete your profile</li>
                  <li>Explore our services</li>
                  <li>Connect with other users</li>
                </ul>
              </div>

              <p>If you have any questions or need assistance, feel free to contact our support team.</p>

              <p>Happy exploring!</p>
            </div>
            <div class="footer">
              <p>This is an automated email from ${process.env.EMAIL_NAME || ""}</p>
              <p>© ${new Date().getFullYear()} ${process.env.EMAIL_NAME || ""}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
Welcome to ${process.env.EMAIL_NAME || ""}!

Your email has been successfully verified!

You're all set to explore ${process.env.EMAIL_NAME || ""}. Your account is now active and ready to use.

What's next?
- Complete your profile
- Explore our services
- Connect with other users

If you have any questions or need assistance, feel free to contact our support team.

Happy exploring!

© ${new Date().getFullYear()} ${process.env.EMAIL_NAME || ""}. All rights reserved.
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log("Welcome email sent successfully:", info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error("Failed to send welcome email:", error);
      throw new Error("Failed to send welcome email");
    }
  }
}

export default new EmailService();
