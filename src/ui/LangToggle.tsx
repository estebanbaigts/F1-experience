import { setLang, useLang } from '../i18n/lang'
import styles from './SoundToggle.module.css'

/** EN / FR: the current language lit, a press switches to the other one (remembered). */
export function LangToggle() {
  const lang = useLang()
  const other = lang === 'en' ? 'fr' : 'en'
  return (
    <button
      type="button"
      className={styles.root}
      onClick={() => setLang(other)}
      lang={other}
      aria-label={other === 'fr' ? 'Version française' : 'English version'}
    >
      <span className={styles.option} data-on={lang === 'en'}>
        EN
      </span>
      <span className={styles.option} data-on={lang === 'fr'}>
        FR
      </span>
    </button>
  )
}
