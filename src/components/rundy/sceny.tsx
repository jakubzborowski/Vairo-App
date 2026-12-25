/** Trzy miejsca do polowania. Rysunki własne, w kolorach aplikacji. */
export type Miejsce = { name: string; x: number; y: number; ask: string };
export type Scena = { id: string; name: string; places: Miejsce[]; art: React.ReactNode };

const I = "var(--ink)", L = "var(--line)", W = "#fff", O = "var(--vairo)", T = "#ffd9c2", B = "#d9e3f7", G = "#bfe0d2";
const st = { stroke: I, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const Osoba = ({ x, y, c = O, s = 1 }: { x: number; y: number; c?: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-16 62v-26a16 16 0 0 1 32 0v26Z" fill={c} {...st} /><circle cy="6" r="13" fill={T} {...st} /></g>
);

export const SCENY: Scena[] = [
  {
    id: "szkola", name: "Szkoła",
    places: [
      { name: "Szatnia", x: 12, y: 30, ask: "Co dzieje się w szatni pięć minut przed dzwonkiem?" },
      { name: "Korytarz", x: 31, y: 90, ask: "Kto się tu gubi, spieszy albo nie ma gdzie usiąść?" },
      { name: "Sala lekcyjna", x: 50, y: 22, ask: "Co przeszkadza na lekcji uczniom, a co nauczycielom?" },
      { name: "Sklepik", x: 74, y: 40, ask: "Co irytuje tu na długiej przerwie?" },
      { name: "Boisko", x: 92, y: 60, ask: "Komu i dlaczego trudno tu zagrać?" },
    ],
    art: (
      <>
        <rect width="900" height="420" fill={B} /><rect y="312" width="900" height="108" fill={W} /><path d="M0 312h900" {...st} />
        {[0, 1, 2, 3].map((i) => <g key={i}><rect x={24 + i * 46} y="150" width="46" height="162" fill={i % 2 ? W : G} {...st} /><path d={`M${36 + i * 46} 172h22M${36 + i * 46} 184h22`} {...st} /><circle cx={60 + i * 46} cy="236" r="3" fill={I} /></g>)}
        <path d="M18 128h196" {...st} /><path d="M48 128v14m40-14v14m40-14v14m40-14v14" {...st} />
        <rect x="318" y="112" width="250" height="200" fill={W} {...st} /><rect x="346" y="140" width="130" height="78" fill={G} {...st} /><path d="M362 164h60M362 182h86" {...st} /><rect x="500" y="150" width="48" height="162" fill={T} {...st} /><circle cx="510" cy="236" r="4" fill={I} />
        <path d="M340 312v-44h100v44M340 268h100" fill={W} {...st} />
        <path d="M604 168h170l16 34H588Z" fill={O} {...st} /><rect x="604" y="202" width="170" height="110" fill={W} {...st} /><rect x="622" y="218" width="134" height="40" fill={T} {...st} /><path d="M640 258v-18m24 18v-24m24 24v-16m24 16v-22m24 22v-18" {...st} />
        <path d="M820 420V286h80M820 312h80M820 340h80M846 286v134M872 286v134" fill="none" stroke={L} strokeWidth="3" /><path d="M820 420V286h80" fill="none" {...st} /><circle cx="800" cy="384" r="15" fill={W} {...st} /><path d="m800 376 8 6-3 9h-10l-3-9Z" fill={I} />
        <Osoba x={258} y={262} c="#1f5fbf" /><Osoba x={296} y={282} c={O} /><Osoba x={672} y={300} c="#12684b" /><Osoba x={712} y={306} c="#8b2f8f" /><Osoba x={752} y={300} c="#1f5fbf" />
      </>
    ),
  },
  {
    id: "dom", name: "Dom",
    places: [
      { name: "Pokój", x: 14, y: 40, ask: "O co kłócą się osoby dzielące jeden pokój?" },
      { name: "Biurko", x: 36, y: 70, ask: "Co przeszkadza w nauce po południu?" },
      { name: "Kuchnia", x: 60, y: 34, ask: "Czego nikomu nie chce się robić w kuchni?" },
      { name: "Przedpokój", x: 80, y: 66, ask: "Czego szuka się tu codziennie rano?" },
      { name: "Dziadkowie", x: 91, y: 22, ask: "Z czym starsze osoby w rodzinie proszą Was o pomoc?" },
    ],
    art: (
      <>
        <rect width="900" height="420" fill="#fbeee4" /><path d="M0 346h900v74H0z" fill={W} /><path d="M0 346h900M438 40v306M640 40v306" {...st} />
        <rect x="30" y="198" width="190" height="24" fill={G} {...st} /><rect x="30" y="296" width="190" height="24" fill={G} {...st} /><path d="M30 176v170M220 176v170M196 198v98M196 222h24M196 248h24M196 272h24" fill="none" {...st} /><rect x="38" y="182" width="44" height="16" rx="6" fill={W} {...st} /><rect x="38" y="280" width="44" height="16" rx="6" fill={W} {...st} />
        <path d="M254 268h160M266 268v78M402 268v78" fill="none" {...st} /><rect x="300" y="208" width="76" height="48" rx="4" fill={B} {...st} /><path d="M326 268h24l-4-12h-16Z" fill={I} /><path d="M270 268v-22h16v22M274 246l-4-16m10 16 5-20" {...st} fill={O} />
        <rect x="460" y="232" width="164" height="114" fill={W} {...st} /><path d="M460 262h164M514 262v84M570 262v84" {...st} /><path d="M480 232c0-26 52-26 52 0Z" fill={O} {...st} /><path d="M556 232v-10h40v10M560 214h32M564 206h24" {...st} /><rect x="462" y="86" width="160" height="56" fill={T} {...st} /><path d="M516 86v56M570 86v56" {...st} />
        <path d="M662 132h108" {...st} /><path d="M684 132v18l-20 20v82h44v-82l-20-20m62-18v14l-16 16v60h36v-60l-16-16" fill="#cdbbe8" {...st} /><path d="M662 330c0-12 14-12 18-18h14v18Zm52 0c0-12 14-12 18-18h14v18Z" fill={O} {...st} /><circle cx="704" cy="300" r="0" />
        <path d="M800 256c0-34 72-34 72 0v90h-72Z" fill={G} {...st} /><Osoba x={836} y={232} c="#7a4a00" /><rect x="806" y="86" width="66" height="50" fill={W} {...st} /><path d="m812 130 16-20 12 12 10-10 16 18" fill="none" {...st} />
        <Osoba x={338} y={294} c="#1f5fbf" s={0.95} />
      </>
    ),
  },
  {
    id: "miasto", name: "Miasto",
    places: [
      { name: "Przystanek", x: 13, y: 38, ask: "Co denerwuje osoby, które dojeżdżają?" },
      { name: "Sklep", x: 37, y: 30, ask: "Czego brakuje małym sklepom w okolicy?" },
      { name: "Przychodnia", x: 59, y: 20, ask: "Kto czeka tu najdłużej i dlaczego?" },
      { name: "Park", x: 82, y: 40, ask: "Co przeszkadza osobom z psem, z wózkiem albo na rowerze?" },
      { name: "Ulica", x: 50, y: 82, ask: "Co psuje się, ginie albo leży nie tam, gdzie trzeba?" },
    ],
    art: (
      <>
        <rect width="900" height="420" fill={B} /><path d="M0 300h900v36H0z" fill={W} /><path d="M0 336h900v84H0z" fill="#69749a" /><path d="M0 300h900M0 336h900" {...st} /><path d="M30 380h70m60 0h70m60 0h70m60 0h70m60 0h70m60 0h70m60 0h70" stroke={W} strokeWidth="5" />
        <path d="M40 190h150v12H40zM52 202v98M178 202v98" fill={O} {...st} /><rect x="70" y="214" width="70" height="50" fill={W} {...st} /><path d="M80 228h48M80 240h34M66 280h100v20" fill="none" {...st} /><path d="M214 300V170" {...st} /><circle cx="214" cy="160" r="17" fill={G} {...st} />
        <rect x="256" y="120" width="170" height="180" fill="#fbeee4" {...st} /><path d="M248 178h186l-12 30H260Z" fill={O} {...st} /><rect x="272" y="222" width="76" height="52" fill={W} {...st} /><rect x="366" y="222" width="42" height="78" fill={T} {...st} /><path d="M276 140h30v20h-30zM326 140h30v20h-30zM376 140h30v20h-30z" fill={B} {...st} />
        <rect x="462" y="80" width="176" height="220" fill={W} {...st} /><path d="M538 100h22v18h18v22h-18v18h-22v-18h-18v-22h18Z" fill={O} {...st} /><path d="M482 182h34v28h-34zM532 182h34v28h-34zM584 182h34v28h-34z" fill={B} {...st} /><rect x="526" y="234" width="48" height="66" fill={T} {...st} />
        <path d="M720 300v-60M844 300v-70" {...st} strokeWidth="9" /><circle cx="720" cy="204" r="50" fill={G} {...st} /><circle cx="844" cy="190" r="44" fill={G} {...st} /><path d="M756 286h64M762 286v14M814 286v14M756 268h64" {...st} />
        <circle cx="626" cy="384" r="19" fill="none" {...st} stroke={W} /><circle cx="690" cy="384" r="19" fill="none" {...st} stroke={W} /><path d="m626 384 18-28h30l16 28m-46-28 14 28 16-28m-34-6h14m12 0h14" fill="none" {...st} stroke={W} />
        <Osoba x={100} y={236} c="#1f5fbf" s={0.95} /><Osoba x={138} y={240} c="#8b2f8f" s={0.9} /><Osoba x={452} y={240} c="#12684b" s={0.95} />
      </>
    ),
  },
];
