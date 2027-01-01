const icons={
home:'<path d="M3 10L12 3 21 10V20Q21 21 20 21H15V15H9V21H4Q3 21 3 20Z"/>',
book:'<path d="M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20"/>',
repeat:'<path d="M4 9A8.5 8.5 0 1 1 4 16M4 4V10H10M12 8V13L15 15"/>',
user:'<circle cx="12" cy="7.5" r="4.2"/><path d="M4 21V19C4 12 20 12 20 19V21Z"/>',
arr:'<path d="M5 12H19M13 6L19 12 13 18"/>',left:'<path d="M15 5L8 12 15 19"/>',right:'<path d="M9 5L16 12 9 19"/>',
down:'<path d="M5 9L12 16 19 9"/>',close:'<path d="M5 5L19 19M5 19L19 5"/>',
tick:'<path d="M4 12L10 18 20 6"/>',plus:'<path d="M5 12H19M12 5V19"/>',
star:'<path d="M12 2L15.2 8.5 22 9.5 17 14.5 18.2 21 12 17.8 5.8 21 7 14.5 2 9.5 8.8 8.5Z"/>',
sound:'<path d="M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5.5Q25 12 19 18.5"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7V12L15 14"/>',
test:'<rect x="5" y="4" width="14" height="17" rx="2.5"/><rect x="9" y="2" width="6" height="4" rx="1.5" fill="white"/><path d="M9 13L11 15 15 11"/>',
flag:'<path d="M5 21V4Q8 2 12 4T20 4V14Q16 16 12 14T5 14"/>',
play:'<path d="M6 4L20 12 6 20Z" fill="currentColor"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
tip:'<path d="M9 17C9 14 5 14 5 9A7 7 0 1 1 19 9C19 14 15 14 15 17ZM10 21H14"/>',
mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10A7 7 0 1 0 19 10M12 17V22M8 22H16"/>',
goal:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
wave:'<path d="M2 10V14M6 7V17M10 3V21M14 8V16M18 5V19M22 10V14"/>',
shuffle:'<path d="M3 10A9 9 0 0 1 19 6L21 9M21 4V9H16M21 14A9 9 0 0 1 5 18L3 15M3 20V15H8"/>',
v:'<path d="M2 18L7 5 12 18M4 14H10M21 11Q13 6 14 15Q15 21 21 16M21 9V18"/>',
fire:'<path stroke="none" fill="#ff8648" d="M13 1C14 9 22 10 20 17A8.6 8.6 0 0 1 4 16Q3 12 7 7Q7 11 9 11Q13 8 11 1Z"/><path stroke="none" fill="#ffcf56" d="M12 12Q18 17 14 21Q10 23 9 19Q8 17 12 12Z"/>'
};
const icon=(n,s=20,fill=false)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+(icons[n]||icons.book)+'</svg>';
const artShapes={
l:`<path d="M14 41V30A21 21 0 0 1 56 30V41" fill="none" stroke="#4276d4" stroke-width="9"/><path d="M12 29A23 23 0 0 1 57 25" fill="none" stroke="#81b4ff" stroke-linecap="round" stroke-width="4"/><rect x="7" y="31" width="16" height="24" rx="7" fill="#639eff"/><rect x="17" y="29" width="10" height="28" rx="5" fill="#315bb6"/><rect x="46" y="31" width="16" height="24" rx="7" fill="#639eff"/><rect x="42" y="29" width="10" height="28" rx="5" fill="#315bb6"/><path stroke="#d6ebff" stroke-width="3" stroke-linecap="round" d="M11 38V44M58 38V44"/>`,
r:`<path d="M4 16L34 20 64 16V55Q49 53 34 60Q18 53 4 55Z" fill="#0c806e"/><path d="M7 13Q24 11 34 18Q45 11 61 13V51Q45 49 34 56Q23 49 7 51Z" fill="#5dc5a3"/><path d="M10 8Q24 8 34 16V54Q24 46 10 46Z" fill="#fffef3"/><path fill="#cdf5dd" d="M34 16Q44 8 58 8V46Q44 46 34 54Z"/><path stroke="#60c9aa" stroke-width="3" stroke-linecap="round" d="M16 20L27 23M16 28L27 31M16 36L23 38M40 28L52 24M40 36L52 32"/><path fill="#f7b749" d="M46 10L53 8V22L49 20L46 23Z"/>`,
w:`<rect x="8" y="8" width="40" height="51" rx="6" fill="#f3ae4d"/><rect x="8" y="5" width="40" height="50" rx="6" fill="#fffdf3" stroke="#f8cd80" stroke-width="2.5"/><path stroke="#edb864" stroke-width="3.8" stroke-linecap="round" d="M17 17H36M17 26H32M17 35H24"/><g transform="translate(51 8) rotate(36)"><rect width="12" height="45" rx="3" fill="#f89535"/><path fill="#ffc653" d="M1 7H7V44H1Z"/><path d="M0 7H12V10H0Z" fill="#fff6d6"/><path fill="#e79268" d="M0 44H12L6 55Z"/><path fill="#64492e" d="M3 50H9L6 55Z"/></g>`,
s:`<rect x="22" y="4" width="24" height="38" rx="12" fill="#8964d2"/><path d="M22 26V16Q23 1 37 5Q42 6 42 16V28Q40 42 27 37Q22 34 22 26" fill="#ae8bef"/><path d="M14 27A20 20 0 1 0 54 27M34 48V59M24 59H44" stroke-linecap="round" stroke-width="5" fill="none" stroke="#7354bb"/><path d="M23 17H29M23 23H29M39 17H45M39 23H45" stroke="#7451b5" stroke-width="3" stroke-linecap="round"/><path d="M30 10L28 12" stroke="#e3daff" stroke-width="4" stroke-linecap="round"/>`,
v:`<rect x="8" y="12" width="42" height="46" rx="6" fill="#2f9689"/><rect x="17" y="5" width="42" height="46" rx="6" fill="#77cead"/><path fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" d="M28 39L38 17 48 39M32 32H44"/>`};
const art=(type)=>'<svg viewBox="0 0 68 68" class="art" aria-hidden="true"><g transform="rotate('+(type=='l'||type=='s'?10:-7)+' 34 34)">'+artShapes[type]+'</g></svg>';
