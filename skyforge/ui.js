export const $=s=>document.querySelector(s)
const symbols={
  play:'<path d="M5 3 20 12 5 21Z" fill="currentColor"/>',
  vr:'<path d="M2 7q0-2 2-2h16q2 0 2 2v10q0 2-2 2h-4l-3-4h-2l-3 4H4q-2 0-2-2Z"/><path d="M6 10h2m8 0h2"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q6 7 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6"/>',
  full:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  save:'<path d="M7 18a5 5 0 1 1-1-10 7 7 0 0 1 13 1 4 4 0 0 1 0 8M9 14l3 3 5-6"/>',
  edit:'<path d="M15 5l4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1Z"/>',
  land:'<path d="m2 19 7-14 5 9 4-6 5 11Zm4-7h6"/><circle cx="14.5" cy="4" r="1"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3l-1 1v1m0 3h.01"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  up:'<path d="m4 12 8-8 8 8m-8-7v15"/>',
  down:'<path d="m4 12 8 8 8-8m-8 7V4"/>',
  bag:'<path d="M4 20V10a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v10ZM10 4V2h4v2m-6 16v-7h8v7M9 9h6"/>'
}
export const symbol=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+symbols[n]+'</svg>'
for(const el of document.querySelectorAll('[data-i]'))el.innerHTML=symbol(el.dataset.i)

// Draw the wordmark as a set of custom beveled tile faces.
const glyphs={
 B:'M0 0H8V1H9V6H8V7H9V12H8V13H0ZM3 3V5H6V3ZM3 8V10H6V8Z',
 L:'M0 0H3V10H8V13H0Z',
 O:'M0 1H1V0H8V1H9V12H8V13H1V12H0ZM3 3V10H6V3Z',
 C:'M0 1H1V0H8V1H9V5H6V3H3V10H6V8H9V12H8V13H1V12H0Z',
 K:'M0 0H3V5H4V4H5V2H6V0H9V4H8V5H7V8H8V9H9V13H6V11H5V9H4V8H3V13H0Z',
 V:'M0 0H3V8H4V10H5V8H6V0H9V9H8V11H7V13H2V11H1V9H0Z',
 A:'M0 3H1V1H2V0H7V1H8V3H9V13H6V9H3V13H0ZM3 3V6H6V3Z',
 E:'M0 0H8V3H3V5H7V8H3V10H8V13H0Z'
}
let logo='<svg viewBox="-1.5 -1.5 88 18.4" xmlns="http://www.w3.org/2000/svg"><defs>'
for(const [id,a,b] of [['snow','#fff','#e2f2ff'],['sun','#fff278','#ffb328']]){
  logo+='<linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>'
}
logo+='</defs>'
for(const [layer,d] of [2,0,1.7,.65,0].entries()){
  let x=0
  for(const [i,l] of [...'BLOCKVALE'].entries()){
    const edge=layer<2
    const fill=edge?'#152a40':d===0?'url(#'+(i<5?'snow':'sun')+')':i<5?'#788ba9':'#ce6617'
    logo+='<path transform="translate('+x+' '+d+')" d="'+glyphs[l]+'" fill-rule="evenodd" fill="'+fill+'" '+(edge?'stroke="#152a40" stroke-width="2.3" stroke-linejoin="miter"':'')+'/>'
    x+=l==='L'?9:10
  }
}
$('h1').innerHTML=logo+'</svg>'
