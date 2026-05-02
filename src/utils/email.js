import nodemailer from 'nodemailer';

const getTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.sendgrid.net',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

export const sendWelcomeEmail = async (userEmail, businessName) => {
  try {
    const firstName = businessName.split(' ')[0];

    // Email options
    const mailOptions = {
      from: `"${process.env.FROM_NAME || 'Hire In Minutes'}" <${process.env.EMAIL_FROM}>`,
      to: userEmail,
      subject: 'Welcome to Koderspark! 🚀',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2C3E50;">Hi ${firstName},</h2>
          
          <p style="font-size: 16px; line-height: 1.5; color: #34495E;">
            Welcome to Koderspark — we're thrilled to have you on board! You've just joined a growing community of creators, learners, and innovators.
          </p>
          
          <p style="font-size: 16px; line-height: 1.5; color: #34495E;">
            Start exploring, connect with others, and make the most of what Koderspark has to offer. If you ever need a hand, we're always here to help.
          </p>
          
          <p style="font-size: 16px; line-height: 1.5; color: #34495E; margin-top: 30px;">
            Glad to have you with us,<br>
            The Koderspark Team
          </p>
        </div>
      `
    };

    // Send email
    await getTransporter().sendMail(mailOptions);
    console.log('Welcome email sent to:', userEmail);
    return true;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return false;
  }
};

export const sendClaimEmail = async (userEmail, businessName, otp) => {
  try {
    const firstName = businessName.split(' ')[0];
    const mailOptions = {
      from: `"${process.env.FROM_NAME || 'Hire In Minutes'}" <${process.env.EMAIL_FROM}>`,
      to: userEmail,
      subject: 'Claim Your Business OTP - PresentClassifieds',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #0d9488;">Hi ${firstName},</h2>
          <p style="font-size: 16px; line-height: 1.5; color: #34495E;">
            To verify and claim your business on PresentClassifieds, please use the following One-Time Password (OTP):
          </p>
          <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
            <span style="font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #0f766e;">${otp}</span>
          </div>
          <p style="font-size: 14px; color: #7f8c8d;">
            This OTP is valid for 15 minutes. If you didn't request this, please ignore this email.
          </p>
          <p style="font-size: 16px; line-height: 1.5; color: #34495E; margin-top: 30px;">
            Best regards,<br>
            The PresentClassifieds Team
          </p>
        </div>
      `
    };
    await getTransporter().sendMail(mailOptions);
    console.log('Claim OTP email sent to:', userEmail);
    return true;
  } catch (error) {
    console.error('Error sending claim email:', error);
    return false;
  }
};