// Política de tratamiento de datos personales (Ley 1581 de 2012, Decreto 1377
// de 2013 —hoy en el Decreto 1074 de 2015—). Contenido mínimo del art. 13:
// identificación (ficha de LegalPage), tratamiento y finalidades, derechos,
// área que atiende solicitudes, procedimiento y vigencia.
// La versión en español es la que rige. Ver src/legal/LegalPage.jsx.

import { LABELS } from "./labels.js";

const es = {
  title: "Política de privacidad y tratamiento de datos personales",
  effective: "Vigente desde el 6 de diciembre de 2026 · Ley 1581 de 2012 y Decreto 1377 de 2013",
  labels: LABELS.es,
  sections: [
    { h: "Quiénes somos y quién responde por tus datos", blocks: [
      { p: "Scan In es una plataforma para crear eventos, gestionar inscripciones, emitir entradas con código QR y controlar el ingreso. Sus datos de contacto están arriba." },
      { p: "Según el tipo de dato, el responsable es distinto:" },
      { ul: [
        "Datos de inscripción a un evento: el responsable es el organizador del evento (la persona o entidad que lo publica, identificada en la página del evento y en tu entrada). Scan In actúa como encargado: trata esos datos por cuenta del organizador, según sus instrucciones y lo previsto en esta política y en los Términos.",
        "Datos de las cuentas de usuario (organizadores y asistentes que crean cuenta) y datos técnicos de uso de la plataforma: el responsable es Scan In.",
      ] },
    ] },
    { h: "Datos que tratamos", blocks: [
      { ul: [
        "Cuenta: nombre, correo, contraseña (guardada cifrada, nunca en texto plano), foto de perfil opcional y los datos que decidas guardar para inscribirte con un clic (teléfono, ciudad, edad, documento, empresa, cargo, Instagram, género).",
        "Inscripción a un evento: los campos que define cada organizador (normalmente nombre, correo y teléfono), número de entradas, código de cada entrada, estado de aprobación y de ingreso (check-in), fecha y hora, y las autorizaciones que otorgaste con la versión de esta política.",
        "Eventos: la información que publica el organizador (título, fecha, lugar y coordenadas, portada, descripción, precio, aforo).",
        "Datos técnicos: el país aproximado que se deduce de la dirección IP para mostrar la app en tu idioma (no se guarda) y los datos que la app guarda en tu dispositivo para funcionar (sesión iniciada, idioma, copia de tus entradas). No usamos cookies de publicidad ni herramientas de analítica o seguimiento de terceros.",
      ] },
      { p: "No pedimos datos sensibles (origen racial o étnico, orientación política, convicciones religiosas, salud, vida sexual, datos biométricos). Si un organizador incluye una pregunta de ese tipo en su formulario, responderla es facultativo y el organizador responde por ese tratamiento." },
    ] },
    { h: "Para qué usamos los datos", blocks: [
      { h3: "Por cuenta del organizador (Scan In como encargado)" },
      { ul: [
        "Gestionar tu inscripción, emitir y enviarte las entradas con código QR y permitir la aprobación cuando el evento la exige.",
        "Validar el ingreso al evento (check-in) y evitar el uso repetido o fraudulento de las entradas.",
        "Enviarte comunicaciones sobre el evento: confirmación, cambios y avisos.",
        "Poner tus datos a disposición del organizador para gestionar su evento (lista de inscritos y exportación).",
        "Enviarte información y promociones de los eventos del organizador, solo si lo autorizaste en la casilla opcional.",
      ] },
      { h3: "Como responsable (Scan In)" },
      { ul: [
        "Crear y administrar tu cuenta, autenticarte y proteger su seguridad.",
        "Inscripción con un clic: guardar los datos que diste para prellenar tus próximas inscripciones. Puedes cambiarlos o borrarlos en Mi cuenta.",
        "Soporte, trazabilidad y seguridad: el administrador de la plataforma puede consultar los datos de inscripción de cualquier evento para atender solicitudes, resolver incidencias, verificar ingresos, prevenir fraude y cumplir obligaciones legales. Cada consulta queda registrada.",
        "Sugerencias con inteligencia artificial para organizadores: la portada del evento y datos agregados de sus eventos anteriores (sin datos de asistentes) se analizan para proponer título, descripción, horario y precio. El organizador revisa todo antes de publicar.",
        "Cumplir obligaciones legales y atender requerimientos de autoridades competentes.",
      ] },
    ] },
    { h: "Autorización", blocks: [
      { p: "Pedimos tu autorización antes de recoger los datos, de forma previa, expresa e informada: con la casilla obligatoria del formulario de inscripción (o al confirmar la inscripción con un clic) y al aceptar los Términos cuando creas tu cuenta. Guardamos la fecha y la versión aceptada como prueba." },
      { p: "La autorización para recibir información y promociones es independiente y opcional. Puedes revocar cualquier autorización cuando quieras." },
      { p: "Menores de edad: la plataforma está dirigida a mayores de 18 años. Si un evento admite menores, la inscripción debe hacerla su padre, madre o representante legal, respetando el interés superior del menor." },
    ] },
    { h: "Tus derechos", blocks: [
      { ul: [
        "Conocer, actualizar y rectificar tus datos.",
        "Pedir prueba de la autorización que otorgaste.",
        "Ser informado del uso que se ha dado a tus datos.",
        "Revocar la autorización o pedir la supresión de tus datos, salvo que exista un deber legal o contractual de conservarlos.",
        "Acceder gratis a tus datos.",
        "Presentar quejas ante la Superintendencia de Industria y Comercio (SIC), después de agotar el trámite de consulta o reclamo ante el responsable o el encargado.",
      ] },
    ] },
    { h: "Cómo ejercer tus derechos", blocks: [
      { p: "Pueden hacerlo tú, tus causahabientes o tu representante." },
      { ul: [
        "Datos de inscripción: escribe al organizador del evento (su contacto aparece en la página del evento y en tu entrada) o a Scan In en {correo}. Si nos escribes a nosotros, trasladamos tu solicitud al organizador y te acompañamos hasta resolverla.",
        "Datos de tu cuenta: en Mi cuenta puedes editar tus datos, borrar los datos guardados para inscribirte y eliminar tu cuenta. También puedes escribir a {correo}.",
        "Indica tu nombre, el correo con el que te registraste, el evento (si aplica), qué solicitas y los documentos que quieras aportar.",
        "Consultas: respondemos en máximo 10 días hábiles. Si no es posible, te avisamos el motivo y respondemos en máximo 5 días hábiles más.",
        "Reclamos (corrección, actualización, supresión o incumplimiento): respondemos en máximo 15 días hábiles, prorrogables 8 días hábiles más avisándote el motivo. Si el reclamo está incompleto te pediremos completarlo dentro de los 5 días siguientes; si pasan 2 meses sin respuesta, se entiende que desististe.",
        "Área que atiende peticiones, consultas y reclamos: Atención de datos personales de Scan In, {correo}.",
      ] },
    ] },
    { h: "Proveedores y transferencias internacionales", blocks: [
      { p: "Scan In se apoya en proveedores que tratan datos por su cuenta, con obligaciones de seguridad y confidencialidad:" },
      { ul: [
        "Vercel (Estados Unidos): alojamiento de la aplicación y del servidor.",
        "Turso: base de datos en la nube.",
        "Cloudinary (Estados Unidos): almacenamiento de imágenes (portadas y fotos de perfil).",
        "Google (Gmail) o Resend (Estados Unidos): envío de correos (códigos, entradas y avisos).",
        "Anthropic (Estados Unidos): análisis de portadas para las sugerencias con IA, sin datos de asistentes.",
        "Photon de Komoot (Alemania), OpenStreetMap y OpenFreeMap: búsqueda de direcciones y mapa del lugar del evento; solo reciben el texto buscado y, al mostrar el mapa, la zona del evento y la dirección IP del dispositivo.",
        "Pasarela de pagos: cuando se active el cobro de entradas se informará aquí antes de empezar a usarla.",
      ] },
      { p: "Por eso tus datos pueden almacenarse o tratarse fuera de Colombia, en países que la SIC reconoce con nivel adecuado de protección (como Estados Unidos y los de la Unión Europea) o con las garantías que exige la ley." },
      { p: "El organizador de cada evento recibe los datos de inscripción de su evento. Al usar “Cómo llegar” o “Añadir al calendario” abres servicios de terceros (Waze, Google Maps, Apple Maps, Google Calendar), que aplican sus propias políticas. No vendemos ni alquilamos datos personales." },
    ] },
    { h: "Seguridad", blocks: [
      { p: "Conexiones cifradas (HTTPS), contraseñas cifradas, acceso restringido y registrado a los datos, códigos de verificación con límite de intentos y códigos QR generados en tu propio dispositivo: el código de tu entrada no se envía a terceros para dibujarlo." },
    ] },
    { h: "Cuánto tiempo conservamos los datos", blocks: [
      { ul: [
        "Datos de cuenta: mientras la cuenta esté activa. Al eliminarla se borran la cuenta, sus eventos y las inscripciones de esos eventos.",
        "Datos de inscripción: mientras el organizador mantenga el evento en la plataforma o hasta que pidas su supresión, salvo que la ley exija conservarlos más tiempo (por ejemplo, la información contable de los pagos).",
        "Registros de consulta del administrador: el tiempo necesario para fines de trazabilidad y seguridad.",
        "Las bases de datos estarán vigentes mientras Scan In preste el servicio.",
      ] },
    ] },
    { h: "Cambios a esta política", blocks: [
      { p: "Te avisaremos de los cambios sustanciales antes de aplicarlos, en la app o por correo, y cuando corresponda te pediremos de nuevo la autorización. Esta versión rige desde el 6 de diciembre de 2026." },
    ] },
  ],
};

