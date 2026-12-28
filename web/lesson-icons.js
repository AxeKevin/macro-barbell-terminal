// Tinted silhouette and unfilled linework share the surrounding text colour.
const lsGlyphs={
 basket:['M3 10h18l-2.2 9a2 2 0 0 1-2 1.5H7.2a2 2 0 0 1-2-1.5Z','M2 10h20M6.5 10l4-6.5M17.5 10l-4-6.5M8.5 13.5l.5 3.5m3-3.5V17m3.5-3.5L15 17'],
 bank:['M2.5 8 12 3l9.5 5v1H2.5ZM4 18h16v3H4Z','M6 9v9m4-9v9m4-9v9m4-9v9M2.5 21h19M12 6.5h.01'],
 shop:['M4 4h16l2 5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0Z','M4 11.5V20h16v-8.5M8 20v-5.5h4V20m3-5.5h2M8 4 7 9m5-5v5m4-5 1 5'],
 dividend:['M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM3 16l4-2h6a2 2 0 0 1 0 4h1l5-2.5a2 2 0 0 1 2 3.4L15 22H8l-5-2Z','M12 5.5v3M11 18h2'],
 umbrella:['M2 13a10 9 0 0 1 20 0q-2.5-2.8-5 0-5-2.8-10 0-2.5-2.8-5 0Z','M12 2v2m0 8v6.5a2.5 2.5 0 0 0 5 0M7 13q.5-6 5-9 4.5 3 5 9'],
 ledger:['M7 3h12v18H7a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 7 3Z','M4.5 18.5A2.5 2.5 0 0 1 7 16h12M9 7.5h6m-6 4h3'],
 gold:['M9 5h6l2 6H7ZM4 13h6l2 6H2Zm10 0h6l2 6H12Z','M7 11h10M2 19h20'],
 oil:['M5 3h14v18H5Z','M4 3h16M4 8h16M4 16h16M4 21h16M12 10q-4 4.5 0 4.5t0-4.5Z'],
 ticket:['M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6Z','M15 5v2m0 4v2m0 4v2M8 10h3m-3 4h2'],
 bond:['M3 4h18v14H3Z','M7 8h10m-10 4h3m4 5v5l2-1.5 2 1.5v-5M19 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'],
 rates:['M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0Z','M8 16l8-8M9 9h.01M15 15h.01'],
 spread:['M3 10 9 5l6 3 6-5v9l-6 5-6-3-6 5Z','M3 10 9 5l6 3 6-5M3 19l6-5 6 3 6-5'],
 factory:['M3 20V4h4l1 8 6-4v4l7-4v12Z','M7 16h1m3.5 0h1m3.5 0h1'],
 orders:['M9 5H5v16h14V5h-4M9 3h6v4H9Z','M9 11h6m-6 5h4'],
 jobs:['M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z','M9 7V4h6v3M3 11q9 5 18 0M12 12v3'],
 currency:['M2 8a6 6 0 1 0 12 0A6 6 0 1 0 2 8ZM11 15a5.5 5.5 0 1 0 5.5-5.5','M6 6l2 2 2-2M8 8v2M16 3h4v4M8 21H4v-4'],
 cash:['M2 5h17v12H2Z','M6 20h16V9M13.5 11a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5 11h.01M16 11h.01'],
 copper:['M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0ZM8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0Z','M12 3v5m0 8v5M3 12h5m8 0h5'],
 sprout:['M12 17C5 17 3 13 3 8c6 0 9 3 9 9ZM12 13c0-7 3-10 9-10 0 6-3 10-9 10Z','M12 21v-8l4.5-5M12 17l-4-4'],
 bitcoin:['M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0Z','M8 8h5a2 2 0 0 1 0 4h-3.5 4a2 2 0 0 1 0 4H8M10 8v8M12 6v2m0 8v2'],
 chip:['M5 5h14v14H5ZM9 9h6v6H9Z','M9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3'],
 trend:['M3 12l5-7 8 6 5-4v5l-5 7-8-6-5 4Z','M3 12l5-7 8 6 5-4M3 17l5-4 8 6 5-7'],
 volatility:['M3 7h18v10H3Z','M2 12h5l3-9 4 18 3-9h5'],
 value:['M3 11h4v9H3Zm7-7h4v16h-4Zm7 4h4v12h-4Z','M2 20h20']
}
function lsGlyph(name){
 const [shape,line]=lsGlyphs[name]
 return '<svg class="ls-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" fill-opacity=".16" d="'+shape+'"/><path d="'+line+'"/></svg>'
}
function lessonIcon(i){
 return lsGlyph(['basket','bank','shop','dividend','umbrella','ledger','gold','oil','ticket'][i]||'ledger')
}
const lsMetricSymbols=[
  [/^(DFEDTARU|WALCL)$/,'bank'],[/^(DGS|DFII|CN\d)/,'bond'],[/^(SOFR|IORB|CNLPR)/,'rates'],
  [/^(T10Y2Y|BAML)/,'spread'],[/^VIX/,'umbrella'],[/^(PCE|CPI|CNCPI)/,'basket'],
  [/^(PPI|CNPPI|CNPMI)/,'factory'],[/^CNORDER/,'orders'],[/^(PAY|UNRATE|SAHM|ICSA|CNUNRATE)/,'jobs'],
  [/^(DEX|DTW)/,'currency'],[/^(CNM|CNTSF)/,'cash'],[/^SSE_/,'ledger'],
  [/GOLD$/,'gold'],[/^(DCOIL|COT_OIL)/,'oil'],[/^(PCOP|COT_CU)/,'copper'],
  [/^(PSOY|COT_SOY)/,'sprout'],[/^(CBBTC|COT_BTC)/,'bitcoin'],[/_DY$/,'dividend'],
  [/_VOL/,'volatility'],[/^(000688|931743)_RET/,'chip'],[/_RET/,'trend']
]
function metricIcon(k){
 for(const [pattern,glyph] of lsMetricSymbols)if(pattern.test(k))return lsGlyph(glyph)
 return lsGlyph('value')
}
