/* A made-up family to try the app with, at #demo. Descriptions are our own. */

const T = (id, title, original, year, overview) => ({
  id,
  type: id.split('_')[0],
  title,
  original,
  year,
  overview,
  poster: '',
});
const all = [
  T(
    'movie_580175',
    'Druk',
    'Druk',
    '2020',
    'Fire gymnasielærere afprøver en teori om, at livet bliver bedre med lidt alkohol i blodet. Først går det forrygende. Så går det knap så godt.',
  ),
  T(
    'tv_1',
    'Slow Horses',
    'Slow Horses',
    '2022',
    "MI5's dummeste agenter er parkeret på et faldefærdigt kontor under den ulidelige Jackson Lamb, men ender alligevel midt i de store sager.",
  ),
  T(
    'movie_2',
    'Alene hjemme',
    'Home Alone',
    '1990',
    'Familien rejser på juleferie og glemmer Kevin på otte år. Han klarer sig fint, indtil to indbrudstyve får øje på huset.',
  ),
  T(
    'tv_3',
    'Matador',
    'Matador',
    '1978',
    'Mads Skjern slår sig ned i Korsbæk og vender op og ned på provinsbyens faste orden.',
  ),
  T(
    'movie_4',
    'Parasit',
    '기생충',
    '2019',
    'En fattig familie lister sig ind i en rig families hjem, én stilling ad gangen.',
  ),
  T(
    'movie_5',
    'Paddington 2',
    'Paddington 2',
    '2017',
    'Bjørnen Paddington leder efter den perfekte gave til tante Lucy og havner uskyldigt i fængsel.',
  ),
  T(
    'tv_6',
    'Borgen',
    'Borgen',
    '2010',
    'Birgitte Nyborg bliver uventet statsminister og må finde ud af, hvad magten koster.',
  ),
  T(
    'movie_7',
    'Dune',
    'Dune',
    '2021',
    'Paul Atreides følger sin familie til ørkenplaneten Arrakis, hvor alle vil have fat i det samme krydderi.',
  ),
  T(
    'movie_8',
    'Klaus',
    'Klaus',
    '2019',
    'Et dovent postbud bliver sendt til verdens nordligste by og møder en mut tømrer med et skur fuldt af legetøj.',
  ),
  T(
    'tv_9',
    'Only Murders in the Building',
    'Only Murders in the Building',
    '2021',
    'Tre naboer med hang til krimipodcasts får pludselig et rigtigt mord i opgangen.',
  ),
];
const put = (i, by, at, votes) =>
  Object.assign({}, all[i], { by, at, votes: Object.assign({ [by]: 1 }, votes) });
/* What TMDB would have said about them, in TMDB's own form, so the demo goes the same way as the real thing. */
const people = (...x) =>
  x.map((p) => {
    const [name, character] = p.split(' = ');
    return { name, character };
  });
const on = (...x) => ({
  results: { DK: { flatrate: x.map((provider_name) => ({ provider_name })) } },
});
const film = (runtime, genres, director, cast, more) =>
  Object.assign(
    {
      runtime,
      genres: people(...genres),
      credits: { cast: people(...cast), crew: [{ name: director, job: 'Director' }] },
    },
    more,
  );
const series = (genres, creator, cast, more) =>
  Object.assign(
    { genres: people(...genres), created_by: people(creator), credits: { cast: people(...cast) } },
    more,
  );
const about = {
  movie_580175: film(117, ['Drama', 'Komedie'], 'Thomas Vinterberg', [
    'Mads Mikkelsen = Martin',
    'Thomas Bo Larsen = Tommy',
    'Magnus Millang = Nikolaj',
    'Lars Ranthe = Peter',
  ]),
  tv_1: series(
    ['Krimi', 'Drama'],
    'Will Smith',
    [
      'Gary Oldman = Jackson Lamb',
      'Jack Lowden = River Cartwright',
      'Kristin Scott Thomas = Diana Taverner',
    ],
    { 'watch/providers': on('Apple TV') },
  ),
  movie_2: film(
    103,
    ['Komedie', 'Familie'],
    'Chris Columbus',
    ['Macaulay Culkin = Kevin', 'Joe Pesci = Harry', 'Daniel Stern = Marv'],
    { 'watch/providers': on('Disney Plus', 'Viaplay') },
  ),
  tv_3: series(
    ['Drama', 'Komedie'],
    'Lise Nørgaard',
    [
      'Jørgen Buckhøj = Mads Skjern',
      'Ghita Nørby = Ingeborg Skjern',
      'Malene Schwartz = Maude Varnæs',
    ],
    {
      number_of_seasons: 4,
      number_of_episodes: 24,
      status: 'Ended',
      'watch/providers': on('DRTV'),
    },
  ),
  movie_4: film(133, ['Thriller', 'Drama'], 'Bong Joon-ho', [
    'Song Kang-ho = Ki-taek',
    'Lee Sun-kyun = Dong-ik',
    'Cho Yeo-jeong = Yeon-kyo',
  ]),
  movie_5: film(104, ['Familie', 'Komedie'], 'Paul King', [
    'Ben Whishaw = Paddington',
    'Hugh Grant = Phoenix Buchanan',
    'Sally Hawkins = Mary Brown',
  ]),
  tv_6: series(
    ['Drama'],
    'Adam Price',
    [
      'Sidse Babett Knudsen = Birgitte Nyborg',
      'Birgitte Hjort Sørensen = Katrine Fønsmark',
      'Pilou Asbæk = Kasper Juul',
    ],
    { number_of_seasons: 3, number_of_episodes: 30, status: 'Ended' },
  ),
  movie_7: film(155, ['Science fiction', 'Eventyr'], 'Denis Villeneuve', [
    'Timothée Chalamet = Paul Atreides',
    'Rebecca Ferguson = Lady Jessica',
    'Zendaya = Chani',
  ]),
  movie_8: film(
    97,
    ['Animation', 'Familie', 'Komedie'],
    'Sergio Pablos',
    ['Jason Schwartzman = Jesper', 'J.K. Simmons = Klaus', 'Rashida Jones = Alva'],
    { 'watch/providers': on('Netflix') },
  ),
  tv_9: series(
    ['Krimi', 'Komedie'],
    'Steve Martin',
    ['Steve Martin = Charles', 'Martin Short = Oliver', 'Selena Gomez = Mabel'],
    { 'watch/providers': on('Disney Plus') },
  ),
};
const me = 'pfar';
const family = {
  members: {
    pmor: { name: 'Mor' },
    pfar: { name: 'Far' },
    pida: { name: 'Ida' },
    poscar: { name: 'Oscar' },
  },
  titles: [
    put(8, 'pfar', 5, { pida: 2, poscar: 2 }),
    put(0, 'pmor', 4, { pida: 12, poscar: 2 }),
    put(1, 'poscar', 3),
    put(2, 'pida', 2, { pmor: 15, pfar: 14, poscar: 15 }),
    put(3, 'pmor', 1, { pida: 2 }),
  ],
};

export { all as demoCatalog, about as demoAbout, me as demoMe, family as demoFamily };
