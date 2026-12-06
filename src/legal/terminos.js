// Términos y condiciones de uso de Scan In (organizadores y asistentes).
// Incluyen el contrato de transmisión de datos entre el organizador
// (Responsable) y Scan In (Encargado), Decreto 1377 de 2013 art. 25: alcance,
// actividades del encargado y sus obligaciones (sección 5).
// La versión en español es la que rige. Ver src/legal/LegalPage.jsx.

import { LABELS } from "./labels.js";

const es = {
  title: "Términos y condiciones de uso",
  effective: "Vigentes desde el 6 de diciembre de 2026",
  labels: LABELS.es,
  sections: [
    { h: "Objeto y aceptación", blocks: [
      { p: "Scan In es una plataforma tecnológica para publicar eventos, recibir inscripciones, emitir entradas con código QR y controlar el ingreso. Estos términos regulan su uso por parte de organizadores (quienes publican eventos) y asistentes (quienes se inscriben)." },
      { p: "Al crear una cuenta o usar la plataforma aceptas estos términos y la Política de privacidad. Para crear una cuenta debes ser mayor de edad." },
    ] },
    { h: "Cuentas", blocks: [
      { ul: [
        "Debes dar información verdadera y mantenerla actualizada.",
        "Eres responsable de guardar tu contraseña y de la actividad hecha con tu cuenta. Avísanos en {correo} si crees que alguien la usó sin permiso.",
        "Puedes eliminar tu cuenta cuando quieras desde Mi cuenta.",
      ] },
    ] },
    { h: "Qué hace Scan In y qué no", blocks: [
      { p: "Scan In es un intermediario tecnológico: no organiza, produce ni garantiza los eventos. El organizador es el único responsable de su evento: que se realice, su contenido, la seguridad, los permisos, la información publicada, los cambios y cancelaciones, y la relación con los asistentes." },
    ] },
    { h: "Obligaciones del organizador", blocks: [
      { ul: [
        "Publicar información veraz y completa: fecha, lugar, precio, condiciones y restricciones (por ejemplo, de edad).",
        "Contar con los permisos y registros que exija la ley para su evento, incluidos el registro en el PULEP y las demás obligaciones de la Ley 1493 de 2011 cuando se trate de espectáculos públicos de las artes escénicas.",
        "Cumplir las normas de protección al consumidor, aforo, seguridad y convivencia.",
        "Atender las consultas, reclamos y solicitudes de sus asistentes.",
        "No publicar contenido ilegal, engañoso, discriminatorio, que incite a la violencia o que infrinja derechos de terceros.",
      ] },
    ] },
    { h: "Datos personales de los asistentes", blocks: [
      { p: "Esta sección es el contrato de transmisión de datos personales entre el organizador y Scan In (Ley 1581 de 2012 y Decreto 1377 de 2013, art. 25). El organizador la acepta al crear su cuenta." },
      { h3: "Roles" },
      { p: "El organizador es el Responsable del tratamiento de los datos que recoge con el formulario de inscripción de sus eventos. Scan In es el Encargado: los trata por cuenta del organizador." },
      { h3: "Alcance y actividades de Scan In como encargado" },
      { ul: [
        "Alojar el formulario de inscripción y los datos recogidos.",
        "Emitir y enviar las entradas con código QR, gestionar aprobaciones y validar el ingreso (check-in).",
        "Enviar a los asistentes las comunicaciones del evento.",
        "Poner a disposición del organizador la lista de inscritos y su exportación.",
        "Prestar soporte técnico y atender incidencias.",
        "Permitir que el administrador de la plataforma consulte los datos de inscripción de cualquier evento con fines de soporte, trazabilidad, verificación de ingresos, prevención de fraude y cumplimiento de obligaciones legales. Cada consulta queda registrada.",
      ] },
      { h3: "Obligaciones de Scan In" },
      { ul: [
        "Tratar los datos solo para las finalidades anteriores, conforme a los principios de la ley y a la Política de privacidad, que el organizador adopta para el tratamiento dentro de la plataforma.",
        "Proteger la seguridad de las bases de datos y guardar la confidencialidad de la información.",
        "No usar los datos de los asistentes para fines propios distintos de los descritos.",
        "Trasladar al organizador las consultas y reclamos de los titulares y colaborar para responderlos a tiempo.",
        "Informar al organizador de los incidentes de seguridad que afecten sus datos.",
        "Suprimir los datos cuando termine la relación, salvo que la ley exija conservarlos.",
      ] },
      { h3: "Obligaciones del organizador" },
      { ul: [
        "Pedir solo los datos necesarios para su evento y no pedir datos sensibles salvo que sea indispensable, siempre con respuesta facultativa.",
        "Usar los datos solo para gestionar su evento y, para enviar promociones, solo los de quienes lo autorizaron.",
        "Atender las consultas (10 días hábiles) y reclamos (15 días hábiles) de los titulares en los plazos de ley.",
        "Proteger los datos que exporte o descargue y contar con su propia política de tratamiento si los usa fuera de la plataforma.",
        "Cumplir la Ley 1581 de 2012 y sus decretos, y responder ante los titulares y las autoridades por el tratamiento que decida.",
      ] },
      { h3: "Proveedores" },
      { p: "El organizador autoriza a Scan In a apoyarse en los proveedores descritos en la Política de privacidad (alojamiento, base de datos, imágenes, correo, mapas e inteligencia artificial), que tratan los datos con obligaciones equivalentes de seguridad y confidencialidad." },
    ] },
    { h: "Entradas, ingreso y reventa", blocks: [
      { ul: [
        "Cada entrada tiene un código QR que permite un solo ingreso. No la compartas: entra quien presente primero un código válido.",
        "El organizador puede exigir aprobación previa; mientras no apruebe, el código no da acceso.",
        "Cuando la plataforma permita revender una entrada, solo podrá hacerse dentro de Scan In y al precio original. Está prohibido falsificar entradas o revenderlas por fuera a precios superiores.",
      ] },
    ] },
    { h: "Pagos", blocks: [
      { p: "Mientras el cobro en línea no esté habilitado, el precio que publica el organizador es informativo y el pago se acuerda directamente con él." },
      { p: "Cuando se habilite el cobro en línea: los precios se mostrarán en pesos colombianos con el valor total a pagar (entrada más cargo por servicio) antes de confirmar; la comisión de Scan In para el organizador se informará antes de que publique eventos de pago; las devoluciones por cancelación o cambio del evento corren por cuenta del organizador conforme a la ley, y el comprador conserva los derechos del Estatuto del Consumidor (Ley 1480 de 2011), incluida la reversión del pago cuando proceda." },
    ] },
    { h: "Contenido y propiedad intelectual", blocks: [
      { p: "El organizador conserva los derechos sobre el contenido que publica (textos, imágenes, logos) y autoriza a Scan In a mostrarlo y adaptarlo para prestar el servicio y difundir el evento dentro de la plataforma. La marca Scan In, su diseño y su software son de Scan In." },
      { p: "Las sugerencias con inteligencia artificial son propuestas: el organizador decide qué publica y responde por ello." },
    ] },
    { h: "Usos prohibidos", blocks: [
      { ul: [
        "Suplantar a otras personas o entidades, o crear eventos falsos.",
        "Usar la plataforma para fraude, estafas o actividades ilegales.",
        "Extraer datos de forma automatizada, enviar spam o intentar vulnerar la seguridad del servicio.",
      ] },
    ] },
    { h: "Responsabilidad", blocks: [
      { p: "Scan In hace esfuerzos razonables para que el servicio funcione de forma continua y segura, pero puede tener interrupciones. Scan In no responde por los eventos ni por los actos de los organizadores o asistentes. Nada de lo anterior limita los derechos que la ley reconoce a los consumidores." },
    ] },
    { h: "Suspensión y terminación", blocks: [
      { p: "Podemos suspender o cerrar cuentas y retirar eventos que incumplan estos términos o la ley, informando el motivo. Puedes dejar de usar el servicio y eliminar tu cuenta en cualquier momento." },
    ] },
    { h: "Cambios", blocks: [
      { p: "Si cambiamos estos términos de forma sustancial te lo avisaremos antes, y a los organizadores les pediremos aceptarlos de nuevo para seguir publicando." },
    ] },
    { h: "Ley aplicable y contacto", blocks: [
      { p: "Estos términos se rigen por las leyes de la República de Colombia. Los consumidores pueden acudir a la Superintendencia de Industria y Comercio. Para cualquier consulta escríbenos a {correo}." },
    ] },
  ],
};

