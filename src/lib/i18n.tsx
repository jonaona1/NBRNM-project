import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type Lang = 'mk' | 'sq' | 'en';
// [Macedonian, Albanian, English]. Words in {curly} brackets are filled in by the screen.
const S = {
  // Tabs and common words
  home: ['Почетна', 'Ballina', 'Home'], tabSearch: ['Пребарај', 'Kërko', 'Search'], tabEarly: ['Предвремено враќање', 'Kthim i hershëm', 'Early repayment'],
  tabTime: ['Низ времето', 'Me kohë', 'Over time'], tabHelp: ['Помош', 'Ndihmë', 'Help'],
  loans: ['Кредити', 'Kredi', 'Loans'], deposits: ['Депозити', 'Depozita', 'Deposits'], offers: ['понуди', 'oferta', 'offers'],
  learnMore: ['Дознај повеќе', 'Mëso më shumë', 'Learn more'], change: ['Смени', 'Ndrysho', 'Change'], details: ['Детали', 'Detajet', 'Details'],
  all: ['Сите', 'Të gjitha', 'All'], yes: ['Да', 'Po', 'Yes'], no: ['Не', 'Jo', 'No'],
  mo: ['мес.', 'muaj', 'mo.'], months: ['месеци', 'muaj', 'months'], month: ['месец', 'muaj', 'month'], years: ['години', 'vjet', 'years'], year: ['година', 'vit', 'year'], yr: ['год.', 'vj.', 'yr'],
  upTo: ['до', 'deri', 'up to'], from: ['од', 'nga', 'from'],
  estimate: ['Ова е проценка, не понуда од банката.', 'Kjo është vlerësim, jo ofertë e bankës.', 'This is an estimate, not an offer from the bank.'],
  loading: ['Се вчитува…', 'Duke u ngarkuar…', 'Loading…'],
  language: ['Јазик', 'Gjuha', 'Language'],

  // Home
  heroTitle: ['Споредба на кредити и депозити', 'Krahasimi i kredive dhe depozitave', 'Compare loans and deposits'],
  heroText: ['Каматите и условите на сите банки и штедилници, на едно место.', 'Interesat dhe kushtet e të gjitha bankave dhe kursimoreve, në një vend.', 'Rates and terms from every bank and savings house, in one place.'],
  dataFrom: ['Податоци од', 'Të dhëna nga', 'Data from'],
  saved: ['Нема врска, зачувани податоци', 'Pa lidhje, të dhëna të ruajtura', 'No connection, saved data'],
  whatDo: ['Што можете да направите', 'Çfarë mund të bëni', 'What you can do'],
  searchBody: [
    'Ги прикажува сите кредити и депозити од банките, исто како на sporedi.nbrm.mk. Изберете тип, валута и рок, и добивате листа подредена по вкупниот трошок (СВТ). Отворете понуда за сите услови и линк до банката.',
    'Shfaq të gjitha kreditë dhe depozitat e bankave, njësoj si në sporedi.nbrm.mk. Zgjidhni llojin, valutën dhe afatin, dhe merrni një listë të renditur sipas kostos totale (SVT). Hapni një ofertë për të gjitha kushtet dhe lidhjen te banka.',
    'Shows every loan and deposit from the banks, just like sporedi.nbrm.mk. Choose the type, currency and length, and get a list sorted by total cost (SVT). Open an offer to see all its terms and a link to the bank.',
  ],
  earlyBody: [
    'Ако планирате кредитот да го вратите пред рокот, видете колку камата заштедувате и колку е надоместот. Изберете кредит од листата или внесете свои податоци.',
    'Nëse planifikoni ta ktheni kredinë para afatit, shihni sa interes kurseni dhe sa është tarifa. Zgjidhni një kredi nga lista ose shkruani të dhënat tuaja.',
    'If you plan to repay your loan before the end, see how much interest you save and how big the fee is. Pick a loan from the list or enter your own numbers.',
  ],
  timeBody: [
    'Една банка може да е поевтина на краток рок, а друга на долг. Изберете тип на кредит, износ и две банки, и видете која е поевтина за 5, 10, 15 и 20 години.',
    'Një bankë mund të jetë më e lirë në afat të shkurtër dhe një tjetër në afat të gjatë. Zgjidhni llojin e kredisë, shumën dhe dy banka, dhe shihni cila është më e lirë për 5, 10, 15 dhe 20 vjet.',
    'One bank can be cheaper for a short loan and another for a long one. Choose a loan type, an amount and two banks, and see which one is cheaper over 5, 10, 15 and 20 years.',
  ],
  goSearch: ['Пребарај понуди', 'Kërko oferta', 'Search offers'], goEarly: ['Пресметај заштеда', 'Llogarit kursimin', 'Work out the saving'], goTime: ['Спореди две банки', 'Krahaso dy banka', 'Compare two banks'],
  aboutPlatform: ['За апликацијата', 'Rreth aplikacionit', 'About the app'],
  whatQ: ['Што е оваа апликација?', 'Çfarë është ky aplikacion?', 'What is this app?'],
  whatA: ['Апликација за граѓаните што ги споредува кредитите и депозитите на банките и штедилниците, со податоци од платформата sporedi.nbrm.mk на Народната банка.', 'Aplikacion për qytetarët që krahason kreditë dhe depozitat e bankave dhe kursimoreve, me të dhëna nga platforma sporedi.nbrm.mk e Bankës Popullore.', "An app for citizens that compares loans and deposits from banks and savings houses, with data from the National Bank's sporedi.nbrm.mk platform."],
  purposeQ: ['Која е целта?', 'Cili është qëllimi?', 'What is the purpose?'],
  purposeA: ['Поголема транспарентност, полесна споредба на производите, заштита на клиентите и финансиска едукација.', 'Më shumë transparencë, krahasim më i lehtë i produkteve, mbrojtje e klientëve dhe edukim financiar.', 'More transparency, easier comparison of products, protection of customers and financial education.'],
  howQ: ['Како функционира?', 'Si funksionon?', 'How does it work?'],
  howA: ['Банките ги објавуваат своите понуди, а апликацијата ги чита секогаш кога ја отворате. Пребарајте ги понудите, потоа пресметајте предвремено враќање или споредете две банки низ времето.', 'Bankat publikojnë ofertat e tyre dhe aplikacioni i lexon sa herë që e hapni. Kërkoni ofertat, pastaj llogaritni kthimin e hershëm ose krahasoni dy banka me kohë.', 'The banks publish their offers and the app reads them every time you open it. Search the offers, then work out an early repayment or compare two banks over time.'],
  whoQ: ['Кој ги обезбедува податоците?', 'Kush i siguron të dhënat?', 'Who provides the data?'],
  whoA: ['Банките и штедилниците, преку платформата на Народната банка. Тие се одговорни за точноста и редовното ажурирање.', 'Bankat dhe kursimoret, përmes platformës së Bankës Popullore. Ato përgjigjen për saktësinë dhe përditësimin e rregullt.', "The banks and savings houses, through the National Bank's platform. They are responsible for its accuracy and regular updates."],
  needHelp: ['Ви треба помош?', 'Keni nevojë për ndihmë?', 'Need help?'],
  needHelpText: ['Објаснувања на поимите и како се користи апликацијата.', 'Shpjegime të termave dhe si përdoret aplikacioni.', 'Explanations of the terms and how to use the app.'],
  openHelp: ['Отвори помош', 'Hap ndihmën', 'Open help'],
  footerSource: ['Податоците ги обезбедуваат банките и штедилниците преку sporedi.nbrm.mk.', 'Të dhënat i sigurojnë bankat dhe kursimoret përmes sporedi.nbrm.mk.', 'The data is provided by the banks and savings houses through sporedi.nbrm.mk.'],
  footerEstimate: ['Проценките во апликацијата не се понуда од банка.', 'Vlerësimet në aplikacion nuk janë ofertë e bankës.', 'The estimates in the app are not an offer from a bank.'],
  important: ['Важни информации', 'Informata të rëndësishme', 'Important information'],
  imp1: ['Финансиските институции нудат и други производи и услуги коишто не се прикажани на оваа платформа. Тие можат да се најдат на официјалните интернет-страници на секоја банка и штедилница.', 'Institucionet financiare ofrojnë edhe produkte dhe shërbime të tjera që nuk shfaqen në këtë platformë. Ato mund të gjenden në faqet zyrtare të internetit të çdo banke dhe kursimoreje.', 'Financial institutions also offer other products and services that are not shown on this platform. They can be found on the official website of each bank and savings house.'],
  imp2: ['Податоците за производите во оваа платформа не ја прикажуваат задолжително промотивната понуда. За подетални информации околу промотивните понуди се препорачува да се обратите до соодветните банки и штедилници.', 'Të dhënat për produktet në këtë platformë nuk e tregojnë domosdoshmërisht ofertën promocionale. Për më shumë informacion rreth ofertave promocionale, rekomandohet të drejtoheni te bankat dhe kursimoret përkatëse.', 'The product data on this platform does not necessarily show the promotional offer. For more details on promotional offers, please contact the relevant banks and savings houses.'],
  imp3: ['Производите прикажани во платформата може да имаат различни имиња во споредба со тарифниците објавени на интернет-страниците на финансиските институции. Сепак, нивните карактеристики се исти.', 'Produktet e shfaqura në platformë mund të kenë emra të ndryshëm krahasuar me tarifat e publikuara në faqet e institucioneve financiare. Megjithatë, karakteristikat e tyre janë të njëjta.', "Products shown on the platform may have different names compared with the price lists published on the financial institutions' websites. Their characteristics are, however, the same."],
  impLoan: ['Податоците за кредитите се од финансиските институции, кои што се одговорни за нивната точност, веродостојност и за редовното ажурирање.', 'Të dhënat për kreditë vijnë nga institucionet financiare, të cilat përgjigjen për saktësinë, besueshmërinë dhe përditësimin e rregullt të tyre.', 'The loan data comes from the financial institutions, which are responsible for its accuracy, reliability and regular updating.'],
  impDeposit: ['Податоците за депозитите се од финансиските институции, кои што се одговорни за нивната точност, веродостојност и за редовното ажурирање.', 'Të dhënat për depozitat vijnë nga institucionet financiare, të cilat përgjigjen për saktësinë, besueshmërinë dhe përditësimin e rregullt të tyre.', 'The deposit data comes from the financial institutions, which are responsible for its accuracy, reliability and regular updating.'],

  // Search
  searchSub: ['Кредити и депозити од сите банки', 'Kredi dhe depozita nga të gjitha bankat', 'Loans and deposits from every bank'],
  searchOptions: ['Изберете опции за пребарување', 'Zgjidhni opsionet e kërkimit', 'Choose what you are looking for'],
  type: ['Тип на кредит', 'Lloji i kredisë', 'Loan type'], rateType: ['Тип на каматна стапка', 'Lloji i normës së interesit', 'Interest rate type'],
  currency: ['Валута', 'Valuta', 'Currency'], minTerm: ['Најмал рок', 'Afati minimal', 'Minimum period'], period: ['Рок', 'Afati', 'Period'],
  salary: ['Примања во', 'Të ardhurat në', 'Income paid into'], secured: ['Обезбеден', 'Me garanci', 'Secured'], bank: ['Банка', 'Banka', 'Bank'],
  clear: ['Исчисти', 'Pastro', 'Clear'], editFilters: ['Измени филтри', 'Ndrysho filtrat', 'Edit filters'],
  sortBy: ['Подреди по', 'Rendit sipas', 'Sort by'], lowFirst: ['Најниско прво', 'Më e ulëta e para', 'Lowest first'], highFirst: ['Највисоко прво', 'Më e larta e para', 'Highest first'],
  none: ['Нема понуди за овие услови', 'Nuk ka oferta për këto kushte', 'No offers for these conditions'],
  noneText: ['Вратете некој филтер на „Сите“ и пробајте пак.', 'Kthejeni një filtër në "Të gjitha" dhe provoni përsëri.', 'Set a filter back to "All" and try again.'],
  svtShort: ['СВТ', 'SVT', 'SVT'], sortCost: ['Стапка на вкупни трошоци (СВТ)', 'Norma e kostos totale (SVT)', 'Total cost rate (SVT)'], sortRate: ['Номинална каматна стапка', 'Norma nominale e interesit', 'Nominal interest rate'],
  maxAmount: ['Најголем износ', 'Shuma maksimale', 'Maximum amount'], maxTerm: ['Максимален рок', 'Afati maksimal', 'Maximum period'], minAmount: ['Минимален износ', 'Shuma minimale', 'Minimum amount'],
  institution: ['Финансиска институција', 'Institucioni financiar', 'Financial institution'], fx: ['Валутна клаузула', 'Klauzolë valutore', 'Currency clause'],
  sortUpdated: ['Ажурирано на', 'Përditësuar më', 'Updated on'], updated: ['Ажурирано', 'Përditësuar', 'Updated'],
  thisBank: ['Банката', 'Banka', 'This bank'], otherBank: ['Друга банка', 'Bankë tjetër', 'Another bank'], sight: ['По видување', 'Pa afat', 'On demand'],
  hFixedOne: ['Каматата не се менува до крајот.', 'Interesi nuk ndryshon deri në fund.', 'The rate does not change until the end.'],
  hVariableOne: ['Каматата може да расте или да паѓа.', 'Interesi mund të rritet ose të ulet.', 'The rate can go up or down.'],
  hCombinedOne: ['Прво фиксна, потоа може да се менува.', 'Fillimisht fiks, pastaj mund të ndryshojë.', 'Fixed at first, then it can change.'],
  hSecYes: ['Со хипотека, жирант или депозит. Често пониска камата.', 'Me hipotekë, garantues ose depozitë. Shpesh interes më i ulët.', 'With a mortgage, guarantor or deposit. Often a lower rate.'],
  hSecNo: ['Без гаранција.', 'Pa garanci.', 'No guarantee needed.'],
  hSalThis: ['Платата ви доаѓа во банката што ја дава понудата.', 'Paga ju vjen në bankën që e jep ofertën.', 'Your salary is paid into the bank making the offer.'],
  hSalOther: ['Платата ви доаѓа во друга банка.', 'Paga ju vjen në një bankë tjetër.', 'Your salary is paid into another bank.'],
  risesT: ['{rate} → {later} по {n} год.', '{rate} → {later} pas {n} vj.', '{rate} → {later} after {n} yr'],

  // Choosing offers to compare
  back: ['Назад', 'Kthehu', 'Back'],
  whatFor: ['За што ви треба?', 'Për çfarë ju duhet?', 'What is it for?'], howLong: ['На колку години?', 'Për sa vjet?', 'For how long?'], howLongSave: ['На колку време?', 'Për sa kohë?', 'For how long?'],
  fHome: ['Стан или куќа', 'Banesë ose shtëpi', 'A home'], fPersonal: ['Лични потреби', 'Nevoja personale', 'Personal needs'], fPurpose: ['Автомобил, енергија', 'Veturë, energji', 'Car, energy'], fPension: ['За пензионери', 'Për pensionistë', 'Pensioners'],
  fAny: ['Не знам, прикажи ги сите', 'Nuk e di, shfaqi të gjitha', 'Not sure, show all types'], allLoans: ['Сите кредити', 'Të gjitha kreditë', 'All loans'], anyTime: ['Сеедно', 'S’ka rëndësi', 'Any period'], exactPeriod: ['Точен рок', 'Afati i saktë', 'Exact period'],
  showT: ['Прикажи {n} понуди', 'Shfaq {n} oferta', 'Show {n} offers'], showOne: ['Прикажи 1 понуда', 'Shfaq 1 ofertë', 'Show 1 offer'],
  noFit: ['Ниедна понуда не одговара на вашиот избор. Пробајте:', 'Asnjë ofertë nuk i përshtatet zgjedhjes suaj. Provoni:', 'No offer fits your choices. Try:'],
  noFilters: ['Исклучи ги другите филтри', 'Hiq filtrat e tjerë', 'Turn off the other filters'], startOver: ['Врати на почеток', 'Fillo nga e para', 'Start over'], badYears: ['Внесете барем 1 година.', 'Shkruani të paktën 1 vit.', 'Enter at least 1 year.'],
  needLoan: ['Колку ви треба?', 'Sa ju duhen?', 'How much do you need?'], needSave: ['Колку сакате да штедите?', 'Sa doni të kurseni?', 'How much do you want to save?'],
  select: ['Избери', 'Zgjidh', 'Select'], selected: ['Избрана', 'E zgjedhur', 'Selected'], remove: ['Отстрани', 'Hiq', 'Remove'],
  myList: ['Мој избор', 'Zgjedhja ime', 'My list'], listHint: ['Изберете понуди за да ги споредите.', 'Zgjidhni oferta për t’i krahasuar.', 'Select offers to compare them.'],
  listText: ['Се предомисливте? Отстранете понуда.', 'Ndryshuat mendje? Hiqni një ofertë.', 'Changed your mind? Remove an offer.'],
  listEmpty: ['Немате избрано понуди.', 'Nuk keni zgjedhur oferta.', 'You have not selected any offers.'],
  addMore: ['Додај уште понуди', 'Shto oferta të tjera', 'Add more offers'],
  compare: ['Спореди', 'Krahaso', 'Compare'], compareN: ['Спореди {n} понуди', 'Krahaso {n} oferta', 'Compare {n} offers'],
  atLeast2: ['Изберете најмалку 2 понуди за споредба.', 'Zgjidhni të paktën 2 oferta për krahasim.', 'Select at least 2 offers to compare.'],
  max6T: ['Може да изберете најмногу {n}. Прво отстранете една.', 'Mund të zgjidhni më së shumti {n}. Hiqni një më parë.', 'You can select up to {n}. Remove one first.'],
  sameLoan: ['Може да се споредуваат само кредити од ист тип и иста валута.', 'Mund të krahasohen vetëm kredi të të njëjtit lloj dhe valutë.', 'You can only compare loans of the same type and currency.'],
  sameDeposit: ['Може да се споредуваат само депозити со иста валута и ист рок.', 'Mund të krahasohen vetëm depozita me të njëjtën valutë dhe afat.', 'You can only compare deposits with the same currency and period.'],
  hiddenT: ['Понуди што не одговараат на износот: {n}. Не се прикажани.', 'Oferta që nuk i përshtaten shumës: {n}. Nuk shfaqen.', 'Offers that do not fit the amount: {n}. They are not shown.'],
  removedT: ['Отстрането од вашиот избор, бидејќи не одговара на износот или рокот: {n}.', 'U hoq nga zgjedhja juaj, sepse nuk i përshtatet shumës ose afatit: {n}.', 'Removed from your list because it does not fit the amount or the period: {n}.'],
  newListQ: ['Да започнеме нов избор?', 'Të fillojmë një zgjedhje të re?', 'Start a new list?'],
  newListText: ['Веќе избравте понуди од друг вид. Тие не може да се споредат со новите.', 'Keni zgjedhur tashmë oferta të një lloji tjetër. Ato nuk mund të krahasohen me të rejat.', 'You already selected offers of a different kind. They cannot be compared with the new ones.'],
  startNew: ['Започни нов избор', 'Fillo zgjedhje të re', 'Start a new list'], keepList: ['Задржи го изборот', 'Mbaje zgjedhjen', 'Keep my list'],
  compareSoon: ['Споредбата е следниот чекор и наскоро ќе биде тука.', 'Krahasimi është hapi tjetër dhe së shpejti do të jetë këtu.', 'The comparison is the next step and will be here soon.'],

  // Offer detail
  nominal: ['Номинална камата', 'Interesi nominal', 'Nominal rate'],
  rate: ['Каматна стапка', 'Norma e interesit', 'Interest rate'], conditions: ['Услови', 'Kushtet', 'Terms'],
  moreInfo: ['Дополнителни информации од банката', 'Informacione shtesë nga banka', 'More information from the bank'],
  originalText: ['Оригинален текст од банката', 'Teksti origjinal i bankës (në maqedonisht)', 'Original text from the bank (in Macedonian)'],
  simulateEarly: ['Симулирај предвремено враќање', 'Simulo kthimin e hershëm', 'Simulate early repayment'],
  compareTime: ['Спореди низ времето', 'Krahaso me kohë', 'Compare over time'],
  visit: ['Посети ја страната', 'Vizito faqen', 'Visit the page'], bankSite: ['Веб-страница на банката', 'Faqja e bankës', "Bank's website"],
  afterYears: ['По {n} години', 'Pas {n} vjetësh', 'After {n} years'],
  needsDeposit: ['Каматата важи само ако оставите сопствен депозит во банката.', 'Interesi vlen vetëm nëse lini depozitë personale në bankë.', 'This rate only applies if you leave your own deposit in the bank.'],
  unclear: ['Каматата подоцна се менува, но банката не објавува кога или колку. Вистинскиот трошок може да биде поголем.', 'Interesi ndryshon më vonë, por banka nuk publikon kur ose sa. Kostoja reale mund të jetë më e lartë.', 'The rate changes later, but the bank does not publish when or by how much. The real cost may be higher.'],
  bullet: ['Кај овој кредит целиот износ се враќа на крајот, па симулациите не важат.', 'Te kjo kredi gjithë shuma kthehet në fund, prandaj simulimet nuk vlejnë.', 'With this loan the whole amount is repaid at the end, so the simulations do not apply.'],
  expired: ['Рокот на оваа промоција е поминат.', 'Afati i këtij promocioni ka kaluar.', 'This promotion has ended.'],
  earn: ['Заработувате околу', 'Fitoni rreth', 'You earn about'], beforeTax: ['пред данок', 'para tatimit', 'before tax'],
  amount: ['Износ', 'Shuma', 'Amount'], belowMin: ['Износот е под минималниот за оваа понуда.', 'Shuma është nën minimumin për këtë ofertë.', 'The amount is below the minimum for this offer.'],
  hRate: ['Основната камата што банката ја наплаќа за една година, без надоместоци.', 'Interesi bazë që banka merr për një vit, pa tarifa.', 'The basic yearly interest the bank charges, without fees.'],
  hRateType: ['Дали каматата останува иста или се менува со текот на времето.', 'Nëse interesi mbetet i njëjtë apo ndryshon me kohë.', 'Whether the rate stays the same or changes over time.'],
  hSecured: ['Банката бара гаранција, на пример хипотека, жирант или депозит.', 'Banka kërkon garanci, për shembull hipotekë, garantues ose depozitë.', 'The bank asks for a guarantee, such as a mortgage, guarantor or deposit.'],
  hSalary: ['Дали понудата важи само ако платата ви доаѓа во оваа банка.', 'Nëse oferta vlen vetëm kur paga ju vjen në këtë bankë.', 'Whether the offer only applies if your salary is paid into this bank.'],
  hFx: ['Долгот е врзан за евро. Ако курсот се смени, се менува и ратата.', 'Borxhi është i lidhur me euron. Nëse ndryshon kursi, ndryshon edhe kësti.', 'The debt is tied to the euro. If the exchange rate changes, so does your payment.'],
  hCur: ['Валутата во која го земате и враќате кредитот.', 'Valuta në të cilën e merrni dhe e ktheni kredinë.', 'The currency you borrow and repay in.'],
  hMin: ['Најмалата сума за да ја добиете оваа камата.', 'Shuma më e vogël për të marrë këtë interes.', 'The smallest sum to get this rate.'],

  // Early repayment
  earlySub: ['Колку заштедувате ако го вратите кредитот порано?', 'Sa kurseni nëse e ktheni kredinë më herët?', 'How much do you save if you repay the loan early?'],
  yourLoan: ['Вашиот кредит', 'Kredia juaj', 'Your loan'], fromList: ['Избери од листата', 'Zgjidh nga lista', 'Pick from the list'], ownData: ['Внеси свои податоци', 'Shkruaj të dhënat e mia', 'Enter my own'],
  chooseLoan: ['Изберете кредит', 'Zgjidhni kredinë', 'Choose a loan'], ratePct: ['Каматна стапка (%)', 'Norma e interesit (%)', 'Interest rate (%)'],
  periodYears: ['Рок (години)', 'Afati (vjet)', 'Length (years)'],
  rateNote: ['Каматата е {rate} првите {n} години, потоа {later}.', 'Interesi është {rate} për {n} vitet e para, pastaj {later}.', 'The rate is {rate} for the first {n} years, then {later}.'],
  whenRepay: ['Кога го враќате', 'Kur e ktheni', 'When you repay'],
  feeTitle: ['Надомест за предвремено враќање', 'Tarifa e kthimit të hershëm', 'Early repayment fee'],
  feeText: ['Некои банки наплаќаат надомест кога кредитот се враќа порано. Проверете во договорот.', 'Disa banka marrin tarifë kur kredia kthehet më herët. Kontrolloni kontratën.', 'Some banks charge a fee when a loan is repaid early. Check your contract.'],
  feePct: ['% од долгот', '% e borxhit', '% of the debt'], feeFixed: ['Фиксен износ', 'Shumë fikse', 'Fixed amount'], feeValue: ['Надомест', 'Tarifa', 'Fee'],
  youSave: ['Заштедувате', 'Kurseni', 'You save'], netLoss: ['Надоместот е поголем од заштедата', 'Tarifa është më e madhe se kursimi', 'The fee is bigger than the saving'],
 
 
  interestSaved: ['Заштедена камата', 'Interesi i kursyer', 'Interest saved'], feeShort: ['Надомест', 'Tarifa', 'Fee'], totalPaid: ['Вкупно платено', 'Gjithsej e paguar', 'Total paid'],
  paidUntil: ['Платени рати до тогаш', 'Këste të paguara deri atëherë', 'Instalments paid until then'],
  leftToPay: ['Преостанат долг', 'Borxhi i mbetur', 'Debt left'], totalPlanned: ['Вкупно според договорот', 'Gjithsej sipas kontratës', 'Total under the contract'],
  monthsLeft: ['Месеци што не ги плаќате', 'Muaj që nuk i paguani', 'Months you no longer pay'],
  monthly: ['Месечна рата', 'Kësti mujor', 'Monthly payment'], interest: ['Вкупна камата', 'Interesi total', 'Total interest'],
  badAmount: ['Внесете износ поголем од 0.', 'Shkruani një shumë më të madhe se 0.', 'Enter an amount greater than 0.'],
  badRate: ['Внесете важечка каматна стапка.', 'Shkruani një normë interesi të vlefshme.', 'Enter a valid interest rate.'],
  oneYear: ['За рок од 1 година нема што да се враќа порано.', 'Për afat 1 vjeçar nuk ka çfarë të kthehet më herët.', 'With a 1-year loan there is nothing to repay early.'],

  ifAfterT: ['Ако го вратите по {n}', 'Nëse e ktheni pas {n}', 'If you repay after {n}'],
  barChartTitle: ['Колку заштедувате според годината на враќање', 'Sa kurseni sipas vitit të kthimit', 'What you save, by the year you repay'],
  searchBank: ['Пребарај банка', 'Kërko bankën', 'Search for a bank'],
  sumMainT: ['Ако го вратите кредитот по {n}, ќе платите {early} наместо {full}.', 'Nëse e ktheni kredinë pas {n}, do të paguani {early} në vend të {full}.', 'If you repay the loan after {n}, you will pay {early} instead of {full}.'],
  sumFeeT: ['По надоместот од {fee}, заштедувате околу {save}', 'Pas tarifës prej {fee}, kurseni rreth {save}', 'After the {fee} fee, you save about {save}'],
  sumNoFeeT: ['Заштедувате околу {save}', 'Kurseni rreth {save}', 'You save about {save}'],
  sumMonthsT: [', тоа се околу {m} месечни рати', ', që janë rreth {m} këste mujore', ', which is about {m} monthly payments'],
  sumOneMonth: [', тоа е околу една месечна рата', ', që është rreth një këst mujor', ', which is about one monthly payment'],
  sumLossT: ['Надоместот од {fee} е поголем од заштедената камата, па губите околу {loss}. Ова враќање не се исплати.', 'Tarifa prej {fee} është më e madhe se interesi i kursyer, prandaj humbni rreth {loss}. Ky kthim nuk ia vlen.', 'The {fee} fee is bigger than the interest you save, so you lose about {loss}. Repaying early does not pay off here.'],

  // Over time
  timeSub: ['Која банка е поевтина на подолг рок?', 'Cila bankë është më e lirë në afat të gjatë?', 'Which bank is cheaper in the long run?'],
  whatYouWant: ['Што барате', 'Çfarë kërkoni', 'What you need'],
  twoBanks: ['Две банки', 'Dy banka', 'Two banks'], pickBank: ['Изберете банка', 'Zgjidhni bankën', 'Choose a bank'],
  otherOffers: ['Други понуди од оваа банка', 'Oferta të tjera të kësaj banke', 'Other offers from this bank'],
  bestNote: ['Се зема најевтината понуда (најниска СВТ) за овој тип и валута.', 'Merret oferta më e lirë (SVT më e ulët) për këtë lloj dhe valutë.', 'The cheapest offer (lowest SVT) for this type and currency is used.'],
  switchT: ['До {time} е поевтина {A}, потоа {B}.', 'Deri në {time} më e lirë është {A}, pastaj {B}.', 'Up to {time}, {A} is cheaper, then {B}.'],
  alwaysT: ['{A} е поевтина за секој рок.', '{A} është më e lirë për çdo afat.', '{A} is cheaper for every length.'],
  same: ['Двете банки чинат исто.', 'Të dyja bankat kushtojnë njësoj.', 'Both banks cost the same.'],
  diffT: ['За {time} разликата е {money}.', 'Për {time} diferenca është {money}.', 'Over {time} the difference is {money}.'],
  unknownT: ['По {time} {bank} не ја објавува каматата. Споредбата после тоа е непрецизна.', 'Pas {time} {bank} nuk e publikon interesin. Krahasimi pas kësaj nuk është i saktë.', "After {time} {bank} doesn't publish its rate. The comparison after that is not precise."],
  cantT: ['{bank} не објавува колкава ќе биде каматата подоцна, па не може да се спореди на подолг рок.', '{bank} nuk publikon sa do të jetë interesi më vonë, prandaj nuk mund të krahasohet në afat të gjatë.', "{bank} doesn't publish what its rate will be later, so a long-term comparison isn't possible."],
  totalByTerm: ['Вкупно платено по рок', 'Gjithsej e paguar sipas afatit', 'Total paid by length'],
  term: ['Рок', 'Afati', 'Length'], cheaper: ['Поевтина', 'Më e lirë', 'Cheaper'], switchesHere: ['Тука се менува', 'Këtu ndryshon', 'Changes here'],
  riskDetails: ['Детали за ризикот', 'Detajet e rrezikut', 'Risk details'], moreRisk: ['Повеќе детали', 'Më shumë detaje', 'More details'],
  fixedFor: ['Фиксна камата', 'Interes fiks', 'Fixed rate for'], rateAfter: ['Камата потоа', 'Interesi më pas', 'Rate after that'],
  payChange: ['Промена на ратата', 'Ndryshimi i këstit', 'Monthly payment change'], notSpecified: ['Не е наведено', 'Nuk është specifikuar', 'Not specified'],
  exposed: ['Месеци со променлива камата', 'Muaj me interes të ndryshueshëm', 'Months at a changing rate'],
  estTotal: ['Проценет вкупен износ', 'Shuma totale e vlerësuar', 'Estimated total'],
  noMatch: ['Нема понуда што одговара. Пробајте помал износ или друга валута.', 'Nuk ka ofertë që përshtatet. Provoni shumë më të vogël ose valutë tjetër.', 'No offer fits. Try a smaller amount or another currency.'],
  tooBig: ['Износот е поголем од најголемиот износ на една од понудите.', 'Shuma është më e madhe se maksimumi i njërës prej ofertave.', 'The amount is larger than the maximum of one of the offers.'],
  fixedWord: ['фиксна', 'fiks', 'fixed'],

  hHousing: ['За купување, градење или реновирање стан или куќа. Долг рок, често до 30 години.', 'Për blerje, ndërtim ose rinovim banese ose shtëpie. Afat i gjatë, shpesh deri në 30 vjet.', 'To buy, build or renovate a flat or house. Long term, often up to 30 years.'],
  hPersonal: ['Пари за што сакате, без да докажувате за што ги трошите.', 'Para për çfarë të doni, pa vërtetuar për çfarë i shpenzoni.', 'Money for anything you like, without proving what you spend it on.'],
  hPurpose: ['За одредена намена, на пример автомобил или енергетска ефикасност.', 'Për një qëllim të caktuar, për shembull veturë ose efiçiencë energjetike.', 'For a set purpose, for example a car or energy efficiency.'],
  hPension: ['За пензионери. Ратата обично се плаќа од пензијата.', 'Për pensionistë. Kësti zakonisht paguhet nga pensioni.', 'For pensioners. The payment usually comes out of the pension.'],
  reasonType: ['Нема {type} во {cur}', 'Nuk ka {type} në {cur}', 'No {type} in {cur}'],
  reasonRate: ['Не објавува колкава ќе биде каматата подоцна', 'Nuk publikon sa do të jetë interesi më vonë', "Doesn't publish what the rate will be later"],
  pHousing: ['станбени кредити', 'kredi banesore', 'housing loans'], pPersonal: ['потрошувачки кредити', 'kredi konsumuese', 'personal loans'],
  pPurpose: ['наменски кредити', 'kredi me qëllim', 'purpose loans'], pPension: ['кредити за пензионери', 'kredi për pensionistë', 'pensioner loans'],
  reasonDeposit: ['Само со сопствен депозит', 'Vetëm me depozitë personale', 'Only with your own deposit'],
  reasonMax: ['Најголем износ {max}', 'Shuma maksimale {max}', 'Maximum amount {max}'],
  reasonTerm: ['Најдолг рок {n} години', 'Afati më i gjatë {n} vjet', 'Longest term {n} years'],
  fewT: ['Само {n} банки нудат ваков кредит во {cur}.', 'Vetëm {n} banka ofrojnë kredi të tillë në {cur}.', 'Only {n} banks offer this loan in {cur}.'],
  fewOneT: ['Само една банка нуди ваков кредит во {cur}, па нема со што да се спореди.', 'Vetëm një bankë ofron kredi të tillë në {cur}, prandaj nuk ka me çfarë të krahasohet.', 'Only one bank offers this loan in {cur}, so there is nothing to compare it with.'],
  tryT: ['Пробајте {cur} за повеќе понуди.', 'Provoni {cur} për më shumë oferta.', 'Try {cur} for more offers.'],
  noBank: ['Ниедна банка не нуди ваков кредит за овој износ.', 'Asnjë bankë nuk ofron kredi të tillë për këtë shumë.', 'No bank offers this loan for this amount.'],
  highestT: ['Најголемиот износ што се нуди е {max}.', 'Shuma më e madhe që ofrohet është {max}.', 'The highest amount on offer is {max}.'],
  useMax: ['Користи {max}', 'Përdor {max}', 'Use {max}'],
  moreFilters: ['Повеќе филтри', 'Më shumë filtra', 'More filters'], groupLoan: ['Кредит', 'Kredia', 'Loan'], groupTerms: ['Услови', 'Kushtet', 'Conditions'], groupDeposit: ['Депозит', 'Depozita', 'Deposit'],

  feeEstT: ['Тарифи проценети од СВТ: ~{fee}', 'Tarifa të vlerësuara nga SVT: ~{fee}', 'Fees estimated from SVT: ~{fee}'],
  feesIncluded: ['Вклучени се проценети тарифи од СВТ. Проверете ги кај банката.', 'Përfshihen tarifat e vlerësuara nga SVT. Kontrollojini te banka.', 'Fees estimated from SVT are included. Check them with the bank.'],

  // Help
  helpSub: ['Поими и упатство', 'Termat dhe udhëzimi', 'Terms and how-to'],
  helpTerms: ['Поими', 'Termat', 'Terms'], helpHow: ['Како се користи', 'Si përdoret', 'How to use'], example: ['Пример', 'Shembull', 'Example'],
} as const;

