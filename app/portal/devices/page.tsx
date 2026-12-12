import { getAvailability, getCategories, getSettings } from '@/lib/queries';
import { DeviceBrowser, TermsBox } from '@/components/portal';

export default async function PortalDevices() {
  const [settings, items, cats] = await Promise.all([getSettings(), getAvailability(), getCategories()]);
  return (
    <main className="page">
      <TermsBox loanDays={settings.loan_days} renewDays={settings.renew_days} terms={settings.terms} />
      <DeviceBrowser items={items} cats={cats} loanDays={settings.loan_days} />
    </main>
  );
}
