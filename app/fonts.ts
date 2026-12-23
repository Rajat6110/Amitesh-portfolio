import localFont from 'next/font/local'

/** One family. The main file holds weights 400 to 700 and widths 100 to 125. */
export const archivo = localFont({
  src: './fonts/Archivo.woff2',
  weight: '400 700',
  variable: '--font-archivo',
  display: 'swap',
  declarations: [{ prop: 'font-stretch', value: '100% 125%' }],
})

/** Only used for altitudes, so it is not loaded up front. */
export const archivoItalic = localFont({
  src: './fonts/Archivo-Italic.woff2',
  weight: '400 600',
  style: 'italic',
  variable: '--font-archivo-italic',
  display: 'swap',
  preload: false,
})

/** Book spines. */
export const archivoNarrow = localFont({
  src: './fonts/Archivo-Narrow.woff2',
  weight: '400 600',
  variable: '--font-archivo-narrow',
  display: 'swap',
  preload: false,
})

/** The rupee sign lives in its own tiny file. */
export const archivoRupee = localFont({
  src: './fonts/Archivo-Rupee.woff2',
  weight: '400 700',
  variable: '--font-archivo-rupee',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'unicode-range', value: 'U+20B9' },
    { prop: 'font-stretch', value: '100% 125%' },
  ],
})
