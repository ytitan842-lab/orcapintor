// ===================== CONFIGURAÇÃO DO ORÇAPINTOR =====================
// Links de checkout da Wiven (troque quando os produtos estiverem criados)
window.OP_CONFIG = {
  checkoutVitalicio: "#", // ex.: https://pay.wiven.com.br/xxxxx  (R$ 45, pagamento único)
  checkoutMensal: "#",    // ex.: https://pay.wiven.com.br/yyyyy  (R$ 26,90/mês, assinatura)

  // E-mails liberados, guardados como SHA-256 (o e-mail em si não fica público).
  // Para liberar um comprador: gere o hash do e-mail em minúsculas e cole aqui.
  emailsLiberados: [
    "bcad89018c3bfd0367701c9d5fb2315985bed1d798b97fb2decf0fcfc7bae468" // ytitan842 (teste do dono)
  ]
};
