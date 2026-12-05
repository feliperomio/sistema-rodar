type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
};

function getEmailFrom() {
  return process.env.EMAIL_FROM?.trim() || "Sistema Rodar <no-reply@sistemarodar.com>";
}

async function sendWithResend(input: SendEmailInput) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return false;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: getEmailFrom(),
      to: input.to,
      subject: input.subject,
      text: input.text
    }),
    cache: "no-store"
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Falha ao enviar email: ${body || response.statusText}`);
  }

  return true;
}

export async function sendEmail(input: SendEmailInput) {
  const sent = await sendWithResend(input);
  if (sent) return;

  if (process.env.APP_ENV === "production") {
    throw new Error("Provedor de email nao configurado.");
  }

  console.info(`[dev-email] Para: ${input.to}`);
  console.info(`[dev-email] Assunto: ${input.subject}`);
  console.info(`[dev-email] ${input.text}`);
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  await sendEmail({
    to,
    subject: "Recuperacao de senha - Sistema Rodar",
    text: [
      "Recebemos uma solicitacao para redefinir sua senha no Sistema Rodar.",
      "",
      `Acesse este link para criar uma nova senha: ${resetUrl}`,
      "",
      "Este link expira em 1 hora. Se voce nao solicitou a redefinicao, ignore este email."
    ].join("\n")
  });
}

export async function sendEmailVerificationEmail(to: string, verifyUrl: string) {
  await sendEmail({
    to,
    subject: "Confirme seu email - Sistema Rodar",
    text: [
      "Bem-vindo ao Sistema Rodar.",
      "",
      `Confirme seu email para liberar o acesso: ${verifyUrl}`,
      "",
      "Este link expira em 24 horas. Se voce nao criou uma conta, ignore este email."
    ].join("\n")
  });
}
