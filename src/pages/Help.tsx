import { HelpContent } from '../components/Welcome';
import { useT } from '../i18n';

/** Страница «?»: как пользоваться приложением — родителям и тренеру, язык, значок на телефоне. */
export default function Help() {
  const { t } = useT();
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-black mb-2">{t.help.title}</h1>
      <p className="text-sm text-muted mb-5">{t.help.intro}</p>
      <HelpContent />
    </div>
  );
}
