import r from "../dev/content-c1/roundup-article.module.css";

export function Landscape() {
  return <svg className={r.landscape} viewBox="0 0 1600 600" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true" focusable="false">
    <defs><linearGradient id="roundup-sky" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop stopColor="#a84832" /><stop offset="1" stopColor="#ecc3a0" /></linearGradient><linearGradient id="roundup-meadow" x2="0" y1="480" y2="600" gradientUnits="userSpaceOnUse"><stop stopColor="#c78966" /><stop offset="1" stopColor="#e8bc99" /></linearGradient></defs>
    <path fill="url(#roundup-sky)" d="M0 0h1600v600H0z" />
    <circle cx="1250" cy="180" r="83" fill="#ffe0a6" opacity=".8" />
    <path d="m0 375 150-95 120 65 200-155 180 157 185-97 190 130 170-157 205 162 200-100v315H0Z" fill="#a85e49" opacity=".4" />
    <path d="M0 412c204-87 331-29 517-67 196-41 290 72 469 31 219-50 372-46 614 21v203H0Z" fill="#9d5e48" opacity=".5" />
    {[35,115,195,282,370,467,1090,1180,1280,1390,1510,1595].map((x,i)=><g key={x} transform={`translate(${x} ${315+(i%3)*25}) scale(${.7+(i%4)*.18})`} opacity={.18+(i%3)*.06} fill="#66372d"><path d="M0-110-34-44h18l-35 64h28l-36 65H59L23 20h28L16-44h18Z" /><path d="M-4 70h8v51h-8z" /></g>)}
    <path d="M0 493c250-48 440 38 686-3 272-44 535-23 914 14v96H0Z" fill="url(#roundup-meadow)" />
    <path d="M1110 600c-20-63-150-49-119-95 23-34 107-28 95-53" stroke="#fbe1c5" strokeWidth="24" />
    {Array.from({length:42},(_,i)=><path key={i} d={`M${i*41} 600q${i%2?12:-9}-${25+i%5*10} ${i%2?4:-6}-${18+i%4*8}`} stroke="#a26d50" strokeWidth="2" opacity=".35" />)}
    <path d="m1090 119 10-7 10 7m39-20 8-6 8 6m-120 57 8-5 8 5" stroke="#69382c" strokeWidth="2" strokeLinecap="round" />
  </svg>;
}

