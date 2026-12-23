// Categoría por defecto de un evento según su nombre y su descripción.
// Se calcula en el dispositivo, al instante y sin IA (la de la portada puede no
// estar configurada o no haberse usado). El nombre pesa el triple. Es solo el
// valor inicial: el organizador lo cambia en Publicación.
//
// Palabras sin tildes y en minúscula. Terminadas en "*" valen como comienzo
// ("program*" → programación, programadores); el resto, palabra entera con
// plural opcional ("arte" no casa con "artesanal"). Frases con "_".
const PALABRAS = {
  tech: "tech tecnolog* software hackat* hackaton programacion programador* developer desarrollador* codigo coding devops startup inteligencia_artificial ia ai machine_learning blockchain cripto* crypto* ciberseg* cybersec* robotic* javascript python react web3 ux gamer videojuego esports",
  comida: "comida gastro* cata degusta* tasting brunch cena dinner almuerzo desayuno vino wine cerveza beer coctel* cocktail cafe coffee cocina* cooking chef parrilla* asado bbq hamburguesa burger pizza sushi taco postre restaurante food foodie maridaje whisky ron tequila mezcal jantar cerveja culinari*",
  deporte: "deport* sport futbol football soccer futsal baloncesto basket* tenis padel voleibol volley* carrera maraton marathon media_maraton running runner trail 5k 10k 21k 42k ciclis* bici* cycling natacion torneo campeonato crossfit gym entrenamiento boxeo mma skate* surf* patinaje escalada senderismo hiking caminata corrida futebol torneio partido golf",
  bienestar: "bienestar wellness yoga pilates medita* mindful* respiracion breathwork retiro spa salud health sanacion healing holistic* reiki autocuidado terapia terapeutic* psicolog* temazcal tantra ice_bath bem-estar saude retiro nutricion",
  arte: "arte art artist* concierto concert musica* music teatro theater theatre obra danza ballet exposicion exhibicion exhibition galeria museo cine cinema film* pelicula cortometraje pintura painting ceramica escultura fotograf* photo* poesia literari* literatura libro book cultur* festival banda jazz rock orquesta sinfonic* opera acustic* recital stand_up comedia comedy ilustracion diseno moda show teatral exposicao",
  social: "social fiesta party rumba parrand* networking after_party afterparty after_office rooftop dj techno house reggaeton* perreo guaracha electronic* cumpleanos birthday boda matrimonio wedding grado graduacion graduation encuentro reunion integracion despedida halloween navidad* naviden* christmas ano_nuevo new_year celebracion aniversario disfraces karaoke pool_party club discoteca festa aniversario quinceaner* baby_shower singles citas novena",
};

const normal = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const REGLAS = Object.entries(PALABRAS).map(([slug, lista]) => {
  const alternativas = [...new Set(normal(lista).split(" "))].map((p) => {
    const q = p.replace(/_/g, " ");
    return q.endsWith("*") ? `${escapar(q.slice(0, -1))}[a-z0-9]*` : `${escapar(q)}(?:e?s)?`;
  });
  return [slug, new RegExp(`(?<![a-z0-9])(?:${alternativas.join("|")})(?![a-z0-9])`, "g")];
});

/** Slug de la categoría que mejor encaja; "otro" si nada lo indica; null si no hay texto. */
export function guessCategory(title, description) {
  const t = normal(title);
  const d = normal(description);
  if (!t.trim() && !d.trim()) return null;
  let mejor = "otro";
  let puntos = 0;
  for (const [slug, re] of REGLAS) {
    // Palabras distintas: repetir "café" cinco veces no cuenta cinco veces.
    const n = new Set(t.match(re)).size * 3 + new Set(d.match(re)).size;
    if (n > puntos) { mejor = slug; puntos = n; }
  }
  return mejor;
}
