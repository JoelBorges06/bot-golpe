import { expect, it } from 'vitest';
import { runHeuristicAnalysis } from '../src/core/heuristics.js';
import { HEURISTIC_RULES } from '../src/core/rules/index.js';

const examples = [
  ["trouble_money_request", "Fui assaltado, me ajuda com um Pix.", "Fui assaltado, como bloqueio o Pix?"],
  ["debt_intimidation", "Seu filho está devendo, se não pagar eu vou aí.", "Se não pagar a fatura, o banco cobra juros."],
  ["found_item_fee", "Achei seu gato, mande 100 reais da gasolina antes.", "Achei seu gato, ele está no meu quintal."],
  ["health_charge", "Sua cirurgia pelo SUS foi liberada, pague a taxa de 300 reais.", "Sua cirurgia pelo SUS foi marcada, leve os exames."],
  ["seller_release", "Segue o comprovante, pode liberar o produto.", "Segue o comprovante do condomínio."],
  ["loan_upfront_fee", "Empréstimo aprovado, pague a taxa de cadastro antes.", "Empréstimo sem taxa de cadastro."],
  ["wrong_number_friend", "Desculpe, foi engano. Você é de onde?", "Desculpe, foi engano. Tenha um bom dia."],
  ["account_confirmation_link", "Valide sua identidade no link abaixo.", "Confirme sua conta pelo aplicativo oficial."],
  ["social_page_lockout", "Sua página será excluída permanentemente em 6 horas.", "Solicitei a exclusão permanente da minha página."],
  ["crypto_payment_request", "Envie o valor em BTC para a carteira abaixo.", "Nunca envie dinheiro para minha carteira Bitcoin."],
  ["video_blackmail", "Se não pagar, vou enviar o vídeo para seus contatos.", "Posso enviar o vídeo da festa para a família?"],
  ["advance_fee_release", "Pague uma tarifa para liberar seu saldo.", "A tarifa foi descontada da venda."],
  ["unverified_release_link", "Salve este contato e use o link para liberação.", "Salve o contato da oficina."],
  ["hiring_conditions", "Para a contratação é obrigatório comprar o curso.", "O curso é opcional."],
  ["debt_collection_pressure", "Feche um acordo hoje ou haverá bloqueio.", "Fechei um acordo com o banco."],
  ["daily_income_pitch", "Você pode ganhar 600 reais por dia.", "Vale refeição de 20 reais por dia."],
  ["parcel_tax_hold", "Pendência fiscal impedindo sua entrega.", "Pendência fiscal resolvida."],
  ["rewards_redemption_deadline", "Milhas disponíveis para resgate prestes a vencer.", "Milhas disponíveis para consulta."],
  ["expiring_rewards", "Seus pontos expiram hoje, clique para trocar.", "Os pontos expiram após dois anos."],
  ["parcel_authorization", "Sedex: autorize aqui, clique para confirmar.", "Sedex entregue ao destinatário."],
  ["bank_callback_sms", "Compra aprovada. Não reconhece? Ligue 0800 000 0000.", "Compra aprovada. Confira no aplicativo."],
  ["verification_code_request", "Me manda o código de confirmação.", "Não mande o código de confirmação."],
  ["pix_wrong_recipient", "Recebi um Pix, pode devolver para outra conta?", "O Pix foi devolvido pelo app."],
  ["safe_account_transfer", "Transfira seu saldo para uma conta protegida.", "Como manter a minha conta protegida?"],
  ["legal_advance_fee", "Ganhamos a causa, deposite as custas.", "Ganhamos a causa ontem."],
  ["paid_task_deposit", "Deposite para desbloquear as missões.", "Terminei as tarefas de casa."],
  ["urgency_threat", "Sua conta será bloqueada.", "Sua conta está ativa."],
  ["urgency_time", "Resolva imediatamente.", "Resolva quando puder."],
  ["payment_pix_pressure", "Faça um Pix para confirmar.", "O Pix caiu na conta."],
  ["ask_credentials_or_code", "Informe sua senha do banco.", "Nunca informe sua senha."],
  ["remote_access_app", "Instale o aplicativo de suporte remoto.", "Abra o aplicativo oficial do banco."],
  ["fake_relative_new_number", "Mãe, troquei de chip.", "Mãe, estou a caminho."],
  ["fake_bank_central", "Aqui é o setor de fraude do banco.", "Passei no banco hoje."],
  ["fake_prize_money", "Você ganhou uma viagem.", "A viagem foi ótima."],
  ["fake_delivery", "O pacote ficou retido na alfândega.", "O pacote chegou ontem."],
  ["gov_cpf_inss_lure", "CPF irregular, regularize agora.", "O aplicativo Meu INSS está funcionando."],
  ["click_link_call_to_action", "Confira no link.", "Confira o extrato no banco."],
  ["secrecy_isolation", "Mantenha sigilo sobre a operação.", "Converse com a família."],
  ["personal_money_request", "Você consegue me emprestar 300 reais?", "Emprestei 300 reais ao meu irmão ontem."],
  ["family_emergency_money", "Seu neto está no hospital, faça um Pix para o remédio.", "Seu neto já saiu do hospital."],
  ["kidnap_threat", "Estamos com seu filho, não chame a polícia.", "Estamos com seu filho no parque."],
  ["romance_money", "Meu amor, preciso de dinheiro para o visto.", "Meu amor, já comprei a passagem."],
  ["identity_photo_request", "Mande uma foto do RG para liberar.", "Nunca mande foto do RG."],
  ["loan_return", "O empréstimo caiu por engano, devolva por este Pix.", "O empréstimo foi quitado."],
  ["guaranteed_profit", "Aplique hoje com lucro garantido.", "Não existe lucro garantido."],
  ["fake_tech_support", "Seu celular está com vírus, ligue para o suporte.", "O técnico tirou o vírus do celular."],
  ["utility_cutoff", "Sua luz será cortada hoje, pague agora.", "A luz será desligada amanhã para manutenção."],
  ["advance_deposit", "Alugo casa na praia, deposite 30% para reservar.", "Alugo casa na praia, venha visitar."],
  ["gift_card_request", "Compre um gift card e me mande o código.", "Ganhei um gift card de aniversário."],
  ["account_access_threat", "Verifique sua conta para não perder o acesso.", "Verifique sua conta no aplicativo quando puder."],
  ["legal_attachment", "Intimação em seu nome, abra o arquivo.", "A intimação chegou pelo oficial de justiça."],
  ["risky_request", "Garanta seu benefício neste link.", "Não clique no link recebido."],
  ["cash_machine_guidance", "Vá ao caixa eletrônico e siga minhas instruções.", "O caixa eletrônico está quebrado."],
];

it('has unique rule codes and a pair of examples for each rule', () => {
  const codes = HEURISTIC_RULES.map(rule => rule.code);
  expect(new Set(codes).size).toBe(codes.length);
  expect(examples.map(([code]) => code).sort()).toEqual(codes.sort());
});

for (const [code, positive, negative] of examples) {
  it(code + ' detects the relevant request', () => {
    expect(runHeuristicAnalysis(positive, []).map(s => s.code)).toContain(code);
  });

  it(code + ' ignores a similar benign phrase', () => {
    expect(runHeuristicAnalysis(negative, []).map(s => s.code)).not.toContain(code);
  });
}
