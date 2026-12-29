import type { HeuristicRule } from './index.js';

export const romanceMoney: HeuristicRule = {
  code: 'romance_money',
  category: 'social_engineering',
  severity: 'high',
  weight: 46,
  title: 'Romance ou amizade à distância com pedido de dinheiro',
  explanation: 'Desconfie de quem você nunca encontrou pessoalmente e pede dinheiro para viagem, visto ou presente. Converse com um familiar antes de enviar qualquer valor.',
  patterns: [
    /^(?=.*\b(?:piloto|soldado|militar|capitao|medic[oa]|engenheir[oa]|american[oa]|estrangeir[oa])\b)(?=.*\b(?:malas?|bagagem|encomenda|caixa)\b.{0,40}\b(?:ouro|dolares|dinheiro|pres[ao]s?|retid[ao]s?)\b|.*\b(?:prenderam|seguraram|reteram)\b.{0,20}\b(?:malas?|bagagem|encomenda|caixa)\b)/,
    /^(?=.*\b(?:meu amor|amor da minha vida|minha vida|querid[oa])\b)(?=.*\bme ajud[ae]\b)(?=.*\b(?:passagem|carteira|hospital|hotel|te pago|roubad[oa])\b)/,
    /\b(?:procuro|preciso de|busco)\b.{0,50}\b(?:heranca|fortuna)\b.{0,60}\b(?:\d+ ?%|parte|metade|recompensa)/,
    /^(?=.*\b(?:te conhecer|conhecer voce|casar com voce|amizade|querid[oa]|linda)\b)(?=.*\b(?:plataforma de petroleo|viuvo|viuva|missao de paz|cirurgiao|exterior)\b)(?=.*\b(?:mandar|enviar|presente|encomenda)\b)/,
    /\b(?:soldado|militar|general|siria|afeganistao|iraque|exercito americano|heranca)\b.{0,120}\b(?:(?:caixa|mala|pacote) com|ouro|fortuna|milhoes|guardar para mim)\b/,
    /^(?=.*\b(?:meu amor|amor|querid[oa]|casar com voce|te conhecer|conhecer voce|militar)\b)(?=.*\b(?:visto|passagem|aeroporto|alfandega|encomenda|conta (?:esta |foi )?bloqueada|em missao)\b)(?=.*\b(?:pagar|pague|dinheiro|valor|reais|dolares|taxa)\b)/,
  ],
};
