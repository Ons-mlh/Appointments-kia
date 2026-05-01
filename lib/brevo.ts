export async function sendEmailOtp(email: string, otp: string) {
  if (!process.env.BREVO_API_KEY) {
    throw new Error("Missing BREVO_API_KEY in environment variables");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: {
        name: "KIA Tunisia",
        email: "no-reply@kia.tn", 
      },
      to: [
        {
          email,
        },
      ],
      subject: "Your verification code",
      htmlContent: `
        <div style="
          font-family: Arial, sans-serif;
          background-color: #f7f8fc;
          padding: 20px;
        ">
          <div style="
            max-width: 500px;
            margin: auto;
            background: white;
            padding: 24px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.05);
            text-align: center;
          ">
            <h2 style="color: #1E2A78; margin-bottom: 16px;">
              Confirm your booking
            </h2>

            <p style="color: #555; margin-bottom: 24px;">
              Use the code below to complete your reservation:
            </p>

            <div style="
              font-size: 32px;
              font-weight: bold;
              letter-spacing: 6px;
              color: #1E2A78;
              margin-bottom: 24px;
            ">
              ${otp}
            </div>

            <p style="color: #888; font-size: 14px;">
              This code expires in 5 minutes.
            </p>

            <p style="color: #aaa; font-size: 12px; margin-top: 20px;">
              If you didn’t request this, you can ignore this email.
            </p>
          </div>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Brevo API error:", errorText);
    throw new Error("Failed to send OTP email");
  }

  return true;
}