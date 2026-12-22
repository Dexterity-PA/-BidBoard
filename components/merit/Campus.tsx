/** Decorative campus vignette for the home page. */
export default function Campus() {
  return (
    <svg className="lp-campus" viewBox="0 0 480 184" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="campus-sky" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#a1d8cb"/><stop offset="1" stopColor="#e9f5da"/>
        </linearGradient>
        <pattern id="campus-windows" width="17" height="22" patternUnits="userSpaceOnUse">
          <path fill="#3f8375" d="M5 18V8a3.5 3.5 0 0 1 7 0v10z"/>
          <path fill="#bce1c8" d="M8 5h1v13H8zM5 10h7v1H5z"/>
        </pattern>
        <g id="campus-tree">
          <path fill="#458d70" d="M0 76c-25 0-10-76 0-76s24 76 0 76"/>
          <path fill="#16654f" d="M0 0v76c24 0 10-76 0-76"/>
          <path stroke="#144936" strokeWidth="2" d="M0 32v66m0-38 7-10m-7 19-8-10"/>
        </g>
        <g id="campus-wing">
          <path fill="#377768" d="M50 107h136V89H69z"/>
          <path fill="#fff3ce" d="M54 107h126v65H54z"/>
          <path fill="url(#campus-windows)" d="M54 110h126v62H54z"/>
          <path fill="#6a9d83" d="M51 106h130v4H51zM51 130h130v3H51z"/>
        </g>
      </defs>
      <path d="M0 184V58a58 58 0 0 1 58-58h364a58 58 0 0 1 58 58v126z" fill="url(#campus-sky)"/>
      <circle cx="345" cy="64" r="37" fill="#ffdb7d"/>
      <path fill="#fffae5" d="M23 72q8-8 22-6 16-26 43-10 17-3 28 8l32 8zm293 10q15-9 37-6 20-18 43-3 22 0 36 9z" opacity=".84"/>
      <path stroke="#1d624d" strokeWidth="1.7" fill="none" strokeLinecap="round" d="M136 32q7-2 12 5 1-7 11-8m-41 16q5-1 8 4 3-5 9-6m34-20q5-1 8 4 3-5 9-6"/>
      <path fill="#76b497" d="M0 123Q46 90 93 102t102-4q67-31 116 8t103-2q43-16 66 4v76H0z"/>
      <use href="#campus-wing"/><use href="#campus-wing" transform="translate(480 0) scale(-1 1)"/>
      <path fill="#266552" d="M139 116v-11l101-43 101 43v11z"/>
      <path fill="#fff1ca" d="M207 85V65h66v20zM224 50h32v19h-32z"/>
      <path fill="#114f40" d="m217 50 23-15 23 15zm-13 16q3-13 19-13h34q16 0 19 13zm-5 9h82v5h-82z"/>
      <path stroke="#155e45" strokeWidth="2" d="M240 38V12m-10 39v13m10-13v13m10-13v13"/>
      <path fill="#da7547" d="M241 12q9-5 23 3l-11 3 10 4q-12-5-22 0z"/>
      <path fill="#f6d597" d="M157 111h166v64H157z"/>
      <path fill="#296757" d="M166 115h148v58H166z"/>
      <path fill="#0c4336" d="M224 175v-33a16 16 0 0 1 32 0v33zm-45 0v-39a7 7 0 0 1 14 0v39zm108 0v-39a7 7 0 0 1 14 0v39z"/>
      {[162, 193, 212, 259, 278, 309].map((x) => (
        <g key={x} transform={"translate(" + x + " 0)"}>
          <path fill="#fff5d7" d="M0 116h9v53H0zM-3 115h15v6H-3zM-3 166h15v6H-3z"/>
          <path fill="#dfbf89" d="M6 122h3v44H6z"/>
        </g>
      ))}
      <path fill="#fff7db" d="m138 109 102-42 102 42v8H138zm12 62h180v5H150zm-9 6h198v7H141z"/>
      <path fill="#e5b978" d="m157 108 83-34 83 34z"/>
      <circle cx="240" cy="94" r="10" fill="#fffae5" stroke="#27634f" strokeWidth="2"/>
      <path fill="none" d="M240 87v7l5 2" stroke="#27634f" strokeWidth="1.6"/>
      {[29,76,116,357,399,448].map((x,i) => <use key={x} href="#campus-tree" transform={"translate(" + x + " " + [71,100,66,86,54,92][i] + ") scale(" + [1.2,.8,1.12,1,1.32,.9][i] + ")"}/>)}
      <path fill="#10533e" d="M0 184v-42q27-28 56-4 27-10 39 10 33-10 63 36zm480 0v-44q-25-29-59 4-31-12-53 10-28-12-45 30z"/>
    </svg>
  );
}
