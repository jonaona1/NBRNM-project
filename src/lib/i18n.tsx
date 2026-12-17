import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type Lang = 'mk' | 'sq' | 'en';
// [Macedonian, Albanian, English]
const S = {
  maxTerm: ['Макс. рок', 'Afati maks.', 'Max. term'], svtShort: ['СВТ', 'SVT', 'SVT'], 
  tabSearch: ['Пребарај', 'Kërko', 'Search'], tabEarly: ['Предвремено враќање', 'Kthim i hershëm', 'Early repayment'], tabTime: ['Низ времето', 'Me kohë', 'Over time'],
  from: ['од', 'nga', 'from'],
  whatDo: ['Што можете да направите', 'Çfarë mund të bëni', 'What you can do'],
  stopsHere: ['не ја објавува каматата, споредбата застанува тука.', 'nuk e publikon interesin, krahasimi ndalet këtu.', "doesn't publish the rate, the comparison stops here."],
  afterWord: ['По', 'Pas', 'After'],
  forLength: ['За рок од', 'Për afat prej', 'For a term of'],
  feeOptional: ['Еднократен надомест (по избор)', 'Tarifë e njëhershme (opsionale)', 'One-off fee (optional)'],
  youSave: ['Заштедувате', 'Kurseni', 'You save'],
  payOffIn: ['Го исплаќам по', 'E shlyej pas', 'I pay it off after'],
  loanPaid: ['Исплатено од кредитот', 'E shlyer nga kredia', 'Loan paid off'],
  ownValues: ['Свои вредности', 'Vlerat e mia', 'My own values'],
  totalPaid: ['Вкупно платено', 'Gjithsej e paguar', 'Total paid'],
  feeShort: ['Надомест', 'Tarifa', 'Fee'],
  purposeQ: ['Која е целта?', 'Cili është qëllimi?', 'What is the purpose?'],
  purposeA: ['Поголема транспарентност, полесна споредба на производите, заштита на клиентите и финансиска едукација.', 'Më shumë transparencë, krahasim më i lehtë i produkteve, mbrojtje e klientëve dhe edukim financiar.', 'More transparency, easier comparison of products, protection of customers and financial education.'],
  searchLine: ['Сите понуди од банките и штедилниците, со филтри и подредување.', 'Të gjitha ofertat e bankave dhe kursimoreve, me filtra dhe renditje.', 'All offers from banks and savings houses, with filters and sorting.'],
  dataFrom: ['Податоци: sporedi.nbrm.mk', 'Të dhëna: sporedi.nbrm.mk', 'Data: sporedi.nbrm.mk'],
  language: ['Јазик', 'Gjuha', 'Language'],
  earlyQ: ['Колку заштедувате ако кредитот го вратите порано?', 'Sa kurseni nëse kredinë e ktheni më herët?', 'How much do you save if you repay the loan early?'],
  timeQ: ['Која банка е поевтина на подолг рок?', 'Cila bankë del më lirë në afat të gjatë?', 'Which bank is cheaper in the long run?'],
  upToThen: ['е поевтина, а потоа', 'është më e lirë, pastaj', 'is cheaper, after that'],
  upToLen: ['До', 'Deri në', 'Up to'],
  everyPeriod: ['е поевтина за секој рок.', 'është më e lirë për çdo afat.', 'is cheaper for every period.'],
  cantLong: ['Не може да се спореди на подолг рок', 'Nuk mund të krahasohet në afat të gjatë', "Can't compare in the long run"],
  noLaterRate: ['не ја објавува каматата потоа.', 'nuk e publikon interesin e mëvonshëm.', "doesn't publish the later rate."],
  fixedFor: ['Фиксна камата', 'Interes fiks', 'Fixed rate for'], rateAfter: ['Камата потоа', 'Interesi më pas', 'Rate after that'],
  payChange: ['Промена на ратата', 'Ndryshimi i këstit', 'Monthly payment change'],
  simulateEarly: ['Симулирај предвремено враќање', 'Simulo kthimin e hershëm', 'Simulate early repayment'],
  compareTime: ['Спореди низ времето', 'Krahaso me kohë', 'Compare over time'],
  details: ['Детали', 'Detajet', 'Details'], 
  totalByLength: ['Вкупно враќате, според рокот на кредитот', 'Kthen gjithsej, sipas afatit të kredisë', 'Total you repay, by loan length'],
  paidUntil: ['Платени рати до тогаш', 'Këste të paguara deri atëherë', 'Instalments paid until then'],
  leftToPay: ['Преостанат долг што го враќате', 'Borxhi i mbetur që e ktheni', 'Remaining debt you pay off'],
  earlyFeeLabel: ['Надомест за предвремено враќање', 'Tarifa e shlyerjes së parakohshme', 'Early repayment fee'],
  interestSaved: ['Заштедена камата', 'Interesi i kursyer', 'Interest saved'],
  netLoss: ['Надоместот е поголем од заштедата', 'Tarifa është më e madhe se kursimi', 'The fee is bigger than the saving'],
  totalPlanned: ['Вкупно според договорот', 'Gjithsej sipas kontratës', 'Total under the contract'],
  feeCheck: ['Внесете го надоместот од договорот. Кај варијабилна камата често нема надомест.', 'Shkruani tarifën nga kontrata. Te interesi i ndryshueshëm shpesh nuk ka tarifë.', 'Enter the fee from your contract. With a variable rate there is often no fee.'],
  paidOff: ['Исплатено', 'E shlyer', 'Paid off'],
  institution: ['Финансиска институција', 'Institucioni financiar', 'Financial institution'], sortUpdated: ['Ажурирано на', 'Përditësuar më', 'Updated on'],
  visit: ['Посети ја страната', 'Vizito faqen', 'Visit the page'], bankSite: ['Веб-страница на банката', 'Faqja e bankës', "Bank's website"], moreInfo: ['Додатни информации', 'Informacione shtesë', 'Additional information'],
  imp1: ['Финансиските институции нудат и други производи и услуги коишто не се прикажани на оваа платформа. Тие можат да се најдат на официјалните интернет-страници на секоја банка и штедилница.', 'Institucionet financiare ofrojnë edhe produkte dhe shërbime të tjera që nuk shfaqen në këtë platformë. Ato mund të gjenden në faqet zyrtare të internetit të çdo banke dhe kursimoreje.', 'Financial institutions also offer other products and services that are not shown on this platform. They can be found on the official website of each bank and savings house.'],
  imp2: ['Податоците за производите во оваа платформа не ја прикажуваат задолжително промотивната понуда. За подетални информации околу промотивните понуди се препорачува да се обратите до соодветните банки и штедилници.', 'Të dhënat për produktet në këtë platformë nuk e tregojnë domosdoshmërisht ofertën promocionale. Për më shumë informacion rreth ofertave promocionale, rekomandohet të drejtoheni te bankat dhe kursimoret përkatëse.', 'The product data on this platform does not necessarily show the promotional offer. For more details on promotional offers, please contact the relevant banks and savings houses.'],
  imp3: ['Производите прикажани во платформата може да имаат различни имиња во споредба со тарифниците објавени на интернет-страниците на финансиските институции. Сепак, нивните карактеристики се исти.', 'Produktet e shfaqura në platformë mund të kenë emra të ndryshëm krahasuar me tarifat e publikuara në faqet e institucioneve financiare. Megjithatë, karakteristikat e tyre janë të njëjta.', 'Products shown on the platform may have different names compared with the price lists published on the financial institutions\' websites. Their characteristics are, however, the same.'],
  impLoan: ['Податоците за кредитите се од финансиските институции, кои што се одговорни за нивната точност, веродостојност и за редовното ажурирање.', 'Të dhënat për kreditë vijnë nga institucionet financiare, të cilat përgjigjen për saktësinë, besueshmërinë dhe përditësimin e rregullt të tyre.', 'The loan data comes from the financial institutions, which are responsible for its accuracy, reliability and regular updating.'],
  impDeposit: ['Податоците за депозитите се од финансиските институции, кои што се одговорни за нивната точност, веродостојност и за редовното ажурирање.', 'Të dhënat për depozitat vijnë nga institucionet financiare, të cilat përgjigjen për saktësinë, besueshmërinë dhe përditësimin e rregullt të tyre.', 'The deposit data comes from the financial institutions, which are responsible for its accuracy, reliability and regular updating.'],
  heroTitle: ['Споредба на кредити и депозити', 'Krahaso kreditë dhe depozitat', 'Compare loans and deposits'],
  heroText: ['За граѓаните: каматните стапки и условите на банките и штедилниците, на едно место.', 'Për qytetarët: normat e interesit dhe kushtet e bankave dhe kursimoreve, në një vend.', 'For citizens: interest rates and terms from banks and savings houses, in one place.'],
  aboutPlatform: ['За апликацијата', 'Rreth aplikacionit', 'About the app'],
  whatQ: ['Што е ова?', 'Çfarë është kjo?', 'What is this?'],
  whatA: ['Апликација за физички лица што ги споредува кредитите и депозитите пред да одлучите.', 'Aplikacion për individë që krahason kreditë dhe depozitat para se të vendosni.', 'An app for individuals that compares loans and deposits before you decide.'],
  howQ: ['Како функционира?', 'Si funksionon?', 'How does it work?'],
  howA: ['Пребарајте ги понудите, потоа видете колку заштедувате со предвремено враќање или која банка е поевтина на подолг рок.', 'Kërkoni ofertat, pastaj shikoni sa kurseni me kthim të hershëm ose cila bankë del më lirë në afat të gjatë.', 'Search the offers, then see how much early repayment saves or which bank is cheaper in the long run.'],
  whoQ: ['Од каде се податоците?', 'Nga vijnë të dhënat?', 'Where does the data come from?'],
  whoA: ['Од платформата на Народната банка. Банките и штедилниците одговараат за нивната точност.', 'Nga platforma e Bankës Popullore. Bankat dhe kursimoret përgjigjen për saktësinë e tyre.', "From the National Bank's platform. Banks and savings houses are responsible for its accuracy."],
  home: ['Почетна', 'Ballina', 'Home'], loans: ['Кредити', 'Kredi', 'Loans'], deposits: ['Депозити', 'Depozita', 'Deposits'],
  calc: ['Калкулатор', 'Kalkulator', 'Calculator'], 
  offers: ['понуди', 'oferta', 'offers'],
  save: ['Сакам да штедам', 'Dua të kursej', 'I want to save'],
  early: ['Што ако вратам порано?', 'Po nëse e kthej më herët?', 'What if I repay sooner?'],
  live: ['Податоци од', 'Të dhëna nga', 'Data from'], saved: ['Нема врска. Зачувани податоци од', 'Pa lidhje. Të dhëna të ruajtura nga', 'No connection. Saved data from'],
  loading: ['Се вчитува…', 'Duke u ngarkuar…', 'Loading…'], 
  filter: ['Филтри', 'Filtra', 'Filters'], clear: ['Исчисти', 'Pastro', 'Clear'], show: ['Прикажи', 'Shfaq', 'Show'],
  bank: ['Банка', 'Banka', 'Bank'], currency: ['Валута', 'Valuta', 'Currency'], type: ['Тип на кредит', 'Lloji i kredisë', 'Loan type'],
  rateType: ['Тип на каматна стапка', 'Lloji i normës së interesit', 'Interest rate type'], period: ['Рок', 'Afati', 'Period'], 
  salary: ['Примања во', 'Të ardhurat në', 'Income paid into'], yes: ['Да', 'Po', 'Yes'], no: ['Не', 'Jo', 'No'],
  sort: ['Подреди', 'Rendit', 'Sort'], byRate: ['Камата', 'Interesi', 'Interest'], sortRate: ['Номинална каматна стапка', 'Norma nominale e interesit', 'Nominal interest rate'], sortCost: ['Стапка на вкупни трошоци', 'Norma e kostos totale', 'Total cost rate'], 
  none: ['Нема понуди за овие филтри.', 'Nuk ka oferta për këto filtra.', 'No offers match these filters.'],
  rate: ['Каматна стапка', 'Norma e interesit', 'Interest rate'], svt: ['Вкупен трошок (СВТ)', 'Kosto totale (SVT)', 'Total cost rate (SVT)'],
  svtHelp: ['СВТ ги вклучува каматата и другите трошоци. Споредувај според него, не само според каматата.', 'SVT përfshin interesin dhe shpenzimet tjera. Krahaso sipas tij, jo vetëm sipas interesit.', 'SVT includes interest and other costs. Compare using it, not only the interest rate.'],
  upTo: ['до', 'deri', 'up to'], months: ['месеци', 'muaj', 'months'], mo: ['мес.', 'muaj', 'mo.'],
  maxAmount: ['Најголем износ', 'Shuma maksimale', 'Maximum amount'], minAmount: ['Најмал износ', 'Shuma minimale', 'Minimum amount'],
  secured: ['Обезбеден', 'Me garanci', 'Secured'], fx: ['Валутна клаузула', 'Klauzolë valutore', 'Currency clause'],
  updated: ['Ажурирано', 'Përditësuar', 'Updated'],
  after: ['по', 'pas', 'after'],
  unclear: ['Каматата подоцна се менува. Датумот или новата стапка не се јасни, па вистинскиот трошок може да биде поголем.', 'Interesi ndryshon më vonë. Data ose norma e re nuk është e qartë, prandaj kostoja reale mund të jetë më e lartë.', 'The rate changes later. When, or to what, is not clear, so the real cost may be higher.'],
  bullet: ['Кај овој кредит целиот износ се враќа на крајот. Пресметката со еднакви рати не важи.', 'Te kjo kredi gjithë shuma kthehet në fund. Llogaritja me këste të barabarta nuk vlen.', 'With this loan the whole amount is repaid at the end. The equal-payments estimate does not apply.'],
  amount: ['Износ', 'Shuma', 'Amount'], monthly: ['Месечна рата', 'Kësti mujor', 'Monthly payment'], later: ['подоцна', 'më vonë', 'later'],
  interest: ['Вкупна камата', 'Interesi total', 'Total interest'], 
  years: ['години', 'vjet', 'years'], 
  plan: ['Договорено', 'Sipas kontratës', 'Agreed plan'], 
  estimate: ['Ова е проценка, не понуда од банката.', 'Kjo është vlerësim, jo ofertë e bankës.', 'This is an estimate, not an offer from the bank.'],
  choose: ['Избери понуда', 'Zgjidh ofertën', 'Choose an offer'], change: ['Смени', 'Ndrysho', 'Change'], 
  same: ['Исто чинат', 'Kushtojnë njësoj', 'They cost the same'],
  onlySimilar: ['Се прикажуваат само понуди со иста валута и намена.', 'Shfaqen vetëm oferta me valutë dhe qëllim të njëjtë.', 'Only offers with the same currency and purpose are shown.'],
  earn: ['Заработуваш околу', 'Fiton rreth', 'You earn about'], beforeTax: ['пред данок', 'para tatimit', 'before tax'], sight: ['По видување', 'Pa afat', 'On demand'],
  needsDeposit: ['Потребен е сопствен депозит', 'Kërkohet depozitë personale', 'Needs your own deposit'],
  year: ['година', 'vit', 'year'], 
  about: ['За апликацијата', 'Rreth aplikacionit', 'About the app'], aboutText: ['Апликацијата ти помага да ги споредиш кредитите и депозитите од банките и штедилниците. Податоците доаѓаат од платформата на Народната банка.', 'Aplikacioni të ndihmon t’i krahasosh kreditë dhe depozitat e bankave dhe kursimoreve. Të dhënat vijnë nga platforma e Bankës Popullore.', "The app helps you compare loans and deposits from banks and savings houses. The data comes from the National Bank's platform."],
  important: ['Важни информации', 'Informata të rëndësishme', 'Important information'], info4: ['Банките се одговорни за точноста на податоците.', 'Bankat janë përgjegjëse për saktësinë e të dhënave.', 'The banks are responsible for the accuracy of the data.'],
  thisBank: ['Банката', 'Banka', 'This bank'], otherBank: ['Друга банка', 'Bankë tjetër', 'Another bank'],
  minTerm: ['Најмал рок', 'Afati minimal', 'Minimum period'],
  noMatch: ['Нема понуда што одговара. Пробај помал износ или друг рок.', 'Nuk ka ofertë që përshtatet. Provo shumë më të vogël ose afat tjetër.', 'No offer fits. Try a smaller amount or a different period.'],
  expired: ['Рокот на промоцијата е поминат', 'Promocioni ka skaduar', 'This promotion has ended'], 
  hRate: ['Основната камата што банката ја наплаќа за една година.', 'Interesi bazë që banka e merr për një vit.', 'The basic interest the bank charges for one year.'],
  hFixed: ['Фиксна: останува иста во договорениот период.', 'Fikse: mbetet e njëjtë gjatë periudhës së kontraktuar.', 'Fixed: stays the same during the agreed period.'],
  hVariable: ['Варијабилна: може да расте или да паѓа со текот на времето.', 'Variabile: mund të rritet ose të ulet me kalimin e kohës.', 'Variable: can go up or down over time.'],
  hCombined: ['Комбинирана: прво е фиксна, а потоа може да се менува.', 'E kombinuar: fillimisht fikse, pastaj mund të ndryshojë.', 'Combined: fixed at first, then it can change.'],
  hSecured: ['Банката бара гаранција, на пример хипотека, жирант или депозит.', 'Banka kërkon garanci, për shembull hipotekë, garantues ose depozitë.', 'The bank asks for a guarantee, such as a mortgage, guarantor or deposit.'],
  hFx: ['Долгот е врзан за странска валута, најчесто евро. Ако курсот се смени, се менува и ратата.', 'Borxhi është i lidhur me valutë të huaj, zakonisht euro. Nëse ndryshon kursi, ndryshon edhe kësti.', 'The debt is tied to a foreign currency, usually the euro. If the exchange rate changes, so does your payment.'],
  hTerm: ['Времето за кое треба да го вратиш кредитот.', 'Koha për të cilën duhet ta kthesh kredinë.', 'The time you have to repay the loan.'],
  tooBig: ['Износот е надвор од условите на понудата.', 'Shuma është jashtë kushteve të ofertës.', "The amount is outside this offer's limits."],



  // Smart financial comparison
  feeNotice: ['Вклучени се само внесените дополнителни трошоци.', 'Përfshihen vetëm shpenzimet shtesë të vendosura.', 'Only entered additional fees are included.'],



timeComparison: [
  'Споредба според период',
  'Krahasimi sipas periudhës',
  'Smart time comparison'
],







// Smart risk comparison

riskComparison: [
  'Споредба на ризик',
  'Krahasimi i rrezikut',
  'Risk comparison'
],



























notSpecified: [
  'Не е наведено',
  'Nuk është specifikuar',
  'Not specified'
],






month: ['месец', 'muaj', 'month'],


  } as const;