const en = {
  title: "Terms and conditions of use",
  effective: "Effective December 6, 2026",
  note: "Courtesy translation. The Spanish version is the one that governs.",
  labels: LABELS.en,
  sections: [
    { h: "Purpose and acceptance", blocks: [
      { p: "Scan In is a technology platform to publish events, receive registrations, issue QR-code tickets and control entry. These terms govern its use by organizers (who publish events) and attendees (who register)." },
      { p: "By creating an account or using the platform you accept these terms and the Privacy policy. You must be of legal age to create an account." },
    ] },
    { h: "Accounts", blocks: [
      { ul: [
        "You must provide truthful information and keep it up to date.",
        "You are responsible for keeping your password safe and for the activity on your account. Let us know at {correo} if you think someone used it without permission.",
        "You can delete your account at any time from My account.",
      ] },
    ] },
    { h: "What Scan In does and doesn't do", blocks: [
      { p: "Scan In is a technology intermediary: it does not organize, produce or guarantee events. The organizer is solely responsible for their event: that it takes place, its content, safety, permits, published information, changes and cancellations, and the relationship with attendees." },
    ] },
    { h: "Organizer obligations", blocks: [
      { ul: [
        "Publish truthful and complete information: date, venue, price, conditions and restrictions (for example, age).",
        "Hold the permits and registrations the law requires for the event, including registration in Colombia's PULEP and the other obligations of Law 1493 of 2011 for public performing-arts shows.",
        "Comply with consumer protection, capacity, safety and public order rules.",
        "Handle the inquiries, claims and requests of their attendees.",
        "Not publish illegal, misleading or discriminatory content, content inciting violence, or content that infringes third-party rights.",
      ] },
    ] },
    { h: "Attendees' personal data", blocks: [
      { p: "This section is the personal data transmission agreement between the organizer and Scan In (Colombian Law 1581 of 2012 and Decree 1377 of 2013, art. 25). The organizer accepts it when creating their account." },
      { h3: "Roles" },
      { p: "The organizer is the Controller of the data collected through their events' registration form. Scan In is the Processor: it processes that data on the organizer's behalf." },
      { h3: "Scope and activities of Scan In as processor" },
      { ul: [
        "Host the registration form and the collected data.",
        "Issue and send QR-code tickets, manage approvals and validate entry (check-in).",
        "Send event communications to attendees.",
        "Provide the organizer with the attendee list and its export.",
        "Provide technical support and handle incidents.",
        "Allow the platform administrator to access registration data for any event for support, traceability, entry verification, fraud prevention and legal compliance purposes. Every access is logged.",
      ] },
      { h3: "Scan In's obligations" },
      { ul: [
        "Process the data only for the purposes above, under the legal principles and the Privacy policy, which the organizer adopts for processing within the platform.",
        "Protect the security of the databases and keep the information confidential.",
        "Not use attendee data for its own purposes other than those described.",
        "Forward data subjects' inquiries and claims to the organizer and help answer them on time.",
        "Inform the organizer of security incidents affecting their data.",
        "Delete the data when the relationship ends, unless the law requires keeping it.",
      ] },
      { h3: "Organizer's obligations" },
      { ul: [
        "Ask only for the data needed for the event and not request sensitive data unless essential, always as optional.",
        "Use the data only to manage the event and, for promotions, only that of people who agreed.",
        "Handle data subjects' inquiries (10 business days) and claims (15 business days) within the legal deadlines.",
        "Protect any data exported or downloaded and have their own data policy if using it outside the platform.",
        "Comply with Law 1581 of 2012 and its decrees, and answer to data subjects and authorities for the processing they decide.",
      ] },
      { h3: "Providers" },
      { p: "The organizer authorizes Scan In to rely on the providers described in the Privacy policy (hosting, database, images, email, maps and artificial intelligence), which process data under equivalent security and confidentiality obligations." },
    ] },
    { h: "Tickets, entry and resale", blocks: [
      { ul: [
        "Each ticket has a QR code valid for a single entry. Don't share it: whoever first presents a valid code gets in.",
        "The organizer may require prior approval; until approved, the code doesn't grant access.",
        "When the platform allows reselling a ticket, it may only be done within Scan In and at the original price. Forging tickets or reselling them elsewhere at higher prices is prohibited.",
      ] },
    ] },
    { h: "Payments", blocks: [
      { p: "While online payment is not enabled, the price published by the organizer is informative and payment is arranged directly with them." },
      { p: "When online payment is enabled: prices will be shown in Colombian pesos with the total amount (ticket plus service fee) before confirming; Scan In's commission for the organizer will be disclosed before they publish paid events; refunds for event cancellations or changes are the organizer's responsibility under the law, and buyers keep their rights under Colombia's Consumer Statute (Law 1480 of 2011), including payment reversal where applicable." },
    ] },
    { h: "Content and intellectual property", blocks: [
      { p: "The organizer keeps the rights to the content they publish (texts, images, logos) and authorizes Scan In to display and adapt it to provide the service and promote the event within the platform. The Scan In brand, design and software belong to Scan In." },
      { p: "AI suggestions are proposals: the organizer decides what to publish and is responsible for it." },
    ] },
    { h: "Prohibited uses", blocks: [
      { ul: [
        "Impersonating other people or entities, or creating fake events.",
        "Using the platform for fraud, scams or illegal activities.",
        "Scraping data, sending spam or attempting to breach the service's security.",
      ] },
    ] },
    { h: "Liability", blocks: [
      { p: "Scan In makes reasonable efforts to keep the service running continuously and securely, but there may be interruptions. Scan In is not responsible for events or for the acts of organizers or attendees. Nothing above limits the rights the law grants consumers." },
    ] },
    { h: "Suspension and termination", blocks: [
      { p: "We may suspend or close accounts and remove events that breach these terms or the law, stating the reason. You can stop using the service and delete your account at any time." },
    ] },
    { h: "Changes", blocks: [
      { p: "If we change these terms substantially we'll notify you beforehand, and organizers will be asked to accept them again to keep publishing." },
    ] },
    { h: "Governing law and contact", blocks: [
      { p: "These terms are governed by the laws of the Republic of Colombia. Consumers may contact the Superintendence of Industry and Commerce. For any question write to {correo}." },
    ] },
  ],
};

