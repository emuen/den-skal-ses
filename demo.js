/* A made-up family to try the app with, at #demo. Descriptions are our own. */
"use strict";
(function () {
  const T = (id, title, original, year, overview) => ({ id, type: id.split('_')[0], title, original, year, overview, poster: '' });
  const all = [
    T('movie_580175', 'Druk', 'Druk', '2020', 'Fire gymnasielærere afprøver en teori om, at livet bliver bedre med lidt alkohol i blodet. Først går det forrygende. Så går det knap så godt.'),
    T('tv_1', 'Slow Horses', 'Slow Horses', '2022', 'MI5\'s dummeste agenter er parkeret på et faldefærdigt kontor under den ulidelige Jackson Lamb, men ender alligevel midt i de store sager.'),
    T('movie_2', 'Alene hjemme', 'Home Alone', '1990', 'Familien rejser på juleferie og glemmer Kevin på otte år. Han klarer sig fint, indtil to indbrudstyve får øje på huset.'),
    T('tv_3', 'Matador', 'Matador', '1978', 'Mads Skjern slår sig ned i Korsbæk og vender op og ned på provinsbyens faste orden.'),
    T('movie_4', 'Parasit', '기생충', '2019', 'En fattig familie lister sig ind i en rig families hjem, én stilling ad gangen.'),
    T('movie_5', 'Paddington 2', 'Paddington 2', '2017', 'Bjørnen Paddington leder efter den perfekte gave til tante Lucy og havner uskyldigt i fængsel.'),
    T('tv_6', 'Borgen', 'Borgen', '2010', 'Birgitte Nyborg bliver uventet statsminister og må finde ud af, hvad magten koster.'),
    T('movie_7', 'Dune', 'Dune', '2021', 'Paul Atreides følger sin familie til ørkenplaneten Arrakis, hvor alle vil have fat i det samme krydderi.'),
    T('movie_8', 'Klaus', 'Klaus', '2019', 'Et dovent postbud bliver sendt til verdens nordligste by og møder en mut tømrer med et skur fuldt af legetøj.'),
    T('tv_9', 'Only Murders in the Building', 'Only Murders in the Building', '2021', 'Tre naboer med hang til krimipodcasts får pludselig et rigtigt mord i opgangen.')
  ];
  const put = (i, by, at, votes) => Object.assign({}, all[i], { by, at, votes: Object.assign({ [by]: 1 }, votes) });
  window.Demo = { catalog: all, me: 'pfar', family: {
    members: { pmor: { name: 'Mor' }, pfar: { name: 'Far' }, pida: { name: 'Ida' }, poscar: { name: 'Oscar' } },
    titles: [put(8, 'pfar', 5, { pida: 2, poscar: 2 }), put(0, 'pmor', 4, { pida: -1, poscar: 2 }), put(1, 'poscar', 3), put(2, 'pida', 2, { pmor: 1, pfar: 1, poscar: 1 }), put(3, 'pmor', 1, { pida: 2 })]
  } };
})();
