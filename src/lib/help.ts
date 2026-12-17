// Help tab content: [Macedonian, Albanian, English]. Ids are used by the "Learn more" links.
type L = [string, string, string];
export type HelpItem = { id: string; group: 'terms' | 'how'; title: L; text: L; example: L; extra?: L };

export const HELP: HelpItem[] = [
  {
    id: 'help-svt', group: 'terms',
    title: ['СВТ (стапка на вкупни трошоци)', 'SVT (norma e kostos totale)', 'SVT (total cost rate)'],
    text: [
      'Покажува колку кредитот навистина чини во една година: каматата заедно со надоместоците, осигурувањето и другите трошоци. Затоа е најдобриот број за споредба на кредити.',
      'Tregon sa kushton realisht kredia në një vit: interesi së bashku me tarifat, sigurimin dhe shpenzimet e tjera. Prandaj është numri më i mirë për të krahasuar kreditë.',
      'Shows what the loan really costs per year: the interest plus fees, insurance and other charges. That makes it the best number for comparing loans.',
    ],
    example: [
      'Пример: два кредита имаат иста камата од 5%, но едниот има СВТ 5,4%, а другиот 6,1%. Вториот е поскап.',
      'Shembull: dy kredi kanë të njëjtin interes 5%, por njëra ka SVT 5,4% dhe tjetra 6,1%. E dyta është më e shtrenjtë.',
      'Example: two loans both have 5% interest, but one has an SVT of 5,4% and the other 6,1%. The second one costs more.',
    ],
    extra: [
      'Како апликацијата ја користи СВТ: банките не ги објавуваат тарифите посебно, но тие се содржани во СВТ. Во „Низ времето“ пресметуваме колкава еднократна тарифа би ја дала објавената СВТ и ја додаваме на вкупно платеното. Затоа тоа е проценка, а точните тарифи ги дава банката.',
      'Si e përdor aplikacioni SVT: bankat nuk i publikojnë tarifat veçmas, por ato përfshihen në SVT. Te "Me kohë" llogarisim sa tarifë e njëhershme do ta jepte SVT-në e publikuar dhe ia shtojmë shumës totale të paguar. Prandaj është vlerësim, kurse tarifat e sakta i jep banka.',
      'How the app uses SVT: banks do not publish their fees separately, but the fees are part of the SVT. In "Over time" we work out which one-time fee would give the published SVT and add it to the total you pay. That makes it an estimate; the exact fees come from the bank.',
    ],
  },
  {
    id: 'help-nominal', group: 'terms',
    title: ['Номинална каматна стапка', 'Norma nominale e interesit', 'Nominal interest rate'],
    text: [
      'Само каматата што банката ја пресметува на долгот, без надоместоци. Од неа зависи месечната рата.',
      'Vetëm interesi që banka llogarit mbi borxhin, pa tarifa. Prej saj varet kësti mujor.',
      'Only the interest the bank charges on the debt, without fees. Your monthly payment depends on it.',
    ],
    example: [
      'Пример: 6% годишно на 100.000 MKD е околу 6.000 MKD камата во првата година, а потоа помалку, бидејќи долгот се намалува.',
      'Shembull: 6% në vit për 100.000 MKD janë rreth 6.000 MKD interes në vitin e parë, pastaj më pak, sepse borxhi zvogëlohet.',
      'Example: 6% a year on 100.000 MKD is about 6.000 MKD of interest in the first year, then less, because the debt gets smaller.',
    ],
  },
  {
    id: 'help-rate-type', group: 'terms',
    title: ['Фиксна, варијабилна и комбинирана камата', 'Interes fiks, i ndryshueshëm dhe i kombinuar', 'Fixed, variable and combined rate'],
    text: [
      'Фиксна: каматата не се менува до крајот. Варијабилна: може да расте или да паѓа, најчесто со ЕУРИБОР или НРКС. Комбинирана: прво е фиксна неколку години, а потоа станува варијабилна.',
      'Fiks: interesi nuk ndryshon deri në fund. I ndryshueshëm: mund të rritet ose të ulet, zakonisht sipas EURIBOR ose NRKS. I kombinuar: fillimisht është fiks për disa vite, pastaj bëhet i ndryshueshëm.',
      'Fixed: the rate does not change until the end. Variable: it can go up or down, usually with EURIBOR or NRKS. Combined: fixed for the first few years, then variable.',
    ],
    example: [
      'Кога која: фиксна ако сакате сигурна рата. Варијабилна или комбинирана ако почетната камата е многу пониска и можете да поднесете поголема рата подоцна.',
      'Kur cilin: fiks nëse doni këst të sigurt. I ndryshueshëm ose i kombinuar nëse interesi fillestar është shumë më i ulët dhe mund ta përballoni një këst më të madh më vonë.',
      'When to pick which: fixed if you want a payment you can count on. Variable or combined if the starting rate is much lower and you could handle a higher payment later.',
    ],
  },
  {
    id: 'help-euribor', group: 'terms',
    title: ['ЕУРИБОР, НРКС и маржа', 'EURIBOR, NRKS dhe marzha', 'EURIBOR, NRKS and margin'],
    text: [
      'Варијабилната камата обично има два дела: референтна стапка (ЕУРИБОР за евра, НРКС за денари), која се менува на пазарот, и маржа, која ја додава банката и најчесто е фиксна.',
      'Interesi i ndryshueshëm zakonisht ka dy pjesë: një normë referuese (EURIBOR për euro, NRKS për denarë), që ndryshon në treg, dhe marzhën, që e shton banka dhe zakonisht është fikse.',
      'A variable rate usually has two parts: a reference rate (EURIBOR for euros, NRKS for denars) that moves with the market, and a margin the bank adds, which usually stays fixed.',
    ],
    example: [
      'Пример: 6-месечен ЕУРИБОР 2,5% и маржа 3% даваат камата 5,5%. Ако ЕУРИБОР порасне на 3,5%, каматата станува 6,5%.',
      'Shembull: EURIBOR 6-mujor 2,5% dhe marzha 3% japin interes 5,5%. Nëse EURIBOR rritet në 3,5%, interesi bëhet 6,5%.',
      'Example: 6-month EURIBOR at 2,5% and a 3% margin give 5,5% interest. If EURIBOR rises to 3,5%, the rate becomes 6,5%.',
    ],
  },
  {
    id: 'help-fx-clause', group: 'terms',
    title: ['Валутна клаузула', 'Klauzola valutore', 'Currency clause'],
    text: [
      'Кредитот е во денари, но износот е врзан за евро. Ратата ја плаќате во денари според курсот на денот на плаќање.',
      'Kredia është në denarë, por shuma është e lidhur me euron. Këstin e paguani në denarë sipas kursit të ditës së pagesës.',
      'The loan is in denars, but the amount is tied to the euro. You pay each instalment in denars at that day\'s exchange rate.',
    ],
    example: [
      'Ако еврото поскапи во однос на денарот, ратата во денари расте, иако каматата е иста.',
      'Nëse euroja shtrenjtohet ndaj denarit, kësti në denarë rritet, edhe pse interesi mbetet i njëjtë.',
      'If the euro gets stronger against the denar, your payment in denars goes up, even though the rate stays the same.',
    ],
  },
  {
    id: 'help-secured', group: 'terms',
    title: ['Обезбеден кредит', 'Kredi me garanci', 'Secured loan'],
    text: [
      'Банката бара гаранција дека ќе го вратите кредитот: хипотека на стан, жирант, залог или депозит. Обезбедените кредити често имаат пониска камата.',
      'Banka kërkon garanci që do ta ktheni kredinë: hipotekë mbi banesë, garantues, peng ose depozitë. Kreditë me garanci shpesh kanë interes më të ulët.',
      'The bank asks for a guarantee that you will repay: a mortgage on a home, a guarantor, a pledge or a deposit. Secured loans often have a lower rate.',
    ],
    example: [
      'Изберете „Да“ ако имате имот или жирант и сакате пониска камата. Изберете „Не“ ако немате гаранција и сакате да ги видите само тие понуди.',
      'Zgjidhni "Po" nëse keni pronë ose garantues dhe doni interes më të ulët. Zgjidhni "Jo" nëse nuk keni garanci dhe doni të shihni vetëm ato oferta.',
      'Pick "Yes" if you have property or a guarantor and want a lower rate. Pick "No" if you have no guarantee and only want to see those offers.',
    ],
  },
  {
    id: 'help-salary', group: 'terms',
    title: ['Примања во банката', 'Të ardhurat në bankë', 'Income paid into the bank'],
    text: [
      'Некои понуди важат само ако платата или пензијата ви доаѓа во истата банка. Тие често имаат пониска камата.',
      'Disa oferta vlejnë vetëm nëse paga ose pensioni ju vjen në të njëjtën bankë. Ato shpesh kanë interes më të ulët.',
      'Some offers only apply if your salary or pension is paid into the same bank. They often have a lower rate.',
    ],
    example: [
      'Ако платата ви доаѓа во банка А, изберете „Банката“ за да ги видите и нејзините поволни понуди. Ако не, изберете „Друга банка“.',
      'Nëse paga ju vjen në bankën A, zgjidhni "Banka" për të parë edhe ofertat e saj më të mira. Nëse jo, zgjidhni "Bankë tjetër".',
      'If your salary goes to bank A, pick "This bank" to also see its better offers. If not, pick "Another bank".',
    ],
  },
  {
    id: 'help-early-fee', group: 'terms',
    title: ['Надомест за предвремено враќање', 'Tarifa e kthimit të hershëm', 'Early repayment fee'],
    text: [
      'Ако го вратите кредитот пред рокот, банката може да наплати надомест, најчесто процент од долгот што го враќате. Кај варијабилна камата често нема надомест. Точниот износ е во договорот.',
      'Nëse e ktheni kredinë para afatit, banka mund të marrë një tarifë, zakonisht përqindje e borxhit që ktheni. Te interesi i ndryshueshëm shpesh nuk ka tarifë. Shuma e saktë është në kontratë.',
      'If you repay the loan before the end, the bank may charge a fee, usually a percentage of the debt you pay off. With a variable rate there is often no fee. The exact amount is in your contract.',
    ],
    example: [
      'Пример: преостанат долг 300.000 MKD и надомест 1% се 3.000 MKD. Ако заштедената камата е поголема од тоа, предвременото враќање се исплати.',
      'Shembull: borxh i mbetur 300.000 MKD dhe tarifë 1% janë 3.000 MKD. Nëse interesi i kursyer është më i madh, kthimi i hershëm ia vlen.',
      'Example: 300.000 MKD left and a 1% fee make 3.000 MKD. If the interest you save is more than that, repaying early is worth it.',
    ],
  },
  {
    id: 'help-min-amount', group: 'terms',
    title: ['Минимален износ на депозит', 'Shuma minimale e depozitës', 'Minimum deposit amount'],
    text: [
      'Најмалата сума што мора да ја вложите за да ја добиете објавената камата.',
      'Shuma më e vogël që duhet të depozitoni për të marrë interesin e publikuar.',
      'The smallest sum you must put in to get the published rate.',
    ],
    example: [
      'Ако минималниот износ е 30.000 MKD, а вие имате 20.000 MKD, таа понуда не важи за вас.',
      'Nëse shuma minimale është 30.000 MKD dhe ju keni 20.000 MKD, kjo ofertë nuk vlen për ju.',
      'If the minimum is 30.000 MKD and you have 20.000 MKD, that offer does not apply to you.',
    ],
  },
  {
    id: 'help-search', group: 'how',
    title: ['Како да пребарувате', 'Si të kërkoni', 'How to search'],
    text: [
      'Изберете Кредити или Депозити. Изберете ги условите што ви требаат или оставете „Сите“. Потоа притиснете Пребарај. Почнете со малку филтри, бидејќи секој филтер ја намалува листата.',
      'Zgjidhni Kredi ose Depozita. Zgjidhni kushtet që ju duhen ose lini "Të gjitha". Pastaj shtypni Kërko. Filloni me pak filtra, sepse çdo filtër e zvogëlon listën.',
      'Pick Loans or Deposits. Choose the conditions you need or leave "All". Then press Search. Start with few filters, because each filter makes the list shorter.',
    ],
    example: [
      'Совет: типот на кредит и валутата се најважни. „Најмал рок“ ги покажува само кредитите што можат да траат барем толку. Ако не најдете ништо, вратете некој филтер на „Сите“.',
      'Këshillë: lloji i kredisë dhe valuta janë më të rëndësishmet. "Afati minimal" tregon vetëm kreditë që mund të zgjasin të paktën aq. Nëse nuk gjeni asgjë, kthejeni një filtër në "Të gjitha".',
      'Tip: loan type and currency matter most. "Minimum period" only shows loans that can last at least that long. If nothing comes up, set a filter back to "All".',
    ],
  },
  {
    id: 'help-sort', group: 'how',
    title: ['Како да подредите', 'Si të renditni', 'How to sort'],
    text: [
      'Изберете по што се подредуваат понудите и дали најниското или највисокото е прво. Кај кредитите, СВТ од најниско ги покажува најевтините прво. Кај депозитите, каматата од највисоко ги покажува најдобрите прво.',
      'Zgjidhni sipas çfarë renditen ofertat dhe nëse e ulëta apo e larta del e para. Te kreditë, SVT nga më e ulëta tregon më të lirat në fillim. Te depozitat, interesi nga më i larti tregon më të mirat në fillim.',
      'Choose what the offers are sorted by and whether the lowest or the highest comes first. For loans, SVT lowest first puts the cheapest on top. For deposits, rate highest first puts the best on top.',
    ],
    example: [
      'Подредување по „Ажурирано на“ ги покажува понудите што банките последно ги промениле.',
      'Renditja sipas "Përditësuar më" tregon ofertat që bankat i kanë ndryshuar së fundmi.',
      'Sorting by "Updated on" shows the offers the banks changed most recently.',
    ],
  },
  {
    id: 'help-early', group: 'how',
    title: ['Предвремено враќање, чекор по чекор', 'Kthimi i hershëm, hap pas hapi', 'Early repayment, step by step'],
    text: [
      'Изберете кредит од листата или внесете свои податоци: износ, камата и рок. Со лизгачот изберете по колку години го враќате остатокот. Внесете го надоместот од договорот. Резултатот покажува колку заштедувате откако ќе го платите надоместот.',
      'Zgjidhni një kredi nga lista ose shkruani të dhënat tuaja: shumën, interesin dhe afatin. Me rrëshqitësin zgjidhni pas sa vitesh e ktheni pjesën e mbetur. Shkruani tarifën nga kontrata. Rezultati tregon sa kurseni pasi ta paguani tarifën.',
      'Pick a loan from the list or enter your own: amount, rate and length. Use the slider to choose after how many years you pay off the rest. Enter the fee from your contract. The result shows what you save after paying the fee.',
    ],
    example: [
      'Двете ленти ја споредуваат вкупната сума што ја плаќате: сината според договорот, зелената ако вратите порано. Разликата меѓу нив е заштедата.',
      'Dy shiritat krahasojnë shumën totale që paguani: bluja sipas kontratës, e gjelbra nëse e ktheni më herët. Diferenca mes tyre është kursimi.',
      'The two bars compare the total you pay: navy under the contract, green if you repay early. The gap between them is your saving.',
    ],
  },
  {
    id: 'help-over-time', group: 'how',
    title: ['Низ времето, чекор по чекор', 'Me kohë, hap pas hapi', 'Over time, step by step'],
    text: [
      'Изберете тип на кредит, валута и износ. Потоа изберете две банки, а апликацијата ја зема најевтината понуда на секоја. Табелата покажува колку вкупно враќате кај секоја банка за 5, 10, 15 и 20 години.',
      'Zgjidhni llojin e kredisë, valutën dhe shumën. Pastaj zgjidhni dy banka, dhe aplikacioni merr ofertën më të lirë të secilës. Tabela tregon sa ktheni gjithsej te secila bankë për 5, 10, 15 dhe 20 vjet.',
      'Choose the loan type, currency and amount. Then pick two banks, and the app takes the cheapest offer of each. The table shows the total you repay at each bank over 5, 10, 15 and 20 years.',
    ],
    example: [
      'Една банка може да е поевтина на краток рок, а друга на долг, на пример ако нејзината камата расте по неколку години. Редот со златна ознака покажува каде се менува поевтината банка.',
      'Një bankë mund të jetë më e lirë në afat të shkurtër dhe një tjetër në afat të gjatë, për shembull nëse interesi i saj rritet pas disa vitesh. Rreshti me shenjë të artë tregon ku ndryshon banka më e lirë.',
      'One bank can be cheaper for a short loan and another for a long one, for example when its rate goes up after a few years. The row with the gold mark shows where the cheaper bank changes.',
    ],
  },
];