export type Key = keyof typeof S;
const I = { mk: 0, sq: 1, en: 2 } as const;

// Values that come from the API in Macedonian
const API: Record<string, [string, string]> = {
  'Потрошувачки-ненаменски': ['Konsumuese', 'Personal'], 'Потрошувачки-наменски': ['Me qëllim të caktuar', 'For a set purpose'],
  'Потрошувачки-пензионери': ['Për pensionistë', 'For pensioners'], Станбени: ['Banesore', 'Housing'],
  Фиксна: ['Fikse', 'Fixed'], Варијабилна: ['E ndryshueshme', 'Variable'], Комбинирана: ['E kombinuar', 'Combined'],
  Банката: ['Banka', 'This bank'], 'Друга банка': ['Bankë tjetër', 'Another bank'],
};
const MK: Record<string, string> = { 'Потрошувачки-ненаменски': 'Потрошувачки', 'Потрошувачки-наменски': 'Наменски', 'Потрошувачки-пензионери': 'За пензионери' };

type Store = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string; f: (k: Key, vars: Record<string, string | number>) => string; v: (s: string) => string };
const Ctx = createContext<Store>(null as any);
export const useI18n = () => useContext(Ctx);
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>('mk');
  useEffect(() => { AsyncStorage.getItem('lang').then((l) => l && set(l as Lang)).catch(() => {}); }, []);
  const setLang = (l: Lang) => { set(l); AsyncStorage.setItem('lang', l).catch(() => {}); };
  const t = (k: Key) => S[k][I[lang]] as string;
  const f = (k: Key, vars: Record<string, string | number>) => t(k).replace(/\{(\w+)\}/g, (_, x) => String(vars[x] ?? ''));
  return <Ctx.Provider value={{ lang, setLang, t, f, v: (s) => (lang === 'mk' ? MK[s] : API[s]?.[I[lang] - 1]) ?? s }}>{children}</Ctx.Provider>;
}