const en = {
  title: "Privacy and personal data processing policy",
  effective: "Effective December 6, 2026 · Colombian Law 1581 of 2012 and Decree 1377 of 2013",
  note: "Courtesy translation. The Spanish version is the one that governs.",
  labels: LABELS.en,
  sections: [
    { h: "Who we are and who is responsible for your data", blocks: [
      { p: "Scan In is a platform to create events, manage registrations, issue QR-code tickets and control entry. Its contact details are above." },
      { p: "Depending on the type of data, the controller is different:" },
      { ul: [
        "Event registration data: the controller is the event organizer (the person or entity that publishes it, identified on the event page and on your ticket). Scan In acts as processor: it processes that data on the organizer's behalf, following their instructions and what this policy and the Terms provide.",
        "User account data (organizers and attendees who create an account) and technical data on platform use: the controller is Scan In.",
      ] },
    ] },
    { h: "Data we process", blocks: [
      { ul: [
        "Account: name, email, password (stored encrypted, never in plain text), optional profile photo and the details you choose to save for one-click registration (phone, city, age, ID number, company, job title, Instagram, gender).",
        "Event registration: the fields each organizer defines (usually name, email and phone), number of tickets, each ticket's code, approval and check-in status, date and time, and the authorizations you gave together with the version of this policy.",
        "Events: the information the organizer publishes (title, date, venue and coordinates, cover, description, price, capacity).",
        "Technical data: the approximate country derived from your IP address to show the app in your language (not stored) and the data the app keeps on your device to work (signed-in session, language, a copy of your tickets). We don't use advertising cookies or third-party analytics or tracking tools.",
      ] },
      { p: "We don't ask for sensitive data (racial or ethnic origin, political opinions, religious beliefs, health, sex life, biometric data). If an organizer adds such a question to their form, answering it is optional and the organizer is responsible for that processing." },
    ] },
    { h: "What we use the data for", blocks: [
      { h3: "On the organizer's behalf (Scan In as processor)" },
      { ul: [
        "Manage your registration, issue and send your QR-code tickets, and allow approval when the event requires it.",
        "Validate entry to the event (check-in) and prevent repeated or fraudulent use of tickets.",
        "Send you communications about the event: confirmation, changes and notices.",
        "Make your data available to the organizer to manage their event (attendee list and export).",
        "Send you information and promotions about the organizer's events, only if you agreed in the optional box.",
      ] },
      { h3: "As controller (Scan In)" },
      { ul: [
        "Create and manage your account, authenticate you and keep it secure.",
        "One-click registration: save the details you gave to prefill your next registrations. You can change or delete them in My account.",
        "Support, traceability and security: the platform administrator may access registration data for any event to handle requests, solve incidents, verify entries, prevent fraud and meet legal obligations. Every access is logged.",
        "AI suggestions for organizers: the event cover and aggregated data from their past events (no attendee data) are analyzed to suggest title, description, schedule and price. The organizer reviews everything before publishing.",
        "Meet legal obligations and respond to requests from competent authorities.",
      ] },
    ] },
    { h: "Authorization", blocks: [
      { p: "We ask for your authorization before collecting data, in a prior, express and informed way: with the required box on the registration form (or when confirming one-click registration) and by accepting the Terms when you create your account. We keep the date and the accepted version as proof." },
      { p: "Authorization to receive information and promotions is separate and optional. You can revoke any authorization at any time." },
      { p: "Minors: the platform is intended for people over 18. If an event admits minors, their parent or legal guardian must register them, respecting the child's best interests." },
    ] },
    { h: "Your rights", blocks: [
      { ul: [
        "Know, update and correct your data.",
        "Request proof of the authorization you gave.",
        "Be informed of how your data has been used.",
        "Revoke your authorization or request deletion of your data, unless there is a legal or contractual duty to keep it.",
        "Access your data free of charge.",
        "File complaints with Colombia's Superintendence of Industry and Commerce (SIC) after completing the inquiry or claim process with the controller or processor.",
      ] },
    ] },
    { h: "How to exercise your rights", blocks: [
      { p: "You, your successors or your representative may do so." },
      { ul: [
        "Registration data: write to the event organizer (their contact appears on the event page and on your ticket) or to Scan In at {correo}. If you write to us, we forward your request to the organizer and help until it's resolved.",
        "Account data: in My account you can edit your details, delete the details saved for registration and delete your account. You can also write to {correo}.",
        "Include your name, the email you registered with, the event (if applicable), what you are requesting and any documents you wish to provide.",
        "Inquiries: we reply within 10 business days at most. If that's not possible, we'll tell you why and reply within 5 more business days.",
        "Claims (correction, update, deletion or non-compliance): we reply within 15 business days at most, extendable by 8 business days with notice. If a claim is incomplete we'll ask you to complete it within 5 days; if 2 months pass without a reply, the claim is considered withdrawn.",
        "Area handling requests, inquiries and claims: Scan In Personal Data Service, {correo}.",
      ] },
    ] },
    { h: "Providers and international transfers", blocks: [
      { p: "Scan In relies on providers that process data on its behalf, under security and confidentiality obligations:" },
      { ul: [
        "Vercel (United States): hosting of the app and server.",
        "Turso: cloud database.",
        "Cloudinary (United States): image storage (covers and profile photos).",
        "Google (Gmail) or Resend (United States): sending emails (codes, tickets and notices).",
        "Anthropic (United States): cover analysis for AI suggestions, with no attendee data.",
        "Photon by Komoot (Germany), OpenStreetMap and OpenFreeMap: address search and venue map; they only receive the search text and, when the map is shown, the event area and the device's IP address.",
        "Payment gateway: when online ticket payments are enabled, it will be listed here before it's used.",
      ] },
      { p: "Your data may therefore be stored or processed outside Colombia, in countries the SIC recognizes as having an adequate level of protection (such as the United States and EU countries) or with the safeguards the law requires." },
      { p: "Each event organizer receives the registration data for their event. When you use “Directions” or “Add to calendar” you open third-party services (Waze, Google Maps, Apple Maps, Google Calendar) under their own policies. We don't sell or rent personal data." },
    ] },
    { h: "Security", blocks: [
      { p: "Encrypted connections (HTTPS), encrypted passwords, restricted and logged access to data, verification codes with attempt limits, and QR codes generated on your own device: your ticket code isn't sent to third parties to draw it." },
    ] },
    { h: "How long we keep data", blocks: [
      { ul: [
        "Account data: while the account is active. Deleting it removes the account, its events and the registrations for those events.",
        "Registration data: while the organizer keeps the event on the platform or until you request deletion, unless the law requires keeping it longer (for example, payment accounting records).",
        "Administrator access logs: as long as needed for traceability and security.",
        "The databases remain in force while Scan In provides the service.",
      ] },
    ] },
    { h: "Changes to this policy", blocks: [
      { p: "We'll notify you of substantial changes before applying them, in the app or by email, and ask for your authorization again when appropriate. This version is effective as of December 6, 2026." },
    ] },
  ],
};

