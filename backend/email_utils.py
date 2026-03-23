import os
import smtplib
from email.message import EmailMessage
import ssl
from config import settings

# Configuration
SMTP_HOST = settings.SMTP_HOST
SMTP_PORT = settings.SMTP_PORT
SMTP_USER = settings.SMTP_USER
SMTP_PASSWORD = settings.SMTP_PASSWORD
FROM_EMAIL = settings.FROM_EMAIL

def send_verification_email(to_email: str, verification_link: str):
    """
    Sends an HTML verification email to the user.
    """
    if not SMTP_USER or not SMTP_PASSWORD:
        print("======== WARNING: SMTP CREDENTIALS MISSING ========")
        print(f"Would have sent verification email to: {to_email}")
        print(f"Verification Link: {verification_link}")
        print("Please configure SMTP_USER and SMTP_PASSWORD in .env")
        print("==================================================")
        return

    try:
        msg = EmailMessage()
        msg['Subject'] = 'Verify your BillProds AI Account'
        msg['From'] = FROM_EMAIL
        msg['To'] = to_email

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(to right, #2563eb, #9333ea); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
                .content {{ background-color: #f8fafc; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e2e8f0; border-top: none; }}
                .button {{ display: inline-block; padding: 12px 24px; background-color: #2563eb; color: white !important; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 20px; }}
                .footer {{ text-align: center; margin-top: 20px; font-size: 12px; color: #64748b; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <img src="https://billmind-ai.asimansari.com/logo.webp" alt="BillProds AI Logo" style="height: 48px; margin-bottom: 12px; border-radius: 8px; vertical-align: middle; border: 2px solid rgba(255,255,255,0.2);" />
                    <h2 style="margin: 0; font-size: 24px;">Welcome to BillProds AI!</h2>
                </div>
                <div class="content">
                    <p>Hello,</p>
                    <p>Thank you for registering. To secure your account and start using our intelligent receipt, expense, and products prices tracking features, please verify your email address by clicking the button below:</p>
                    
                    <div style="text-align: center;">
                        <a href="{verification_link}" class="button">Verify My Email</a>
                    </div>
                    
                    <p style="margin-top: 30px; font-size: 14px; color: #64748b;">
                        Or copy and paste this link into your browser:<br>
                        <a href="{verification_link}" style="color: #2563eb;">{verification_link}</a>
                    </p>
                    <p style="font-size: 14px; color: #64748b;">This link can only be used once.</p>
                </div>
                <div class="footer">
                    <p>&copy; 2026 BillProds AI. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        msg.set_content("Please enable HTML to view this email.")
        msg.add_alternative(html_content, subtype='html')

        context = ssl.create_default_context()
        
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls(context=context)
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.send_message(msg)
            
        print(f"Successfully sent verification email to {to_email}")
        
    except Exception as e:
        print(f"Failed to send email to {to_email}: {str(e)}")
        # Output the link to terminal as fallback so development isn't completely blocked
        print(f"Fallback Verification Link: {verification_link}")
