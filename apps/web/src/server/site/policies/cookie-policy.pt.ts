import type { PolicyDocument } from "@/lib/site/policy-document";
import { cookieTable } from "@/server/site/policies/cookie-table";

// A política de cookies (spec 008, T5), in PT-PT: the team's draft, to be
// edited by the owner and then reviewed by a lawyer (decision 6). It follows
// the English text block by block.
export const cookiePolicyPt: PolicyDocument = {
  blocks: [
    { kind: "paragraph", text: [{ text: "Última atualização: 4 de dezembro de 2026", strong: true }] },
    { kind: "paragraph", text: ["Esta política de cookies explica que cookies o site da LockMX usa, para quê, e como escolhe os que pode guardar. Faz parte da nossa ", { text: "política de privacidade", href: "/pt/privacy-policy" }, "."] },
    { kind: "heading", level: 2, id: "what", text: ["1. O QUE É UM COOKIE?"] },
    { kind: "paragraph", text: ["Um cookie é um pequeno ficheiro de texto que um site guarda no seu navegador. O navegador devolve-o ao site em cada visita, para que o site se lembre de alguma coisa de uma página para a outra, como os produtos do seu carrinho."] },
    { kind: "heading", level: 2, id: "consent", text: ["2. QUANDO PEDIMOS O SEU CONSENTIMENTO"] },
    { kind: "paragraph", text: ["A lei portuguesa (Lei n.º 41/2004, artigo 5.º) só permite que um site guarde ou leia informação no seu dispositivo com o seu consentimento prévio. A exceção é o que for estritamente necessário para um serviço que pediu, como um carrinho de compras."] },
    { kind: "paragraph", text: ["Por isso, guardamos sem perguntar apenas os cookies de que o site precisa para funcionar. Qualquer outro cookie só é guardado depois de dar o seu consentimento, e pode recusá-lo e continuar a usar o site."] },
    { kind: "heading", level: 2, id: "cookies", text: ["3. OS COOKIES QUE USAMOS"] },
    { kind: "paragraph", text: ["Todos os cookies abaixo são guardados pela LockMX no seu próprio domínio (cookies próprios). Não usamos cookies de publicidade nem de estatística."] },
    cookieTable("pt"),
    { kind: "heading", level: 2, id: "choice", text: ["4. COMO MUDAR A SUA ESCOLHA"] },
    { kind: "paragraph", text: ["Na primeira visita, um aviso pergunta que cookies podemos guardar. Pode aceitar todos, recusar todos ou escolher um a um. A sua escolha fica guardada no cookie lockmx_consent durante 6 meses; depois disso, ou quando juntarmos uma nova finalidade, voltamos a perguntar."] },
    { kind: "paragraph", text: ["Pode mudar ou retirar a sua escolha em qualquer momento com o botão ", { text: "Definições de cookies", strong: true }, ", no rodapé de todas as páginas. Retirar o consentimento é tão fácil como dá-lo. Se deixar de nos permitir lembrar o carrinho, o carrinho dura apenas até fechar o navegador."] },
    { kind: "heading", level: 2, id: "browser", text: ["5. COMO APAGAR COOKIES NO NAVEGADOR"] },
    { kind: "paragraph", text: ["Todos os navegadores permitem ver, apagar e bloquear os cookies que guardam, nas definições de privacidade. Se apagar o lockmx_consent, o aviso volta a perguntar na próxima visita. Se apagar o lockmx_cart, o carrinho fica vazio; se o bloquear, o carrinho não consegue guardar produtos."] },
    { kind: "heading", level: 2, id: "shopify", text: ["6. PAGAMENTO NA SHOPIFY"] },
    { kind: "paragraph", text: ["O pagamento é feito no checkout da Shopify, no domínio da Shopify. Aí, a Shopify guarda os seus próprios cookies, que esta política não abrange, e pode pedir ela própria o seu consentimento. Consulte a ", { text: "política de privacidade", href: "https://www.shopify.com/legal/privacy" }, " e a ", { text: "política de cookies", href: "https://www.shopify.com/legal/cookies" }, " da Shopify."] },
    { kind: "heading", level: 2, id: "changes", text: ["7. ALTERAÇÕES A ESTA POLÍTICA"] },
    { kind: "paragraph", text: ["Quando alterarmos esta política, atualizamos a data no início. Se passarmos a usar cookies para uma nova finalidade, o aviso volta a pedir o seu consentimento antes de os guardar."] },
    { kind: "heading", level: 2, id: "contact", text: ["8. CONTACTO"] },
    { kind: "paragraph", text: ["Se tiver dúvidas sobre esta política ou sobre o uso de cookies, escreva para ", { text: "privacy@lockmx.com", href: "mailto:privacy@lockmx.com" }, "."] },
  ],
};