const pt = {
  title: "Política de privacidade e tratamento de dados pessoais",
  effective: "Vigente desde 6 de dezembro de 2026 · Lei colombiana 1581 de 2012 e Decreto 1377 de 2013",
  note: "Tradução de cortesia. A versão em espanhol é a que prevalece.",
  labels: LABELS.pt,
  sections: [
    { h: "Quem somos e quem responde pelos seus dados", blocks: [
      { p: "O Scan In é uma plataforma para criar eventos, gerenciar inscrições, emitir ingressos com código QR e controlar a entrada. Os dados de contato estão acima." },
      { p: "Conforme o tipo de dado, o responsável é diferente:" },
      { ul: [
        "Dados de inscrição em um evento: o responsável é o organizador do evento (a pessoa ou entidade que o publica, identificada na página do evento e no seu ingresso). O Scan In atua como operador (encarregado): trata esses dados em nome do organizador, segundo as instruções dele e o previsto nesta política e nos Termos.",
        "Dados das contas de usuário (organizadores e participantes que criam conta) e dados técnicos de uso da plataforma: o responsável é o Scan In.",
      ] },
    ] },
    { h: "Dados que tratamos", blocks: [
      { ul: [
        "Conta: nome, e-mail, senha (guardada criptografada, nunca em texto puro), foto de perfil opcional e os dados que você decidir salvar para se inscrever com um clique (telefone, cidade, idade, documento, empresa, cargo, Instagram, gênero).",
        "Inscrição em evento: os campos definidos por cada organizador (normalmente nome, e-mail e telefone), número de ingressos, código de cada ingresso, status de aprovação e de entrada (check-in), data e hora, e as autorizações que você deu com a versão desta política.",
        "Eventos: as informações publicadas pelo organizador (título, data, local e coordenadas, capa, descrição, preço, capacidade).",
        "Dados técnicos: o país aproximado deduzido do endereço IP para mostrar o app no seu idioma (não é guardado) e os dados que o app guarda no seu dispositivo para funcionar (sessão iniciada, idioma, cópia dos seus ingressos). Não usamos cookies de publicidade nem ferramentas de análise ou rastreamento de terceiros.",
      ] },
      { p: "Não pedimos dados sensíveis (origem racial ou étnica, opinião política, convicções religiosas, saúde, vida sexual, dados biométricos). Se um organizador incluir uma pergunta desse tipo no formulário, responder é opcional e o organizador responde por esse tratamento." },
    ] },
    { h: "Para que usamos os dados", blocks: [
      { h3: "Em nome do organizador (Scan In como operador)" },
      { ul: [
        "Gerenciar sua inscrição, emitir e enviar seus ingressos com código QR e permitir a aprovação quando o evento a exige.",
        "Validar a entrada no evento (check-in) e evitar o uso repetido ou fraudulento dos ingressos.",
        "Enviar comunicações sobre o evento: confirmação, mudanças e avisos.",
        "Disponibilizar seus dados ao organizador para gerenciar o evento dele (lista de inscritos e exportação).",
        "Enviar informações e promoções dos eventos do organizador, só se você autorizou na caixa opcional.",
      ] },
      { h3: "Como responsável (Scan In)" },
      { ul: [
        "Criar e administrar sua conta, autenticar você e proteger a segurança dela.",
        "Inscrição com um clique: guardar os dados que você informou para preencher suas próximas inscrições. Você pode alterá-los ou apagá-los em Minha conta.",
        "Suporte, rastreabilidade e segurança: o administrador da plataforma pode consultar os dados de inscrição de qualquer evento para atender solicitações, resolver incidentes, verificar entradas, prevenir fraudes e cumprir obrigações legais. Cada consulta fica registrada.",
        "Sugestões com inteligência artificial para organizadores: a capa do evento e dados agregados dos eventos anteriores (sem dados de participantes) são analisados para sugerir título, descrição, horário e preço. O organizador revisa tudo antes de publicar.",
        "Cumprir obrigações legais e atender solicitações de autoridades competentes.",
      ] },
    ] },
    { h: "Autorização", blocks: [
      { p: "Pedimos sua autorização antes de coletar os dados, de forma prévia, expressa e informada: com a caixa obrigatória do formulário de inscrição (ou ao confirmar a inscrição com um clique) e ao aceitar os Termos quando você cria sua conta. Guardamos a data e a versão aceita como prova." },
      { p: "A autorização para receber informações e promoções é independente e opcional. Você pode revogar qualquer autorização quando quiser." },
      { p: "Menores de idade: a plataforma se destina a maiores de 18 anos. Se um evento admite menores, a inscrição deve ser feita pelo pai, mãe ou responsável legal, respeitando o melhor interesse do menor." },
    ] },
    { h: "Seus direitos", blocks: [
      { ul: [
        "Conhecer, atualizar e corrigir seus dados.",
        "Pedir prova da autorização que você deu.",
        "Ser informado sobre o uso dado aos seus dados.",
        "Revogar a autorização ou pedir a exclusão dos seus dados, salvo quando houver dever legal ou contratual de mantê-los.",
        "Acessar seus dados gratuitamente.",
        "Apresentar reclamações à Superintendência de Indústria e Comércio da Colômbia (SIC), depois de concluir o trâmite de consulta ou reclamação com o responsável ou o operador.",
      ] },
    ] },
    { h: "Como exercer seus direitos", blocks: [
      { p: "Podem fazê-lo você, seus sucessores ou seu representante." },
      { ul: [
        "Dados de inscrição: escreva ao organizador do evento (o contato aparece na página do evento e no seu ingresso) ou ao Scan In em {correo}. Se você escrever para nós, encaminhamos a solicitação ao organizador e acompanhamos até a solução.",
        "Dados da conta: em Minha conta você pode editar seus dados, apagar os dados salvos para inscrição e excluir sua conta. Também pode escrever para {correo}.",
        "Informe seu nome, o e-mail com que se cadastrou, o evento (se for o caso), o que solicita e os documentos que quiser anexar.",
        "Consultas: respondemos em no máximo 10 dias úteis. Se não for possível, avisamos o motivo e respondemos em até 5 dias úteis a mais.",
        "Reclamações (correção, atualização, exclusão ou descumprimento): respondemos em no máximo 15 dias úteis, prorrogáveis por mais 8 dias úteis com aviso. Se a reclamação estiver incompleta, pediremos que a complete em até 5 dias; se passarem 2 meses sem resposta, entende-se que você desistiu.",
        "Área que atende pedidos, consultas e reclamações: Atendimento de dados pessoais do Scan In, {correo}.",
      ] },
    ] },
    { h: "Fornecedores e transferências internacionais", blocks: [
      { p: "O Scan In conta com fornecedores que tratam dados em seu nome, com obrigações de segurança e confidencialidade:" },
      { ul: [
        "Vercel (Estados Unidos): hospedagem do app e do servidor.",
        "Turso: banco de dados na nuvem.",
        "Cloudinary (Estados Unidos): armazenamento de imagens (capas e fotos de perfil).",
        "Google (Gmail) ou Resend (Estados Unidos): envio de e-mails (códigos, ingressos e avisos).",
        "Anthropic (Estados Unidos): análise de capas para as sugestões com IA, sem dados de participantes.",
        "Photon da Komoot (Alemanha), OpenStreetMap e OpenFreeMap: busca de endereços e mapa do local do evento; recebem apenas o texto buscado e, ao exibir o mapa, a área do evento e o endereço IP do dispositivo.",
        "Gateway de pagamento: quando a cobrança de ingressos for ativada, será informado aqui antes de começar a ser usado.",
      ] },
      { p: "Por isso seus dados podem ser armazenados ou tratados fora da Colômbia, em países que a SIC reconhece com nível adequado de proteção (como os Estados Unidos e os da União Europeia) ou com as garantias exigidas pela lei." },
      { p: "O organizador de cada evento recebe os dados de inscrição do seu evento. Ao usar “Como chegar” ou “Adicionar à agenda” você abre serviços de terceiros (Waze, Google Maps, Apple Maps, Google Agenda), que aplicam suas próprias políticas. Não vendemos nem alugamos dados pessoais." },
    ] },
    { h: "Segurança", blocks: [
      { p: "Conexões criptografadas (HTTPS), senhas criptografadas, acesso restrito e registrado aos dados, códigos de verificação com limite de tentativas e códigos QR gerados no seu próprio dispositivo: o código do seu ingresso não é enviado a terceiros para ser desenhado." },
    ] },
    { h: "Por quanto tempo guardamos os dados", blocks: [
      { ul: [
        "Dados da conta: enquanto a conta estiver ativa. Ao excluí-la, são apagados a conta, seus eventos e as inscrições desses eventos.",
        "Dados de inscrição: enquanto o organizador mantiver o evento na plataforma ou até você pedir a exclusão, salvo quando a lei exigir guardá-los por mais tempo (por exemplo, informações contábeis de pagamentos).",
        "Registros de consulta do administrador: pelo tempo necessário para fins de rastreabilidade e segurança.",
        "As bases de dados ficam vigentes enquanto o Scan In prestar o serviço.",
      ] },
    ] },
    { h: "Alterações nesta política", blocks: [
      { p: "Avisaremos sobre alterações substanciais antes de aplicá-las, no app ou por e-mail, e, quando for o caso, pediremos de novo sua autorização. Esta versão vigora desde 6 de dezembro de 2026." },
    ] },
  ],
};

export default { es, en, pt };