const pt = {
  title: "Termos e condições de uso",
  effective: "Vigentes desde 6 de dezembro de 2026",
  note: "Tradução de cortesia. A versão em espanhol é a que prevalece.",
  labels: LABELS.pt,
  sections: [
    { h: "Objeto e aceitação", blocks: [
      { p: "O Scan In é uma plataforma tecnológica para publicar eventos, receber inscrições, emitir ingressos com código QR e controlar a entrada. Estes termos regulam o uso por organizadores (quem publica eventos) e participantes (quem se inscreve)." },
      { p: "Ao criar uma conta ou usar a plataforma, você aceita estes termos e a Política de privacidade. Para criar uma conta é preciso ser maior de idade." },
    ] },
    { h: "Contas", blocks: [
      { ul: [
        "Você deve informar dados verdadeiros e mantê-los atualizados.",
        "Você é responsável por guardar sua senha e pela atividade feita com sua conta. Avise-nos em {correo} se achar que alguém a usou sem permissão.",
        "Você pode excluir sua conta quando quiser em Minha conta.",
      ] },
    ] },
    { h: "O que o Scan In faz e o que não faz", blocks: [
      { p: "O Scan In é um intermediário tecnológico: não organiza, produz nem garante os eventos. O organizador é o único responsável pelo seu evento: que ele aconteça, seu conteúdo, a segurança, as licenças, as informações publicadas, mudanças e cancelamentos, e a relação com os participantes." },
    ] },
    { h: "Obrigações do organizador", blocks: [
      { ul: [
        "Publicar informações verdadeiras e completas: data, local, preço, condições e restrições (por exemplo, de idade).",
        "Ter as licenças e registros que a lei exige para o evento, incluindo o registro no PULEP e as demais obrigações da Lei colombiana 1493 de 2011 no caso de espetáculos públicos de artes cênicas.",
        "Cumprir as normas de proteção ao consumidor, capacidade, segurança e convivência.",
        "Atender as consultas, reclamações e solicitações dos seus participantes.",
        "Não publicar conteúdo ilegal, enganoso, discriminatório, que incite à violência ou que viole direitos de terceiros.",
      ] },
    ] },
    { h: "Dados pessoais dos participantes", blocks: [
      { p: "Esta seção é o contrato de transmissão de dados pessoais entre o organizador e o Scan In (Lei colombiana 1581 de 2012 e Decreto 1377 de 2013, art. 25). O organizador a aceita ao criar sua conta." },
      { h3: "Papéis" },
      { p: "O organizador é o Responsável pelo tratamento dos dados coletados no formulário de inscrição dos seus eventos. O Scan In é o Operador (encarregado): trata esses dados em nome do organizador." },
      { h3: "Alcance e atividades do Scan In como operador" },
      { ul: [
        "Hospedar o formulário de inscrição e os dados coletados.",
        "Emitir e enviar os ingressos com código QR, gerenciar aprovações e validar a entrada (check-in).",
        "Enviar aos participantes as comunicações do evento.",
        "Disponibilizar ao organizador a lista de inscritos e sua exportação.",
        "Prestar suporte técnico e atender incidentes.",
        "Permitir que o administrador da plataforma consulte os dados de inscrição de qualquer evento para fins de suporte, rastreabilidade, verificação de entradas, prevenção de fraudes e cumprimento de obrigações legais. Cada consulta fica registrada.",
      ] },
      { h3: "Obrigações do Scan In" },
      { ul: [
        "Tratar os dados apenas para as finalidades acima, conforme os princípios da lei e a Política de privacidade, que o organizador adota para o tratamento dentro da plataforma.",
        "Proteger a segurança das bases de dados e manter a confidencialidade das informações.",
        "Não usar os dados dos participantes para fins próprios diferentes dos descritos.",
        "Encaminhar ao organizador as consultas e reclamações dos titulares e colaborar para respondê-las no prazo.",
        "Informar o organizador sobre incidentes de segurança que afetem seus dados.",
        "Excluir os dados ao fim da relação, salvo quando a lei exigir guardá-los.",
      ] },
      { h3: "Obrigações do organizador" },
      { ul: [
        "Pedir só os dados necessários para o evento e não pedir dados sensíveis salvo se indispensável, sempre com resposta opcional.",
        "Usar os dados só para gerenciar o evento e, para enviar promoções, só os de quem autorizou.",
        "Atender as consultas (10 dias úteis) e reclamações (15 dias úteis) dos titulares nos prazos legais.",
        "Proteger os dados que exportar ou baixar e ter sua própria política de tratamento se usá-los fora da plataforma.",
        "Cumprir a Lei 1581 de 2012 e seus decretos, e responder perante os titulares e as autoridades pelo tratamento que decidir.",
      ] },
      { h3: "Fornecedores" },
      { p: "O organizador autoriza o Scan In a contar com os fornecedores descritos na Política de privacidade (hospedagem, banco de dados, imagens, e-mail, mapas e inteligência artificial), que tratam os dados com obrigações equivalentes de segurança e confidencialidade." },
    ] },
    { h: "Ingressos, entrada e revenda", blocks: [
      { ul: [
        "Cada ingresso tem um código QR que vale para uma única entrada. Não o compartilhe: entra quem apresentar primeiro um código válido.",
        "O organizador pode exigir aprovação prévia; enquanto não aprovar, o código não dá acesso.",
        "Quando a plataforma permitir revender um ingresso, isso só poderá ser feito dentro do Scan In e pelo preço original. É proibido falsificar ingressos ou revendê-los fora por preços maiores.",
      ] },
    ] },
    { h: "Pagamentos", blocks: [
      { p: "Enquanto a cobrança online não estiver habilitada, o preço publicado pelo organizador é informativo e o pagamento é combinado diretamente com ele." },
      { p: "Quando a cobrança online for habilitada: os preços serão mostrados em pesos colombianos com o valor total (ingresso mais taxa de serviço) antes de confirmar; a comissão do Scan In para o organizador será informada antes que ele publique eventos pagos; os reembolsos por cancelamento ou mudança do evento ficam a cargo do organizador conforme a lei, e o comprador mantém os direitos do Estatuto do Consumidor colombiano (Lei 1480 de 2011), incluindo a reversão do pagamento quando cabível." },
    ] },
    { h: "Conteúdo e propriedade intelectual", blocks: [
      { p: "O organizador mantém os direitos sobre o conteúdo que publica (textos, imagens, logos) e autoriza o Scan In a exibi-lo e adaptá-lo para prestar o serviço e divulgar o evento dentro da plataforma. A marca Scan In, seu design e seu software pertencem ao Scan In." },
      { p: "As sugestões com inteligência artificial são propostas: o organizador decide o que publica e responde por isso." },
    ] },
    { h: "Usos proibidos", blocks: [
      { ul: [
        "Passar-se por outras pessoas ou entidades, ou criar eventos falsos.",
        "Usar a plataforma para fraudes, golpes ou atividades ilegais.",
        "Extrair dados de forma automatizada, enviar spam ou tentar violar a segurança do serviço.",
      ] },
    ] },
    { h: "Responsabilidade", blocks: [
      { p: "O Scan In faz esforços razoáveis para que o serviço funcione de forma contínua e segura, mas pode haver interrupções. O Scan In não responde pelos eventos nem pelos atos de organizadores ou participantes. Nada disso limita os direitos que a lei garante aos consumidores." },
    ] },
    { h: "Suspensão e encerramento", blocks: [
      { p: "Podemos suspender ou encerrar contas e retirar eventos que descumpram estes termos ou a lei, informando o motivo. Você pode deixar de usar o serviço e excluir sua conta a qualquer momento." },
    ] },
    { h: "Alterações", blocks: [
      { p: "Se alterarmos estes termos de forma substancial, avisaremos antes, e pediremos aos organizadores que os aceitem de novo para continuar publicando." },
    ] },
    { h: "Lei aplicável e contato", blocks: [
      { p: "Estes termos são regidos pelas leis da República da Colômbia. Os consumidores podem recorrer à Superintendência de Indústria e Comércio. Para qualquer dúvida, escreva para {correo}." },
    ] },
  ],
};

export default { es, en, pt };
