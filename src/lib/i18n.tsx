import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type Lang = 'mk' | 'sq' | 'en';
// [Macedonian, Albanian, English]
const S = {
  navOffers: ['Понуди', 'Ofertat', 'Offers'], maxTerm: ['Макс. рок', 'Afati maks.', 'Max. term'], svtShort: ['СВТ', 'SVT', 'SVT'], rateShort: ['Тип камата', 'Lloji', 'Rate type'],
  details: ['Детали', 'Detajet', 'Details'], hideDetails: ['Скриј детали', 'Fshih detajet', 'Hide details'],
  cheaperUpTo: ['е поевтина за кредит до', 'është më e lirë për kredi deri në', 'is cheaper for a loan of up to'],
  fromLen: ['Од', 'Nga', 'From'], isCheaper: ['е поевтина', 'është më e lirë', 'is cheaper'],
  alwaysCheaper: ['е поевтина за секој рок на враќање.', 'është më e lirë për çdo afat shlyerjeje.', 'is cheaper for every repayment period.'],
  overLen: ['За', 'Për', 'Over'], lessWord: ['помалку', 'më pak', 'less'],
  laterUnknown: ['не ја објавува каматата по фиксниот период, па не може да се каже која банка е поевтина на долг рок.', 'nuk e publikon interesin pas periudhës fikse, prandaj nuk mund të thuhet cila bankë është më e lirë afatgjatë.', 'does not publish its rate after the fixed period, so we cannot say which bank is cheaper in the long run.'],
  totalByLength: ['Вкупно враќате, според рокот на кредитот', 'Kthen gjithsej, sipas afatit të kredisë', 'Total you repay, by loan length'],
  feeEst: ['Проценети дополнителни трошоци (од СВТ)', 'Kostot shtesë të vlerësuara (nga SVT)', 'Estimated extra costs (from SVT)'],
  feeEstNote: ['Пресметано од разликата меѓу каматата и СВТ. Може да вклучува осигурување и други трошоци. Сменете ги ако ги знаете точните.', 'Llogaritur nga dallimi mes interesit dhe SVT. Mund të përfshijë sigurim dhe kosto të tjera. Ndryshojini nëse i dini të saktat.', 'Worked out from the gap between the rate and the SVT. It can include insurance and other costs. Change them if you know the exact ones.'],
  inclCosts: ['Вклучени проценети трошоци од СВТ', 'Përfshihen kostot e vlerësuara nga SVT', 'Includes estimated costs from SVT'],
  payOffAfter: ['Целиот долг го враќам по', 'E shlyej krejt borxhin pas', 'I pay off the whole debt after'],
  paidUntil: ['Платени рати до тогаш', 'Këste të paguara deri atëherë', 'Instalments paid until then'],
  leftToPay: ['Преостанат долг што го враќате', 'Borxhi i mbetur që e ktheni', 'Remaining debt you pay off'],
  earlyFeeLabel: ['Надомест за предвремено враќање', 'Tarifa e shlyerjes së parakohshme', 'Early repayment fee'],
  interestSaved: ['Заштедена камата', 'Interesi i kursyer', 'Interest saved'],
  netSaving: ['Нето заштеда по надоместот', 'Kursimi neto pas tarifës', 'Net saving after the fee'],
  netLoss: ['Надоместот е поголем од заштедата', 'Tarifa është më e madhe se kursimi', 'The fee is bigger than the saving'],
  totalEarly: ['Вкупно платено со предвремено враќање', 'Gjithsej e paguar me shlyerje të parakohshme', 'Total paid with early payoff'],
  totalPlanned: ['Вкупно според договорот', 'Gjithsej sipas kontratës', 'Total under the contract'],
  feeOfDebt: ['% од долгот', '% e borxhit', '% of debt'], feeFixed: ['Фиксен износ', 'Shumë fikse', 'Fixed amount'],
  feeCheck: ['Внесете го надоместот од договорот. Кај варијабилна камата често нема надомест.', 'Shkruani tarifën nga kontrata. Te interesi i ndryshueshëm shpesh nuk ka tarifë.', 'Enter the fee from your contract. With a variable rate there is often no fee.'],
  paidOff: ['Исплатено', 'E shlyer', 'Paid off'],
  institution: ['Финансиска институција', 'Institucioni financiar', 'Financial institution'], sortUpdated: ['Ажурирано на', 'Përditësuar më', 'Updated on'],
  visit: ['Посети ја страната', 'Vizito faqen', 'Visit the page'], bankSite: ['Веб-страница на банката', 'Faqja e bankës', "Bank's website"], moreInfo: ['Додатни информации', 'Informacione shtesë', 'Additional information'],
  asc: ['растечки', 'në rritje', 'ascending'], desc: ['опаѓачки', 'në zbritje', 'descending'],
  imp1: ['Финансиските институции нудат и други производи и услуги коишто не се прикажани на оваа платформа. Тие можат да се најдат на официјалните интернет-страници на секоја банка и штедилница.', 'Institucionet financiare ofrojnë edhe produkte dhe shërbime të tjera që nuk shfaqen në këtë platformë. Ato mund të gjenden në faqet zyrtare të internetit të çdo banke dhe kursimoreje.', 'Financial institutions also offer other products and services that are not shown on this platform. They can be found on the official website of each bank and savings house.'],
  imp2: ['Податоците за производите во оваа платформа не ја прикажуваат задолжително промотивната понуда. За подетални информации околу промотивните понуди се препорачува да се обратите до соодветните банки и штедилници.', 'Të dhënat për produktet në këtë platformë nuk e tregojnë domosdoshmërisht ofertën promocionale. Për më shumë informacion rreth ofertave promocionale, rekomandohet të drejtoheni te bankat dhe kursimoret përkatëse.', 'The product data on this platform does not necessarily show the promotional offer. For more details on promotional offers, please contact the relevant banks and savings houses.'],
  imp3: ['Производите прикажани во платформата може да имаат различни имиња во споредба со тарифниците објавени на интернет-страниците на финансиските институции. Сепак, нивните карактеристики се исти.', 'Produktet e shfaqura në platformë mund të kenë emra të ndryshëm krahasuar me tarifat e publikuara në faqet e institucioneve financiare. Megjithatë, karakteristikat e tyre janë të njëjta.', 'Products shown on the platform may have different names compared with the price lists published on the financial institutions\' websites. Their characteristics are, however, the same.'],
  impLoan: ['Податоците за кредитите се од финансиските институции, кои што се одговорни за нивната точност, веродостојност и за редовното ажурирање.', 'Të dhënat për kreditë vijnë nga institucionet financiare, të cilat përgjigjen për saktësinë, besueshmërinë dhe përditësimin e rregullt të tyre.', 'The loan data comes from the financial institutions, which are responsible for its accuracy, reliability and regular updating.'],
  impDeposit: ['Податоците за депозитите се од финансиските институции, кои што се одговорни за нивната точност, веродостојност и за редовното ажурирање.', 'Të dhënat për depozitat vijnë nga institucionet financiare, të cilat përgjigjen për saktësinë, besueshmërinë dhe përditësimin e rregullt të tyre.', 'The deposit data comes from the financial institutions, which are responsible for its accuracy, reliability and regular updating.'],
  heroTitle: ['Споредба на кредити и депозити', 'Krahaso kreditë dhe depozitat', 'Compare loans and deposits'],
  heroText: ['За граѓаните: каматните стапки и условите на банките и штедилниците, на едно место.', 'Për qytetarët: normat e interesit dhe kushtet e bankave dhe kursimoreve, në një vend.', 'For citizens: interest rates and terms from banks and savings houses, in one place.'],
  guide: ['Што можете да направите', 'Çfarë mund të bëni', 'What you can do'],
  aboutPlatform: ['За апликацијата', 'Rreth aplikacionit', 'About the app'],
  whatQ: ['Што е ова?', 'Çfarë është kjo?', 'What is this?'],
  whatA: ['Апликација за физички лица што ги споредува кредитите и депозитите пред да одлучите.', 'Aplikacion për individë që krahason kreditë dhe depozitat para se të vendosni.', 'An app for individuals that compares loans and deposits before you decide.'],
  howQ: ['Како функционира?', 'Si funksionon?', 'How does it work?'],
  howA: ['Изберете кредит или депозит, внесете износ и рок, потоа споредете ги понудите.', 'Zgjidhni kredi ose depozitë, shkruani shumën dhe afatin, pastaj krahasoni ofertat.', 'Choose a loan or a deposit, enter the amount and period, then compare the offers.'],
  whoQ: ['Од каде се податоците?', 'Nga vijnë të dhënat?', 'Where does the data come from?'],
  whoA: ['Од платформата на Народната банка. Банките и штедилниците одговараат за нивната точност.', 'Nga platforma e Bankës Popullore. Bankat dhe kursimoret përgjigjen për saktësinë e tyre.', "From the National Bank's platform. Banks and savings houses are responsible for its accuracy."],
  home: ['Почетна', 'Ballina', 'Home'], loans: ['Кредити', 'Kredi', 'Loans'], deposits: ['Депозити', 'Depozita', 'Deposits'],
  calc: ['Калкулатор', 'Kalkulator', 'Calculator'], compare: ['Спореди', 'Krahaso', 'Compare'],
  title: ['Спореди банки', 'Krahaso bankat', 'Compare banks'],
  lead: ['Најди ја понудата што навистина чини најмалку.', 'Gjej ofertën që vërtet kushton më pak.', 'Find the offer that really costs the least.'],
  offers: ['понуди', 'oferta', 'offers'],
  borrow: ['Сакам да земам кредит', 'Dua të marr kredi', 'I want to borrow'], save: ['Сакам да штедам', 'Dua të kursej', 'I want to save'],
  early: ['Што ако вратам порано?', 'Po nëse e kthej më herët?', 'What if I repay sooner?'],
  earlySub: ['Види колку камата заштедуваш', 'Shiko sa interes kursen', 'See how much interest you save'],
  versus: ['Банка против банка', 'Bankë kundër banke', 'Bank against bank'],
  versusSub: ['Која е поевтина на долг рок?', 'Cila është më e lirë afatgjatë?', 'Which is cheaper in the long run?'],
  live: ['Податоци од', 'Të dhëna nga', 'Data from'], saved: ['Нема врска. Зачувани податоци од', 'Pa lidhje. Të dhëna të ruajtura nga', 'No connection. Saved data from'],
  loading: ['Се вчитува…', 'Duke u ngarkuar…', 'Loading…'], retry: ['Обиди се повторно', 'Provo përsëri', 'Try again'],
  filter: ['Филтри', 'Filtra', 'Filters'], clear: ['Исчисти', 'Pastro', 'Clear'], show: ['Прикажи', 'Shfaq', 'Show'],
  all: ['Сите', 'Të gjitha', 'All'], bank: ['Банка', 'Banka', 'Bank'], currency: ['Валута', 'Valuta', 'Currency'], type: ['Тип на кредит', 'Lloji i kredisë', 'Loan type'],
  rateType: ['Тип на каматна стапка', 'Lloji i normës së interesit', 'Interest rate type'], period: ['Рок', 'Afati', 'Period'], atLeast: ['најмалку', 'së paku', 'at least'],
  salary: ['Примања во', 'Të ardhurat në', 'Income paid into'], yes: ['Да', 'Po', 'Yes'], no: ['Не', 'Jo', 'No'],
  sort: ['Подреди', 'Rendit', 'Sort'], byCost: ['Вкупен трошок', 'Kosto totale', 'Total cost'], byRate: ['Камата', 'Interesi', 'Interest'], sortRate: ['Номинална каматна стапка', 'Norma nominale e interesit', 'Nominal interest rate'], sortCost: ['Стапка на вкупни трошоци', 'Norma e kostos totale', 'Total cost rate'], byMonths: ['Рок', 'Afati', 'Period'], byAmount: ['Износ', 'Shuma', 'Amount'],
  none: ['Нема понуди за овие филтри.', 'Nuk ka oferta për këto filtra.', 'No offers match these filters.'],
  rate: ['Каматна стапка', 'Norma e interesit', 'Interest rate'], svt: ['Вкупен трошок (СВТ)', 'Kosto totale (SVT)', 'Total cost rate (SVT)'],
  svtHelp: ['СВТ ги вклучува каматата и другите трошоци. Споредувај според него, не само според каматата.', 'SVT përfshin interesin dhe shpenzimet tjera. Krahaso sipas tij, jo vetëm sipas interesit.', 'SVT includes interest and other costs. Compare using it, not only the interest rate.'],
  upTo: ['до', 'deri', 'up to'], from: ['од', 'nga', 'from'], months: ['месеци', 'muaj', 'months'], mo: ['мес.', 'muaj', 'mo.'],
  maxAmount: ['Најголем износ', 'Shuma maksimale', 'Maximum amount'], minAmount: ['Најмал износ', 'Shuma minimale', 'Minimum amount'],
  secured: ['Обезбеден', 'Me garanci', 'Secured'], unsecured: ['Без обезбедување', 'Pa garanci', 'Unsecured'], fx: ['Валутна клаузула', 'Klauzolë valutore', 'Currency clause'],
  conditions: ['Услови од банката', 'Kushtet nga banka', "Bank's conditions"], open: ['Отвори на сајтот на банката', 'Hape në faqen e bankës', "Open on the bank's site"],
  updated: ['Ажурирано', 'Përditësuar', 'Updated'],
  changes: ['Каматата се менува', 'Interesi ndryshon', 'The rate changes'], after: ['по', 'pas', 'after'],
  unclear: ['Каматата подоцна се менува. Датумот или новата стапка не се јасни, па вистинскиот трошок може да биде поголем.', 'Interesi ndryshon më vonë. Data ose norma e re nuk është e qartë, prandaj kostoja reale mund të jetë më e lartë.', 'The rate changes later. When, or to what, is not clear, so the real cost may be higher.'],
  bullet: ['Кај овој кредит целиот износ се враќа на крајот. Пресметката со еднакви рати не важи.', 'Te kjo kredi gjithë shuma kthehet në fund. Llogaritja me këste të barabarta nuk vlen.', 'With this loan the whole amount is repaid at the end. The equal-payments estimate does not apply.'],
  amount: ['Износ', 'Shuma', 'Amount'], monthly: ['Месечна рата', 'Kësti mujor', 'Monthly payment'], later: ['подоцна', 'më vonë', 'later'],
  interest: ['Вкупна камата', 'Interesi total', 'Total interest'], total: ['Вкупно враќаш', 'Kthen gjithsej', 'You repay in total'],
  years: ['години', 'vjet', 'years'], repayIn: ['Враќам за', 'E kthej për', 'I repay in'], insteadOf: ['наместо', 'në vend të', 'instead of'],
  youSave: ['Заштедуваш', 'Kursen', 'You save'], perMonthMore: ['повеќе месечно', 'më shumë në muaj', 'more per month'],
  debtLeft: ['Преостанат долг', 'Borxhi i mbetur', 'Debt left'], plan: ['Договорено', 'Sipas kontratës', 'Agreed plan'], faster: ['Побрзо', 'Më shpejt', 'Faster'],
  earlyFee: ['Банката може да наплати надомест за предвремено враќање.', 'Banka mund të marrë tarifë për kthim të parakohshëm.', 'The bank may charge a fee for early repayment.'],
  estimate: ['Ова е проценка, не понуда од банката.', 'Kjo është vlerësim, jo ofertë e bankës.', 'This is an estimate, not an offer from the bank.'],
  choose: ['Избери понуда', 'Zgjidh ofertën', 'Choose an offer'], change: ['Смени', 'Ndrysho', 'Change'], fee: ['Почетни трошоци', 'Shpenzime fillestare', 'Upfront fees'],
  atStart: ['На почеток', 'Në fillim', 'At the start'], atEnd: ['На крај', 'Në fund', 'In the end'], cheaper: ['е поевтина', 'është më e lirë', 'is cheaper'],
  turn: ['Од месец', 'Nga muaji', 'From month'], noTurn: ['поевтина од почеток до крај', 'më e lirë nga fillimi deri në fund', 'cheaper from start to finish'], same: ['Исто чинат', 'Kushtojnë njësoj', 'They cost the same'],
  ahead: ['Колку заштедуваш со', 'Sa kursen me', 'How much you save with'], onlySimilar: ['Се прикажуваат само понуди со иста валута и намена.', 'Shfaqen vetëm oferta me valutë dhe qëllim të njëjtë.', 'Only offers with the same currency and purpose are shown.'],
  earn: ['Заработуваш околу', 'Fiton rreth', 'You earn about'], beforeTax: ['пред данок', 'para tatimit', 'before tax'], sight: ['По видување', 'Pa afat', 'On demand'],
  useCalc: ['Пресметај враќање', 'Llogarit kthimin', 'Calculate repayment'], addCompare: ['Спореди со друга', 'Krahaso me tjetër', 'Compare with another'],
  needsDeposit: ['Потребен е сопствен депозит', 'Kërkohet depozitë personale', 'Needs your own deposit'],
  svtDiffers: ['Објавената СВТ покажува спротивно од оваа проценка. Провери ги условите кај банките.', 'SVT e publikuar tregon të kundërtën e këtij vlerësimi. Kontrollo kushtet te bankat.', 'The published SVT points the other way from this estimate. Check the conditions with the banks.'],
  year: ['година', 'vit', 'year'], ecoCar: ['Оваа камата е за хибридно или електрично возило', 'Ky interes vlen për veturë hibride ose elektrike', 'This rate is for a hybrid or electric car'],
  allBanks: ['Спореди ги сите банки', 'Krahaso të gjitha bankat', 'Compare all banks'], allBanksSub: ['Зелено е поевтино, црвено чини повеќе', 'E gjelbra është më lirë, e kuqja kushton më shumë', 'Green is cheaper, red costs more'],
  lvCheap: ['Поевтино', 'Më lirë', 'Cheaper'], lvTypical: ['Вообичаено', 'E zakonshme', 'Typical'], lvDear: ['Чини повеќе', 'Kushton më shumë', 'Costs more'], lvMore: ['Носи повеќе', 'Sjell më shumë', 'Earns more'], lvLess: ['Носи помалку', 'Sjell më pak', 'Earns less'],
  mktLoan: ['Колку ќе вратиш повеќе?', 'Sa më shumë do të kthesh?', 'How much extra will you pay back?'], mktDeposit: ['Колку ќе заработиш?', 'Sa do të fitosh?', 'How much will you earn?'], typicalBank: ['Вообичаено', 'Zakonisht', 'Typical'],
  mktNoteLoan: ['Проценка според најниската СВТ на секоја банка.', 'Vlerësim sipas SVT-së më të ulët të çdo banke.', "An estimate from each bank's lowest SVT."], mktNoteDeposit: ['Проценка пред данок, според највисоката камата на секоја банка за сличен рок.', 'Vlerësim para tatimit, sipas interesit më të lartë të çdo banke për afat të ngjashëm.', "An estimate before tax, from each bank's highest rate for a similar period."],
  shortInfo: ['Банките може да имаат и други понуди.', 'Bankat mund të kenë edhe oferta tjera.', 'Banks may have other offers too.'], extra: ['Враќаш повеќе', 'Kthen më shumë', 'You pay back extra'], lessThan: ['помалку од вообичаеното', 'më pak se zakonisht', 'less than typical'], moreThan: ['повеќе од вообичаеното', 'më shumë se zakonisht', 'more than typical'],
  about: ['За апликацијата', 'Rreth aplikacionit', 'About the app'], aboutText: ['Апликацијата ти помага да ги споредиш кредитите и депозитите од банките и штедилниците. Податоците доаѓаат од платформата на Народната банка.', 'Aplikacioni të ndihmon t’i krahasosh kreditë dhe depozitat e bankave dhe kursimoreve. Të dhënat vijnë nga platforma e Bankës Popullore.', "The app helps you compare loans and deposits from banks and savings houses. The data comes from the National Bank's platform."],
  important: ['Важни информации', 'Informata të rëndësishme', 'Important information'], info4: ['Банките се одговорни за точноста на податоците.', 'Bankat janë përgjegjëse për saktësinë e të dhënave.', 'The banks are responsible for the accuracy of the data.'],
  howColours: ['Што значат боите?', 'Çfarë do të thonë ngjyrat?', 'What do the colours mean?'], coloursText: ['„Вообичаено“ е средната вредност од понудите на банките. Кај кредитите, до 5% разлика е жолто, поевтино е зелено, а поскапо е црвено. Кај депозитите, до 10% разлика е жолто, а зелено значи дека заработуваш повеќе.', '“E zakonshme” është vlera e mesme e ofertave të bankave. Te kreditë, deri në 5% dallim është e verdhë, më lirë është e gjelbër dhe më shtrenjtë është e kuqe. Te depozitat, deri në 10% dallim është e verdhë, kurse e gjelbra do të thotë se fiton më shumë.', '“Typical” is the middle value of the banks\' offers. For loans, within 5% is yellow, cheaper is green and dearer is red. For deposits, within 10% is yellow and green means you earn more.'],
  thisBank: ['Банката', 'Banka', 'This bank'], otherBank: ['Друга банка', 'Bankë tjetër', 'Another bank'],
  minTerm: ['Најмал рок', 'Afati minimal', 'Minimum period'],
  finder: ['Најди ја мојата понуда', 'Gjej ofertën time', 'Find my best offer'], finderSub: ['Неколку кратки прашања, 3 понуди за тебе', 'Disa pyetje të shkurtra, 3 oferta për ty', 'A few short questions, 3 offers for you'],
  qGoal: ['Што ти треба?', 'Çfarë të duhet?', 'What do you need?'], gHome: ['Стан или куќа', 'Banesë ose shtëpi', 'A home'], gCar: ['Автомобил', 'Veturë', 'A car'],
  gPersonal: ['Лични потреби', 'Nevoja personale', 'Personal needs'], gGreen: ['Енергетска ефикасност', 'Efiçiencë energjetike', 'Energy efficiency'], gPension: ['Кредит за пензионер', 'Kredi për pensionist', 'A loan for a pensioner'], gSave: ['Сакам да штедам', 'Dua të kursej', 'I want to save'],
  qLoan: ['Колку пари и за колку време?', 'Sa para dhe për sa kohë?', 'How much, and for how long?'], qSave: ['Колку штедиш и за колку време?', 'Sa kursen dhe për sa kohë?', 'How much are you saving, and for how long?'],
  qSalary: ['Дали би примал/а плата или пензија во банката што ќе ја избереш?', 'A do ta merrje pagën ose pensionin në bankën që do ta zgjedhësh?', 'Would you have your salary or pension paid into the bank you choose?'],
  salaryHelp: ['Банките често даваат подобри услови на такви клиенти.', 'Bankat shpesh u japin kushte më të mira këtyre klientëve.', 'Banks often give these clients better terms.'],
  canMove: ['Да', 'Po', 'Yes'], cannotMove: ['Не', 'Jo', 'No'],
  qBudget: ['Колку можеш да плаќаш месечно?', 'Sa mund të paguash në muaj?', 'How much can you pay each month?'], next: ['Понатаму', 'Vazhdo', 'Next'], skip: ['Прескокни', 'Kapërce', 'Skip'],
  top: ['Најдобри за тебе', 'Më të mirat për ty', 'Best for you'], again: ['Почни одново', 'Fillo përsëri', 'Start again'],
  noMatch: ['Нема понуда што одговара. Пробај помал износ или друг рок.', 'Nuk ka ofertë që përshtatet. Provo shumë më të vogël ose afat tjetër.', 'No offer fits. Try a smaller amount or a different period.'],
  overBudget: ['Ниту една понуда не е во твојот буџет. Ова се најблиските. Пробај подолг рок.', 'Asnjë ofertë nuk është brenda buxhetit. Këto janë më të afërtat. Provo afat më të gjatë.', 'No offer fits your budget. These are the closest. Try a longer period.'],
  rCost: ['Најнизок вкупен трошок (СВТ)', 'Kostoja totale më e ulët (SVT)', 'Lowest total cost rate (SVT)'], rFixed: ['Иста камата цело време', 'Interes i njëjtë gjatë gjithë kohës', 'Same rate the whole time'],
  rRises: ['Каматата расте на', 'Interesi rritet në', 'The rate rises to'], rVariable: ['Каматата може да се менува', 'Interesi mund të ndryshojë', 'The rate can change'], rUnclear: ['Каматата подоцна се менува, провери услови', 'Interesi ndryshon më vonë, kontrollo kushtet', 'The rate changes later, check the conditions'],
  rSave: ['Најголема камата за овој рок', 'Interesi më i lartë për këtë afat', 'Highest rate for this period'], rSalary: ['За клиенти со плата или пензија во банката', 'Për klientë me pagë ose pension në bankë', 'For clients with salary or pension at the bank'],
  expired: ['Рокот на промоцијата е поминат', 'Promocioni ka skaduar', 'This promotion has ended'], checkTerms: ['Банката ја одобрува конечната понуда. Провери ги условите.', 'Banka e miraton ofertën përfundimtare. Kontrollo kushtet.', 'The bank approves the final offer. Check the conditions.'],
  learn: ['Поими на едноставен јазик', 'Termat me gjuhë të thjeshtë', 'Terms in simple words'], learnSub: ['Што е СВТ? Што е фиксна камата?', 'Çka është SVT? Çka është interesi fiks?', 'What is SVT? What is a fixed rate?'],
  hRate: ['Основната камата што банката ја наплаќа за една година.', 'Interesi bazë që banka e merr për një vit.', 'The basic interest the bank charges for one year.'],
  hFixed: ['Фиксна: останува иста во договорениот период.', 'Fikse: mbetet e njëjtë gjatë periudhës së kontraktuar.', 'Fixed: stays the same during the agreed period.'],
  hVariable: ['Варијабилна: може да расте или да паѓа со текот на времето.', 'Variabile: mund të rritet ose të ulet me kalimin e kohës.', 'Variable: can go up or down over time.'],
  hCombined: ['Комбинирана: прво е фиксна, а потоа може да се менува.', 'E kombinuar: fillimisht fikse, pastaj mund të ndryshojë.', 'Combined: fixed at first, then it can change.'],
  hSecured: ['Банката бара гаранција, на пример хипотека, жирант или депозит.', 'Banka kërkon garanci, për shembull hipotekë, garantues ose depozitë.', 'The bank asks for a guarantee, such as a mortgage, guarantor or deposit.'],
  hFx: ['Долгот е врзан за странска валута, најчесто евро. Ако курсот се смени, се менува и ратата.', 'Borxhi është i lidhur me valutë të huaj, zakonisht euro. Nëse ndryshon kursi, ndryshon edhe kësti.', 'The debt is tied to a foreign currency, usually the euro. If the exchange rate changes, so does your payment.'],
  hDeposit: ['Пари што ги оставаш во банка на одреден рок и добиваш камата.', 'Para që i lë në bankë për një afat dhe fiton interes.', 'Money you leave in a bank for a set time to earn interest.'],
  hTerm: ['Времето за кое треба да го вратиш кредитот.', 'Koha për të cilën duhet ta kthesh kredinë.', 'The time you have to repay the loan.'],
  tooBig: ['Износот е надвор од условите на понудата.', 'Shuma është jashtë kushteve të ofertës.', "The amount is outside this offer's limits."],



  // Smart financial comparison
  financialComparison: ['Финансиска споредба', 'Krahasimi financiar', 'Financial comparison'],
  repaymentPeriod: ['Период на отплата', 'Periudha e shlyerjes', 'Repayment period'],
  initialMonthly: ['Почетна месечна рата', 'Kësti fillestar mujor', 'Initial monthly payment'],
  futureMonthly: ['Идна месечна рата', 'Kësti i ardhshëm mujor', 'Future monthly payment'],
  estimatedSavings: ['Проценета заштеда', 'Kursimet e vlerësuara', 'Estimated savings'],
  lowerEstimatedCost: ['Помал проценет трошок', 'Kosto më e ulët e vlerësuar', 'Lower estimated cost'],
  invalidAmount: ['Внесете износ поголем од 0.', 'Shkruani një shumë më të madhe se 0.', 'Please enter an amount greater than 0.'],
  scenarioNotice: ['Симулација на рокот. Проверете ја достапноста кај банката.', 'Simulim i afatit. Kontrolloni disponueshmërinë te banka.', 'Duration simulation. Confirm availability with the bank.'],
  feeNotice: ['Вклучени се само внесените дополнителни трошоци.', 'Përfshihen vetëm shpenzimet shtesë të vendosura.', 'Only entered additional fees are included.'],
  cumulativeComparison: ['Споредба на платениот износ', 'Krahasimi i shumës së paguar', 'Cumulative payment comparison'],
  uncertainComparison: ['Идните трошоци не се сигурни.', 'Kostot e ardhshme nuk janë të sigurta.', 'Future costs are uncertain.'],
  invalidComparison: ['Проверете ги внесените вредности.', 'Kontrolloni vlerat e vendosura.', 'Check the entered values.'],



timeComparison: [
  'Споредба според период',
  'Krahasimi sipas periudhës',
  'Smart time comparison'
],
timeComparisonSub: [
  'Споредете ги трошоците за различни периоди на отплата.',
  'Krahasoni kostot për periudha të ndryshme të shlyerjes.',
  'Compare costs across different repayment periods.'
],
cheaperBank: [
  'Поевтина банка',
  'Banka më e lirë',
  'Cheaper bank'
],
switchingPoint: [
  'Промена на поевтината банка',
  'Ndryshimi i bankës më të lirë',
  'Cheaper bank changes'
],
fromPeriod: [
  'Од период од',
  'Nga periudha prej',
  'From a repayment period of'
],
timeUncertainty: [
  'Проценките зависат од идните каматни стапки и трошоци.',
  'Vlerësimet varen nga normat e ardhshme të interesit dhe kostot.',
  'Estimates depend on future interest rates and costs.'
],


// Smart risk comparison

riskComparison: [
  'Споредба на ризик',
  'Krahasimi i rrezikut',
  'Risk comparison'
],

riskComparisonSub: [
  'Врз основа на објавените банкарски услови.',
  'Bazuar në kushtet e publikuara bankare.',
  'Based on published bank conditions.'
],

fixedProtection: [
  'Период со фиксна камата',
  'Periudha me interes fiks',
  'Fixed interest protection'
],

variableExposure: [
  'Период со променлива камата',
  'Periudha me interes të ndryshueshëm',
  'Variable interest exposure'
],

moreStable: [
  'Подолг период со фиксна камата',
  'Periudhë më e gjatë me interes fiks',
  'Longer fixed interest protection'
],

equalProtection: [
  'Еднаква заштита од промена на каматата',
  'Mbrojtje e njëjtë nga ndryshimi i interesit',
  'Equal fixed interest protection'
],

minimumRate: [
  'Минимална каматна стапка',
  'Norma minimale e interesit',
  'Minimum interest rate'
],

referenceRate: [
  'Референтна каматна стапка',
  'Norma referente e interesit',
  'Reference rate'
],

bankMargin: [
  'Банкарска маржа',
  'Marzhi bankar',
  'Bank margin'
],

incomeLimit: [
  'Објавен лимит на кредитна способност',
  'Kufiri i publikuar i aftësisë kreditore',
  'Published credit capacity limit'
],

lifeInsurance: [
  'Животно осигурување',
  'Sigurimi i jetës',
  'Life insurance'
],

insuranceWith: [
  'Со осигурување',
  'Me sigurim',
  'With insurance'
],

insuranceWithout: [
  'Без осигурување',
  'Pa sigurim',
  'Without insurance'
],

insuranceMentioned: [
  'Наведено во условите',
  'Përmendet në kushte',
  'Mentioned in conditions'
],

notSpecified: [
  'Не е наведено',
  'Nuk është specifikuar',
  'Not specified'
],

paymentIncrease: [
  'Промена на месечната рата',
  'Ndryshimi i këstit mujor',
  'Monthly payment change'
],

riskNotice: [
  'Идните променливи каматни стапки не се гарантирани.',
  'Normat e ardhshme të ndryshueshme nuk janë të garantuara.',
  'Future variable interest rates are not guaranteed.'
],

riskUnknown: [
  'Нема доволно информации за целосна анализа.',
  'Nuk ka informacion të mjaftueshëm për analizë të plotë.',
  'Insufficient information for a complete analysis.'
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