export type Key = keyof typeof S;
const I = { mk: 0, sq: 1, en: 2 } as const;




// Values that come from the API in Macedonian
const API: Record<string, [string, string]> = {
  'Потрошувачки-ненаменски': ['Konsumuese', 'Personal'], 'Потрошувачки-наменски': ['Me qëllim të caktuar', 'For a set purpose'],
  'Потрошувачки-пензионери': ['Për pensionistë', 'For pensioners'], Станбени: ['Banesore', 'Housing'],
  Фиксна: ['Fikse', 'Fixed'], Варијабилна: ['Variabile', 'Variable'], Комбинирана: ['E kombinuar', 'Combined'],
};
const MK: Record<string, string> = { 'Потрошувачки-ненаменски': 'Потрошувачки', 'Потрошувачки-наменски': 'Наменски', 'Потрошувачки-пензионери': 'За пензионери' };

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string; v: (s: string) => string }>(null as any);
export const useI18n = () => useContext(Ctx);
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>('mk');
  useEffect(() => { AsyncStorage.getItem('lang').then((l) => l && set(l as Lang)).catch(() => {}); }, []);
  const setLang = (l: Lang) => { set(l); AsyncStorage.setItem('lang', l).catch(() => {}); };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => S[k][I[lang]], v: (s) => (lang === 'mk' ? MK[s] : API[s]?.[I[lang] - 1]) ?? s }}>{children}</Ctx.Provider>;
}
