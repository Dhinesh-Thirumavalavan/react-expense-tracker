export type Screen = 'home' | 'upload' | 'analyzing' | 'report' | 'calc' | 'stocks';
export type StockTab = 'index' | 'exposure' | 'habits' | 'health';
export type Tab = 'fees' | 'overlap' | 'tax' | 'family' | 'journal';

export type TourStep = {
  screen: Screen;
  tab?: Tab;
  stockTab?: StockTab;
  target: string; // matches a data-tour attribute
  title: string;
  body: string;
};

export const tourSteps: TourStep[] = [
  {
    screen: 'home',
    target: 'hero',
    title: 'Welcome to WealthPilot',
    body: 'A free 30-second health check for mutual fund investors. This short tour shows the full app. Tap Next.',
  },
  {
    screen: 'home',
    target: 'stats',
    title: 'The problem we solve',
    body: 'Indian investors quietly lose money: hidden fees, panic-stopping SIPs, and money families cannot claim. These are real 2026 figures.',
  },
  {
    screen: 'upload',
    target: 'dropzone',
    title: 'Step 1 · Upload one PDF',
    body: 'The investor downloads their free CAS statement (CAMS, KFintech or MF Central) and uploads it. First time? A step-by-step guide with the official links is right above. The PDF is read on their own phone, never stored on our servers.',
  },
  {
    screen: 'analyzing',
    target: 'checks',
    title: 'Step 2 · We check everything',
    body: 'In a few seconds WealthPilot reads every fund, matches the latest NAV and runs five health checks.',
  },
  {
    screen: 'report',
    target: 'score',
    title: 'Step 3 · One simple score',
    body: 'The investor gets a health score and the total money at stake. 54/100 means this sample portfolio has real problems.',
  },
  {
    screen: 'report',
    target: 'findings',
    title: 'Four problems, in rupees',
    body: 'Each card is one problem with its money impact. Tapping a card opens the details. Let us look at each one.',
  },
  {
    screen: 'report',
    tab: 'fees',
    target: 'panel',
    title: 'Problem 1 · Hidden commission',
    body: '8 of 9 funds are "regular" plans that pay a distributor every year. Drag the slider to see how much that costs over 10, 20 or 30 years.',
  },
  {
    screen: 'report',
    tab: 'overlap',
    target: 'panel',
    title: 'Problem 2 · Many funds, same stocks',
    body: 'Three funds hold mostly the same shares. The investor thinks they are diversified, but they are not.',
  },
  {
    screen: 'report',
    tab: 'tax',
    target: 'panel',
    title: 'Problem 3 · Tax they can save',
    body: 'Long-term gains up to the yearly limit are tax-free. This investor can book ₹1.08 lakh tax-free before 31 March. Most people miss it every year.',
  },
  {
    screen: 'report',
    tab: 'family',
    target: 'panel',
    title: 'Problem 4 · Family safety',
    body: 'New folios now need a nominee, but many older folios still have none on record. Here ₹5.2 lakh sits in such folios. We show how to fix it in 5 minutes and create a one-page Family Money Map.',
  },
  {
    screen: 'report',
    tab: 'journal',
    target: 'panel',
    title: 'Our unique feature · Decision journal',
    body: 'When markets fall, people panic and stop SIPs. We first show them their own written reason for investing. Tap the orange button to try it.',
  },
  {
    screen: 'calc',
    target: 'calc-sip',
    title: 'Exceptional · Reality calculators',
    body: 'Normal calculators promise a fixed 12% and ignore fees, tax and inflation. Ours walks from the brochure number down to the real number in today\'s money.',
  },
  {
    screen: 'calc',
    target: 'calc-range',
    title: '1,000 possible futures',
    body: 'Markets do not rise in a straight line. We simulate 1,000 futures and show the bad, typical and good case — plus how much a person loses by stopping their SIP in a crash.',
  },
  {
    screen: 'stocks',
    stockTab: 'index',
    target: 'stk-index',
    title: 'For stock investors · Beat the index?',
    body: 'We copy every buy and sell into a Nifty 50 index fund — same dates, same rupees. This investor earned −3.1% a year; the index fund would have given 9.3%. No app shows this so plainly.',
  },
  {
    screen: 'stocks',
    stockTab: 'exposure',
    target: 'stk-exposure',
    title: 'True exposure · direct + hidden in funds',
    body: 'They own Bharat Private Bank directly — and 6 of their mutual funds own it too. Together it is 11% of everything they have. Brokers and fund apps each see only half.',
  },
  {
    screen: 'stocks',
    stockTab: 'habits',
    target: 'stk-habits',
    title: 'Behaviour mirror',
    body: 'Winners sold in 3 months, losers held for 3½ years, and 4 of 9 buys came right after a price jump. Facts about their own habits — not tips.',
  },
  {
    screen: 'stocks',
    stockTab: 'health',
    target: 'stk-health',
    title: 'Company health in plain words',
    body: 'Screener-style numbers, explained like a friend would: “for every ₹100 of the owners’ money, it earns ₹16”. Each line shows the rule used. No buy/sell rating, so it stays within SEBI rules.',
  },
  {
    screen: 'report',
    target: 'score',
    title: 'That is WealthPilot',
    body: 'Funds, stocks and plans → money mistakes found → clear fixes. ₹0 running cost, data stays on the phone, and no buy/sell tips, so it stays within SEBI rules.',
  },
];
