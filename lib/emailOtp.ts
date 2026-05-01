// lib/emailOtp.ts

export async function sendEmailOtp(email: string, otp: string) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": process.env.BREVO_API_KEY!,
    },
    body: JSON.stringify({
      sender: {
        name: "KIA Tunisia",
        email: "no-reply@kia.tn",
      },
      to: [
        {
          email: email,
        },
      ],
      subject: "Your OTP Code",
      htmlContent: `
        <div style="font-family:sans-serif">
          <h2>Your OTP Code</h2>
          <p>Your verification code is:</p>
          <h1>${otp}</h1>
          <p>This code expires in 5 minutes.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("Brevo error:", text);
    throw new Error("Email sending failed");
  }
}