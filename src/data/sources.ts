import type { Source } from '../domain/types'

/** Osrednji register virov. Entitete se nanje sklicujejo prek ID-ja. */
const list: Source[] = [
  // srednjeveški viri
  { id: 'pvl', access: 'via', citation: 'Povest minulih let (Повѣсть времѧньныхъ лѣтъ), začetek 12. stoletja; najstarejši ohranjeni prepis je Lavrentijev kodeks (1377). Angleški prevod: S. H. Cross, O. P. Sherbowitz-Wetzor, The Russian Primary Chronicle: Laurentian Text, Cambridge (MA), 1953.', url: 'http://www.mgh-bibliothek.de/dokumente/a/a011458.pdf' },
  { id: 'hypatian', access: 'via', citation: 'Hipatijev kodeks (ok. 1425), zapis pod letom 1114 z glosami iz slovanskega prevoda kronike Janeza Malale.' },
  { id: 'slovo', access: 'via', citation: 'Slovo o vojnem pohodu Igorjevem, staroruska pesnitev, običajno datirana v konec 12. stoletja.' },
  { id: 'christolover', access: 'via', citation: 'Beseda nekega Kristoljubca (Слово некоего Христолюбца), staroruska pridiga proti poganskim običajem; datacija je sporna (11.–14. stoletje).' },
  { id: 'gregory', access: 'via', citation: 'Beseda svetega Gregorja, staroruska predelava pridige proti malikom, znana iz rokopisov 15. stoletja.' },
  { id: 'abraham', access: 'via', citation: 'Življenje Avraamija Rostovskega, hagiografsko besedilo z omembo Velesovega kamnitega malika.' },
  { id: 'procopius', access: 'via', citation: 'Prokopij iz Cezareje, Gotske vojne, 6. stoletje: opis boga, tvorca strele, pri Slovanih (brez imena).' },
  { id: 'saxo', access: 'via', citation: 'Saxo Grammaticus, Gesta Danorum, knjiga XIV, poglavje 39, konec 12. ali začetek 13. stoletja.' },
  { id: 'helmold', access: 'via', citation: 'Helmold iz Bosaua, Chronica Slavorum, 12. stoletje.' },
  { id: 'knytlinga', access: 'via', citation: 'Knýtlinga saga, 13. stoletje.' },
  { id: 'ebo', access: 'via', citation: 'Ebo, Življenje sv. Otona Bamberškega, 1151 (navedena mesta: II, 13; III, 1).' },
  { id: 'herbord', access: 'via', citation: 'Herbord, Dialog o življenju sv. Otona Bamberškega, ok. 1158–1159 (navedeno mesto: II, 32–33).' },
  { id: 'priefling', access: 'via', citation: 'Menih iz Prüfeninga (Monachus Prieflingensis), Življenje sv. Otona, pred 1146 (navedena mesta: II, 5–6; II, 11).' },
  { id: 'adam', access: 'via', citation: 'Adam iz Bremna, Gesta Hammaburgensis ecclesiae pontificum, II, 22, 11. stoletje.' },
  // raziskave
  { id: 'zaroff1999', access: 'read', citation: 'R. Zaroff, »Organized Pagan Cult in Kievan Rus’: The Invention of Foreign Elite or Evolution of Local Tradition?«, Studia Mythologica Slavica 2 (1999), 47–76.', url: 'https://ojs.zrc-sazu.si/sms/article/download/1844/1591/4809' },
  { id: 'kutarev2021', access: 'read', citation: 'O. V. Kutarev, »Dazhbog: The Ancient Slavic Pagan Deity of the Shining Sky«, Studia Mythologica Slavica 24 (2021), 195–217.', url: 'https://ojs.zrc-sazu.si/sms/article/download/10427/9574' },
  { id: 'dynda2014', access: 'read', citation: 'J. Dynda, »The Three-Headed One at the Crossroad: A Comparative Study of the Slavic God Triglav«, Studia Mythologica Slavica 17 (2014), 57–82.', url: 'https://ojs.zrc-sazu.si/sms/article/download/1495/1244' },
  { id: 'rosik2019', access: 'read', citation: 'S. Rosik, »Kult Trzygława w Szczecinie lat 20. XII stulecia. Między monolatrią a „dwuwiarą”«, Slavia Antiqua 60 (2019), 95–106. DOI: 10.14746/sa.2019.60.5 (pregledan povzetek).', url: 'https://pressto.amu.edu.pl/index.php/sla/article/view/22021' },
  { id: 'kajkowski2013', access: 'read', citation: 'K. Kajkowski, P. Szczepanik, »The multi-faced so-called miniature idols from the Baltic Sea area«, Studia Mythologica Slavica 16 (2013), 55–86.', url: 'https://ojs.zrc-sazu.si/sms/article/download/1529/1274/3997' },
  { id: 'borissoff2014', access: 'record', citation: 'C. L. Borissoff, »Non-Iranian origin of the Eastern-Slavonic god Xŭrsŭ/Xors«, Studia Mythologica Slavica 17 (2014). DOI: 10.3986/sms.v17i0.1491.', url: 'https://doi.org/10.3986/sms.v17i0.1491' },
  { id: 'ivankovic2019', access: 'record', citation: 'M. Ivanković, »New Insights on Slavic God Volosъ / Velesъ from a Vedic Perspective«, Studia Mythologica Slavica 22 (2019), 55–81.', url: 'https://ojs.zrc-sazu.si/sms/article/view/7597' },
  { id: 'zaroff2019', access: 'record', citation: 'R. Zaroff, »Rugian Slavic God Sventovit – One More Time«, Studia Mythologica Slavica 22 (2019), 37–54. DOI: 10.3986/SMS20192202.', url: 'https://ojs.zrc-sazu.si/sms/article/view/7598' },
  { id: 'trkanjec2013', access: 'record', citation: 'L. Trkanjec, »Chthonic Aspects of the Pomeranian Deity Triglav …«, Studia Mythologica Slavica 16 (2013). DOI: 10.3986/sms.v16i0.1526.', url: 'https://doi.org/10.3986/sms.v16i0.1526' },
  { id: 'kalik2018', access: 'record', citation: 'J. Kalik, A. Uchitel, Slavic Gods and Heroes, Routledge, 2018.', url: 'https://www.taylorfrancis.com/books/9781351028707' },
  { id: 'alvarez2021', access: 'record', citation: 'J. A. Álvarez-Pedrosa (ur.), Sources of Slavic Pre-Christian Religion, Brill, 2021. ISBN 978-90-04-44138-5.' },
  { id: 'rosik2020', access: 'record', citation: 'S. Rosik, The Slavic Religion in the Light of 11th- and 12th-Century German Chronicles, Brill, 2020. ISBN 978-90-04-33148-8.' },
  { id: 'luczynski2020', access: 'record', citation: 'M. Łuczyński, Bogowie dawnych Słowian, Kielce, 2020. ISBN 978-83-60777-83-1.' },
  { id: 'gieysztor2006', access: 'record', citation: 'A. Gieysztor, Mitologia Słowian, Varšava, 2006. ISBN 978-83-235-0234-0.' },
  { id: 'babic', access: 'record', citation: 'S. Babič, Raziskave slovanske mitologije, predavanje, Inštitut za slovensko narodopisje ZRC SAZU.', url: 'https://ikss.zrc-sazu.si/sites/default/files/SLOVANSKA%20MITOLOGIJA.pdf' },
  { id: 'kelemina1930', access: 'record', citation: 'J. Kelemina, Bajke in pripovedke slovenskega ljudstva, Celje, 1930 (pripoved o Mokoški).' },
  // arheologija
  { id: 'dyggve1959', access: 'record', citation: 'E. Dyggve, »Der slawische Viermastenbau auf Rügen. Beobachtungen zu dem Swantewittempel des Saxo Grammaticus«, Germania 37 (1959), 193 sl. Obravnava tudi izkopavanja C. Schuchhardta na Arkoni leta 1921.', url: 'https://journals.ub.uni-heidelberg.de/index.php/germania/article/view/41932/35582' },
  { id: 'filipowiak1975', access: 'record', citation: 'W. Filipowiak, J. Wojtasik, »Światowit z Wolina«, Z Otchłani Wieków 41/2 (1975), 82–89.' },
  { id: 'szczepanik2013', access: 'record', citation: 'P. Szczepanik, »Early mediaeval multi-faced figures from the area of the Baltic Sea basin – evidence of intercultural contacts or universal phenomenon?«, AHP 21 (2013). DOI: 10.12775/AHP.2013.003.', url: 'https://doi.org/10.12775/AHP.2013.003' },
  { id: 'figurines', access: 'record', citation: '»Comparative analysis of early medieval anthropomorphic wooden figurines from Poland. Representations of gods, the deceased or ritual objects?«, Sprawozdania Archeologiczne (avtorji so navedeni na povezavi).', url: 'https://journals.iaepan.pl/sa/article/view/1725' },
  { id: 'wmuzeach', access: 'record', citation: 'Muzejski zapis »Figurine – ancestor«, wmuzeach.pl: lesene figurice iz Wolina in spor o njihovi razlagi.', url: 'https://wmuzeach.pl/all-objects/TrAfewFU363EbZIQZold_figurine-ancestor-' },
]
export const SOURCES: Record<string, Source> = Object.fromEntries(list.map((s) => [s.id, s]))
